import { numberGenerator } from "@overbookd/list";
import type {
  Adherent,
  OnGoingSharedMeal,
  PastSharedMeal,
  SharedMeal,
  SharedMealBuilder,
  SharedMealCreation,
  SharedMeals,
} from "@overbookd/personal-account";
import {
  OnGoingSharedMealBuilder,
  PastSharedMealBuilder,
} from "@overbookd/personal-account";
import { buildUserNameWithNickname } from "@overbookd/user";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { createEach } from "../../common/query/create-each";
import { existing } from "../../common/query/existing";
import { selectUserWithProfilePicture } from "../../common/query/user.query";
import { FieldsOf, Orm, orm, required } from "../../orm";
import { PrismaService } from "../../prisma.service";

const selectSharedMeal = orm.SharedMeal.fragment((meals) =>
  meals
    .select(
      "id",
      "createdAt",
      "menu",
      "date",
      "amount",
      "closedAt",
      "areShotgunsOpen",
      "areMultipleShotgunsAllowed",
    )
    .include("chef", (chef) =>
      required(chef.with(selectUserWithProfilePicture)),
    )
    .include("shotguns", (shotguns) =>
      shotguns
        .select("date", "portions")
        .include("guest", (guest) =>
          required(guest.with(selectUserWithProfilePicture)),
        ),
    ),
);

function hasExpenseCondition({ amount }: FieldsOf<"SharedMeal">) {
  return amount.isNotNull();
}

export class PrismaMeals implements SharedMeals {
  private idGenerator: Generator<number>;

  constructor(
    private readonly prisma: PrismaService,
    startId: number = 1,
  ) {
    this.idGenerator = numberGenerator(startId);
  }

  async create(meal: SharedMealCreation): Promise<OnGoingSharedMeal> {
    const id = this.idGenerator.next().value;
    const onGoingMeal = OnGoingSharedMealBuilder.init({ ...meal, id });
    const saved = await this.prisma.orm.SharedMeal.with(
      selectSharedMeal,
    ).create({
      createdAt: onGoingMeal.createdAt,
      menu: onGoingMeal.meal.menu,
      date: onGoingMeal.meal.date,
      chefId: onGoingMeal.chef.id,
      areMultipleShotgunsAllowed: onGoingMeal.areMultipleShotgunsAllowed,
      shotguns: (shotguns) =>
        createEach(
          shotguns,
          onGoingMeal.shotguns.map(({ id, date, portions }) => ({
            guestId: id,
            date,
            portions,
          })),
        ),
    });
    return buildSharedMeal(saved);
  }

  async find(mealId: SharedMeal["id"]): Promise<SharedMealBuilder | undefined> {
    const saved = await this.prisma.orm.SharedMeal.with(selectSharedMeal)
      .where({ id: mealId })
      .first();
    if (!saved) return undefined;
    return buildSharedMeal(saved);
  }

  async addPortion(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    return this.saveShotguns(meal, async (orm) => {
      for (const { id, date, portions } of meal.shotguns) {
        const shotgun = { guestId: id, date, portions };
        await orm.Shotgun.upsert({
          create: { ...shotgun, mealId: meal.id },
          update: shotgun,
        });
      }
    });
  }

  async removePortion(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    return this.saveShotguns(meal, async (orm) => {
      await updatePortions(orm, meal);
      await deleteCancelledShotguns(orm, meal);
    });
  }

  async cancelShotgun(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    return this.saveShotguns(meal, (orm) => deleteCancelledShotguns(orm, meal));
  }

  async close(meal: PastSharedMealBuilder): Promise<PastSharedMeal> {
    await existing(
      this.prisma.orm.SharedMeal.where({ id: meal.id }).updateFirst({
        amount: meal.expense.amount,
        closedAt: meal.closedAt,
        menu: meal.meal.menu,
      }),
    );
    return meal;
  }

  async closeShotguns(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    return this.update(meal.id, { areShotgunsOpen: false });
  }

  async openShotguns(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    return this.update(meal.id, { areShotgunsOpen: true });
  }

  async updateMenu(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    return this.update(meal.id, { menu: meal.meal.menu });
  }

  async allowMultipleShotguns(
    meal: OnGoingSharedMeal,
  ): Promise<OnGoingSharedMeal> {
    return this.update(meal.id, { areMultipleShotgunsAllowed: true });
  }

  async disallowMultipleShotguns(
    meal: OnGoingSharedMeal,
  ): Promise<OnGoingSharedMeal> {
    return this.saveShotguns(meal, async (orm) => {
      await orm.SharedMeal.where({ id: meal.id }).updateFirst({
        areMultipleShotgunsAllowed: false,
      });
      await updatePortions(orm, meal);
    });
  }

  async listAll(): Promise<SharedMeal[]> {
    const meals = await this.prisma.orm.SharedMeal.with(selectSharedMeal)
      .orderBy(({ id }) => id.desc())
      .all();
    return meals.map(buildSharedMeal);
  }

  async listAllOnGoing(): Promise<OnGoingSharedMeal[]> {
    const meals = await this.prisma.orm.SharedMeal.with(selectSharedMeal)
      .where({ amount: null })
      .orderBy(({ id }) => id.desc())
      .all();
    return meals.map(buildOnGoingSharedMeal);
  }

