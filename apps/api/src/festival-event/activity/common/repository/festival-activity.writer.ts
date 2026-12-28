import {
  FestivalActivity,
  FestivalActivityDraft,
  FestivalActivityReviewable,
  isAssignedToDrive,
  isDraft,
  isLinkedToCatalogItem,
  Reviewer,
  ReviewStatus,
} from "@overbookd/festival-event";
import { and, not } from "@prisma/orm-postgres/orm-client";
import { atLeastOne, existing } from "../../../../common/query/existing";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { JsonValue, Orm } from "../../../../orm";
import { PrismaService } from "../../../../prisma.service";
import {
  buildFestivalActivityCondition,
  findFestivalActivity,
} from "./festival-activity.query";

export class FestivalActivityWriter {
  constructor(private readonly prisma: PrismaService) {}

  create(activity: FestivalActivityDraft) {
    return this.prisma.transaction(async (orm) => {
      await orm.FestivalActivity.create(toDatabase(activity));
      await saveHistory(orm, activity);

      return existing(findFestivalActivity(orm, activity.id));
    });
  }

  update(activity: FestivalActivity) {
    return this.prisma.transaction(async (orm) => {
      await updateOwnFields(orm, activity);
      await saveGeneralTimeWindows(orm, activity);
      await saveContractors(orm, activity);
      await saveSignages(orm, activity);
      await saveElectricitySupplies(orm, activity);
      await saveInquiryTimeWindows(orm, activity);
      await saveInquiries(orm, activity);
      await saveFeedbacks(orm, activity);
      await saveHistory(orm, activity);
      if (!isDraft(activity)) await saveReviews(orm, activity);

      return existing(findFestivalActivity(orm, activity.id));
    });
  }

  askForReview(activity: FestivalActivityReviewable) {
    return this.prisma.transaction(async (orm) => {
      await updateOwnFields(orm, activity);
      await saveReviews(orm, activity);
      await saveHistory(orm, activity);

      return existing(findFestivalActivity(orm, activity.id));
    });
  }
}

function toDatabase(activity: FestivalActivity) {
  return {
    id: activity.id,
    status: activity.status,
    ...IS_NOT_DELETED,
    name: activity.general.name,
    description: activity.general.description,
    toPublish: activity.general.toPublish,
    photoLink: activity.general.photoLink,
    isFlagship: activity.general.isFlagship,
    categories: activity.general.categories,
    teamCode: activity.inCharge.team,
    adherentId: activity.inCharge.adherent.id,
    locationId: activity.signa.location?.id,
    specialNeed: activity.security.specialNeed,
    freePass: activity.security.freePass,
    water: activity.supply.water,
  };
}

async function updateOwnFields(orm: Orm, activity: FestivalActivity) {
  await atLeastOne(
    orm.FestivalActivity.where(
      buildFestivalActivityCondition(activity.id),
    ).updateAndCount(toDatabase(activity)),
  );
}

async function saveGeneralTimeWindows(
  orm: Orm,
  { id: faId, general: { timeWindows } }: FestivalActivity,
) {
  for (const timeWindow of timeWindows) {
    await orm.FestivalActivityTimeWindowGeneral.upsert({
      create: { ...timeWindow, faId },
      update: timeWindow,
    });
  }
  await orm.FestivalActivityTimeWindowGeneral.where({ faId })
    .where(({ id }) => id.notIn(timeWindows.map(({ id }) => id)))
    .deleteAndCount();
}

async function saveInquiryTimeWindows(
  orm: Orm,
  { id: faId, inquiry: { timeWindows } }: FestivalActivity,
) {
  for (const timeWindow of timeWindows) {
    await orm.FestivalActivityTimeWindowInquiry.upsert({
      create: { ...timeWindow, faId },
      update: timeWindow,
    });
  }
  await orm.FestivalActivityTimeWindowInquiry.where({ faId })
    .where(({ id }) => id.notIn(timeWindows.map(({ id }) => id)))
    .deleteAndCount();
}

