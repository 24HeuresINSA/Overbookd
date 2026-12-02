import type {
  OnGoingSharedMeal,
  SharedMeal,
  SharedMeals,
  SharedMealBuilder,
  SharedMealCreation,
  PastSharedMeal,
  Adherent,
} from "@overbookd/personal-account";
import { OnGoingSharedMealBuilder } from "@overbookd/personal-account";
import { PastSharedMealBuilder } from "@overbookd/personal-account";
import { numberGenerator } from "@overbookd/list";
import { PrismaService } from "../../prisma.service";
import { buildUserNameWithNickname } from "@overbookd/user";

const SELECT_ADHERENT = {
  id: true,
  firstName: true,
  lastName: true,
  nickname: true,
  profilePicture: true,
};
const SELECT_SHOTGUN = {
  guest: { select: SELECT_ADHERENT },
  date: true,
  portions: true,
};
const SELECT_SHARED_MEAL = {
  id: true,
  createdAt: true,
  menu: true,
  date: true,
  chef: { select: SELECT_ADHERENT },
  amount: true,
  closedAt: true,
  areShotgunsOpen: true,
  areMultipleShotgunsAllowed: true,
  shotguns: { select: SELECT_SHOTGUN },
};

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
    const saved = await this.prisma.sharedMeal.create({
      data: {
        createdAt: onGoingMeal.createdAt,
        menu: onGoingMeal.meal.menu,
        date: onGoingMeal.meal.date,
        chefId: onGoingMeal.chef.id,
        areMultipleShotgunsAllowed: onGoingMeal.areMultipleShotgunsAllowed,
        shotguns: {
          createMany: {
            data: onGoingMeal.shotguns.map(({ id, date, portions }) => ({
              guestId: id,
              date,
              portions,
            })),
          },
        },
      },
      select: SELECT_SHARED_MEAL,
    });
    return buildSharedMeal(saved);
  }

  async find(mealId: SharedMeal["id"]): Promise<SharedMealBuilder | undefined> {
    const saved = await this.prisma.sharedMeal.findUnique({
      where: { id: mealId },
      select: SELECT_SHARED_MEAL,
    });
    if (!saved) return undefined;
    return buildSharedMeal(saved);
  }

  async addPortion(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        shotguns: {
          upsert: meal.shotguns.map(({ id, date, portions }) => {
            const shotgun = { guestId: id, date, portions };
            return {
              where: { guestId_mealId: { guestId: id, mealId: meal.id } },
              create: shotgun,
              update: shotgun,
            };
          }),
        },
      },
    });
    return buildSharedMeal(saved);
  }

  async removePortion(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    const remainingGuests = meal.shotguns.map(({ id }) => id);
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        shotguns: {
          updateMany: meal.shotguns.map(({ id, portions }) => {
            return {
              where: { guestId: id, mealId: meal.id },
              data: { portions },
            };
          }),
          deleteMany: { guestId: { notIn: remainingGuests } },
        },
      },
    });
    return buildSharedMeal(saved);
  }

  async cancelShotgun(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    const remainingGuests = meal.shotguns.map(({ id }) => id);
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        shotguns: { deleteMany: { guestId: { notIn: remainingGuests } } },
      },
    });
    return buildSharedMeal(saved);
  }

  async close(meal: PastSharedMealBuilder): Promise<PastSharedMeal> {
    await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      data: {
        amount: meal.expense.amount,
        closedAt: meal.closedAt,
        menu: meal.meal.menu,
      },
      select: { id: true },
    });
    return meal;
  }

  async closeShotguns(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        areShotgunsOpen: false,
      },
    });
    return buildSharedMeal(saved);
  }

  async openShotguns(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        areShotgunsOpen: true,
      },
    });
    return buildSharedMeal(saved);
  }

  async updateMenu(meal: OnGoingSharedMeal): Promise<OnGoingSharedMeal> {
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        menu: meal.meal.menu,
      },
    });
    return buildSharedMeal(saved);
  }

  async allowMultipleShotguns(
    meal: OnGoingSharedMeal,
  ): Promise<OnGoingSharedMeal> {
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        areMultipleShotgunsAllowed: true,
      },
    });
    return buildSharedMeal(saved);
  }

  async disallowMultipleShotguns(
    meal: OnGoingSharedMeal,
  ): Promise<OnGoingSharedMeal> {
    const saved = await this.prisma.sharedMeal.update({
      where: { id: meal.id },
      select: SELECT_SHARED_MEAL,
      data: {
        areMultipleShotgunsAllowed: false,
        shotguns: {
          updateMany: meal.shotguns.map(({ id, portions }) => {
            return {
              where: { guestId: id, mealId: meal.id },
              data: { portions },
            };
          }),
        },
      },
    });
    return buildSharedMeal(saved);
  }

  async listAll(): Promise<SharedMeal[]> {
    const meals = await this.prisma.sharedMeal.findMany({
      select: SELECT_SHARED_MEAL,
      orderBy: { id: "desc" },
    });
    return meals.map(buildSharedMeal);
  }

  async listAllOnGoing(): Promise<OnGoingSharedMeal[]> {
    const meals = await this.prisma.sharedMeal.findMany({
      select: SELECT_SHARED_MEAL,
      where: { amount: null },
      orderBy: { id: "desc" },
    });
    return meals.map(buildOnGoingSharedMeal);
  }

  async listAllPast(): Promise<PastSharedMeal[]> {
    const meals = await this.prisma.sharedMeal.findMany({
      select: SELECT_SHARED_MEAL,
      where: { NOT: { amount: null } },
      orderBy: { id: "desc" },
    });
    return meals.map(buildPastSharedMeal);
  }

  async listPastWithAdherent(
    adherentId: Adherent["id"],
  ): Promise<PastSharedMeal[]> {
    const meals = await this.prisma.sharedMeal.findMany({
      select: SELECT_SHARED_MEAL,
      where: {
        AND: [
          { NOT: { amount: null } },
          {
            OR: [
              { chefId: adherentId },
              { shotguns: { some: { guestId: adherentId } } },
            ],
          },
        ],
      },
      orderBy: { id: "desc" },
    });
    return meals.map(buildPastSharedMeal);
  }

  async cancel(mealId: SharedMeal["id"]): Promise<void> {
    await this.prisma.sharedMeal.delete({
      select: { id: true },
      where: { id: mealId },
    });
  }
}

type DatabaseAdherent = {
  id: number;
  firstName: string;
  lastName: string;
  nickname: string;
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
): databaseSharedMeal is Extract<DatabaseSharedMeal, { amount: number }> {
  return databaseSharedMeal.amount !== null;
}