  async listAllPast(): Promise<PastSharedMeal[]> {
    const meals = await this.prisma.orm.SharedMeal.with(selectSharedMeal)
      .where(hasExpenseCondition)
      .orderBy(({ id }) => id.desc())
      .all();
    return meals.filter((meal) => hasExpense(meal)).map(buildPastSharedMeal);
  }

  async listPastWithAdherent(
    adherentId: Adherent["id"],
  ): Promise<PastSharedMeal[]> {
    const meals = await this.prisma.orm.SharedMeal.with(selectSharedMeal)
      .where((meal) =>
        and(
          hasExpenseCondition(meal),
          or(
            meal.chefId.eq(adherentId),
            meal.shotguns.some({ guestId: adherentId }),
          ),
        ),
      )
      .orderBy(({ id }) => id.desc())
      .all();
    return meals.filter((meal) => hasExpense(meal)).map(buildPastSharedMeal);
  }

  async cancel(mealId: SharedMeal["id"]): Promise<void> {
    await existing(
      this.prisma.orm.SharedMeal.where({ id: mealId }).deleteFirst(),
    );
  }

  private async update(
    mealId: SharedMeal["id"],
    changes: Partial<
      Pick<
        DatabaseSharedMeal,
        "menu" | "areShotgunsOpen" | "areMultipleShotgunsAllowed"
      >
    >,
  ): Promise<SharedMealBuilder> {
    const saved = await existing(
      this.prisma.orm.SharedMeal.with(selectSharedMeal)
        .where({ id: mealId })
        .updateFirst(changes),
    );
    return buildSharedMeal(saved);
  }

  private async saveShotguns(
    meal: OnGoingSharedMeal,
    save: (orm: Orm) => Promise<void>,
  ): Promise<SharedMealBuilder> {
    const saved = await this.prisma.transaction(async (orm) => {
      await save(orm);
      return existing(
        orm.SharedMeal.with(selectSharedMeal).where({ id: meal.id }).first(),
      );
    });
    return buildSharedMeal(saved);
  }
}

async function updatePortions(orm: Orm, meal: OnGoingSharedMeal) {
  for (const { id, portions } of meal.shotguns) {
    await orm.Shotgun.where({ guestId: id, mealId: meal.id }).updateAndCount({
      portions,
    });
  }
}

async function deleteCancelledShotguns(orm: Orm, meal: OnGoingSharedMeal) {
  const remainingGuests = meal.shotguns.map(({ id }) => id);
  await orm.Shotgun.where({ mealId: meal.id })
    .where(({ guestId }) => guestId.notIn(remainingGuests))
    .deleteAndCount();
}

type DatabaseAdherent = {
  id: number;
  firstName: string;
  lastName: string;
  nickname: string | null;
  profilePicture: string | null;
};

type DatabaseSharedMeal = {
  id: number;
  createdAt: Date;
  menu: string;
  date: string;
  chef: DatabaseAdherent;
  amount: number | null;
  closedAt: Date | null;
  areShotgunsOpen: boolean;
  areMultipleShotgunsAllowed: boolean;
  shotguns: {
    date: Date;
    guest: DatabaseAdherent;
    portions: number;
  }[];
};

type DatabasePastSharedMeal = DatabaseSharedMeal & {
  amount: number;
  closedAt: Date;
};

function buildOnGoingSharedMeal(
  saved: DatabaseSharedMeal,
): OnGoingSharedMealBuilder {
  const builder = convertToOnGoingBuilder(saved);
  return OnGoingSharedMealBuilder.build(builder);
}

function buildPastSharedMeal(
  saved: DatabasePastSharedMeal,
): PastSharedMealBuilder {
  const builder = convertToPastBuilder(saved);
  return PastSharedMealBuilder.build(builder);
}

function buildSharedMeal(saved: DatabaseSharedMeal): SharedMealBuilder {
  if (hasExpense(saved)) {
    return buildPastSharedMeal(saved);
  }
  return buildOnGoingSharedMeal(saved);
}

function convertToOnGoingBuilder(saved: DatabaseSharedMeal) {
  const createdAt = saved.createdAt;
  const chef = buildAdherent(saved.chef);
  const meal = { menu: saved.menu, date: saved.date };
  const areShotgunsOpen = saved.areShotgunsOpen;
  const areMultipleShotgunsAllowed = saved.areMultipleShotgunsAllowed;
  const shotguns = saved.shotguns.map((shotgun) => ({
    ...buildAdherent(shotgun.guest),
    date: shotgun.date,
    portions: shotgun.portions,
  }));

  return {
    id: saved.id,
    createdAt,
    meal,
    chef,
    areShotgunsOpen,
    areMultipleShotgunsAllowed,
    shotguns,
  };
}

function buildAdherent(adherent: DatabaseAdherent): Adherent {
  const name = buildUserNameWithNickname(adherent);
  const profilePicture = adherent.profilePicture ?? undefined;
  return { id: adherent.id, name, profilePicture };
}

function convertToPastBuilder(saved: DatabasePastSharedMeal) {
  const onGoingBuilder = convertToOnGoingBuilder(saved);

  return {
    ...onGoingBuilder,
    expense: { amount: saved.amount },
    closedAt: saved.closedAt,
  };
}

function hasExpense(
  databaseSharedMeal: DatabaseSharedMeal,
): databaseSharedMeal is DatabasePastSharedMeal {
  return databaseSharedMeal.amount !== null;
}