async function saveContractors(
  orm: Orm,
  { id: faId, inCharge: { contractors } }: FestivalActivity,
) {
  for (const contractor of contractors) {
    await orm.Contractor.upsert({
      create: { ...contractor, faId },
      update: contractor,
      conflictOn: ["faId", "id"],
    });
  }
  await orm.Contractor.where({ faId })
    .where(({ id }) => id.notIn(contractors.map(({ id }) => id)))
    .deleteAndCount();
}

async function saveSignages(
  orm: Orm,
  { id: faId, signa: { signages } }: FestivalActivity,
) {
  for (const signage of signages) {
    const catalogItem = isLinkedToCatalogItem(signage)
      ? { catalogItemId: signage.catalogItem?.id }
      : {};
    const update = {
      id: signage.id,
      quantity: signage.quantity,
      text: signage.text,
      size: signage.size,
      type: signage.type,
      comment: signage.comment,
      ...catalogItem,
    };
    await orm.FestivalActivitySignage.upsert({
      create: { ...update, faId },
      update,
    });
  }
  await orm.FestivalActivitySignage.where({ faId })
    .where(({ id }) => id.notIn(signages.map(({ id }) => id)))
    .deleteAndCount();
}

async function saveElectricitySupplies(
  orm: Orm,
  { id: faId, supply: { electricity } }: FestivalActivity,
) {
  for (const electricitySupply of electricity) {
    await orm.FestivalActivityElectricitySupply.upsert({
      create: { ...electricitySupply, faId },
      update: electricitySupply,
    });
  }
  await orm.FestivalActivityElectricitySupply.where({ faId })
    .where(({ id }) => id.notIn(electricity.map(({ id }) => id)))
    .deleteAndCount();
}

async function saveInquiries(
  orm: Orm,
  { id: faId, inquiry: { barriers, electricity, gears } }: FestivalActivity,
) {
  const inquiries = [...barriers, ...electricity, ...gears];
  for (const inquiry of inquiries) {
    const { slug, quantity } = inquiry;
    const update = isAssignedToDrive(inquiry)
      ? { quantity, drive: inquiry.drive }
      : { quantity };
    await orm.FestivalActivityInquiryRequest.upsert({
      create: { slug, quantity, faId },
      update,
    });
  }
  await orm.FestivalActivityInquiryRequest.where({ faId })
    .where(({ slug }) => slug.notIn(inquiries.map(({ slug }) => slug)))
    .deleteAndCount();
}

async function saveFeedbacks(
  orm: Orm,
  { id: faId, feedbacks }: FestivalActivity,
) {
  for (const { author, content, publishedAt } of feedbacks) {
    const feedback = { authorId: author.id, content, publishedAt };
    await orm.FestivalActivityFeedback.upsert({
      create: { ...feedback, faId },
      update: feedback,
    });
  }
  await orm.FestivalActivityFeedback.where({ faId })
    .where(({ authorId, publishedAt }) =>
      not(
        and(
          authorId.in(feedbacks.map(({ author }) => author.id)),
          publishedAt.in(feedbacks.map(({ publishedAt }) => publishedAt)),
        ),
      ),
    )
    .deleteAndCount();
}

async function saveHistory(orm: Orm, activity: FestivalActivity) {
  for (const { action, by, at, description } of activity.history) {
    await orm.FestivalActivityHistory.upsert({
      create: {
        faId: activity.id,
        event: action,
        instigatorId: by.id,
        at,
        context: description,
        snapshot: activity as unknown as JsonValue,
      },
      update: { context: description },
      conflictOn: ["faId", "event", "instigatorId", "at"],
    });
  }
}

async function saveReviews(orm: Orm, activity: FestivalActivityReviewable) {
  const reviews = Object.entries(activity.reviews).filter(
    (_entry): _entry is [Reviewer<"FA">, ReviewStatus<"FA">] => true,
  );
  for (const [team, status] of reviews) {
    await orm.FestivalActivityReview.upsert({
      create: { faId: activity.id, team, status },
      update: { status },
    });
  }
}
