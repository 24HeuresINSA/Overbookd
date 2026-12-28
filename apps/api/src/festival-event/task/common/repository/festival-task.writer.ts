import {
  DraftWithoutConflicts,
  FestivalTaskReviewable,
  FestivalTaskWithoutConflicts,
  isAssignedToDrive,
  isDraft,
  ReadyToAssignWithoutConflicts,
  Reviewer,
  ReviewingStatus,
} from "@overbookd/festival-event";
import { READY_TO_ASSIGN } from "@overbookd/festival-event-constants";
import { Item } from "@overbookd/list";
import { and, not } from "@prisma/orm-postgres/orm-client";
import { atLeastOne, existing } from "../../../../common/query/existing";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { JsonValue, Orm } from "../../../../orm";
import { PrismaService } from "../../../../prisma.service";
import {
  buildFestivalTaskCondition,
  findFestivalTask,
} from "./festival-task.query";

export class FestivalTaskWriter {
  constructor(private readonly prisma: PrismaService) {}

  create(task: DraftWithoutConflicts) {
    return this.prisma.transaction(async (orm) => {
      await orm.FestivalTask.create(toDatabase(task));
      await saveHistory(orm, task);

      return existing(findFestivalTask(orm, task.id));
    });
  }

  update(task: FestivalTaskWithoutConflicts) {
    return this.prisma.transaction(async (orm) => {
      await updateOwnFields(orm, task, toDatabase(task));
      if (!isDraft(task)) await saveReviews(orm, task);
      await saveContacts(orm, task);
      await saveInChargeVolunteers(orm, task);
      await saveMobilizations(orm, task);
      await saveInquiries(orm, task);
      await saveFeedbacks(orm, task);
      await saveHistory(orm, task);
      if (task.status !== READY_TO_ASSIGN) await removeAssignments(orm, task);

      return existing(findFestivalTask(orm, task.id));
    });
  }

  askForReview(task: FestivalTaskReviewable) {
    return this.prisma.transaction(async (orm) => {
      await updateOwnFields(orm, task, {
        ...toDatabase(task),
        reviewerId: task.reviewer?.id,
      });
      await saveReviews(orm, task);
      await saveHistory(orm, task);

      return existing(findFestivalTask(orm, task.id));
    });
  }

  enableAssignment(task: ReadyToAssignWithoutConflicts) {
    const { category, topPriority, status } = task;

    return this.prisma.transaction(async (orm) => {
      await updateOwnFields(orm, task, {
        status,
        category: category ?? null,
        topPriority,
      });
      await createAssignments(orm, task);
      await saveHistory(orm, task);

      return existing(findFestivalTask(orm, task.id));
    });
  }
}

function toDatabase(task: FestivalTaskWithoutConflicts) {
  const reviewerId = isDraft(task) ? null : task.reviewer?.id;
  return {
    id: task.id,
    status: task.status,
    ...IS_NOT_DELETED,
    name: task.general.name,
    administratorId: task.general.administrator.id,
    teamCode: task.general.team,
    festivalActivityId: task.festivalActivity.id,
    appointmentId: task.instructions.appointment?.id,
    globalInstruction: task.instructions.global,
    inChargeInstruction: task.instructions.inCharge.instruction,
    reviewerId,
  };
}

type OwnFields = Parameters<
  ReturnType<Orm["FestivalTask"]["where"]>["updateAndCount"]
>[0];

async function updateOwnFields(
  orm: Orm,
  { id }: Pick<FestivalTaskWithoutConflicts, "id">,
  fields: OwnFields,
) {
  await atLeastOne(
    orm.FestivalTask.where(buildFestivalTaskCondition(id)).updateAndCount(
      fields,
    ),
  );
}

async function saveReviews(orm: Orm, task: FestivalTaskReviewable) {
  const reviews = Object.entries(task.reviews).filter(
    (_entry): _entry is [Reviewer<"FT">, ReviewingStatus<"FT">] => true,
  );
  for (const [team, status] of reviews) {
    await orm.FestivalTaskReview.upsert({
      create: { ftId: task.id, team, status },
      update: { status },
    });
  }
}

async function saveContacts(
  orm: Orm,
  {
    id: festivalTaskId,
    instructions: { contacts },
  }: FestivalTaskWithoutConflicts,
) {
  const contactIds = contacts.map(({ id }) => id);
  await orm.FestivalTaskContact.createAndCount(
    contactIds.map((contactId) => ({ contactId, festivalTaskId })),
    { onConflict: "skip" },
  );
  await orm.FestivalTaskContact.where({ festivalTaskId })
    .where(({ contactId }) => contactId.notIn(contactIds))
    .deleteAndCount();
}

async function saveInChargeVolunteers(
  orm: Orm,
  {
    id: festivalTaskId,
    instructions: { inCharge },
  }: FestivalTaskWithoutConflicts,
) {
  const volunteerIds = inCharge.volunteers.map(({ id }) => id);
  await orm.FestivalTaskInChargeVolunteer.createAndCount(
    volunteerIds.map((volunteerId) => ({ volunteerId, festivalTaskId })),
    { onConflict: "skip" },
  );
  await orm.FestivalTaskInChargeVolunteer.where({ festivalTaskId })
    .where(({ volunteerId }) => volunteerId.notIn(volunteerIds))
    .deleteAndCount();
}

async function saveMobilizations(
  orm: Orm,
  { id: ftId, mobilizations }: FestivalTaskWithoutConflicts,
) {
  for (const mobilization of mobilizations) {
    const { id, start, end, durationSplitInHour } = mobilization;
    const update = { id, start, end, durationSplitInHour };
    await orm.FestivalTaskMobilization.upsert({
      create: { ...update, ftId },
      update,
    });
    await saveMobilizationVolunteers(orm, ftId, mobilization);
    await saveMobilizationTeams(orm, ftId, mobilization);
  }
  await orm.FestivalTaskMobilization.where({ ftId })
    .where(({ id }) => id.notIn(mobilizations.map(({ id }) => id)))
    .deleteAndCount();
}

type Mobilization = Item<FestivalTaskWithoutConflicts["mobilizations"]>;

async function saveMobilizationVolunteers(
  orm: Orm,
  mobilizationftId: FestivalTaskWithoutConflicts["id"],
  { id: mobilizationId, volunteers }: Mobilization,
) {
  const mobilization = { mobilizationId, mobilizationftId };
  const volunteerIds = volunteers.map(({ id }) => id);
  await orm.FestivalTaskMobilizationVolunteer.createAndCount(
    volunteerIds.map((volunteerId) => ({ ...mobilization, volunteerId })),
    { onConflict: "skip" },
  );
  await orm.FestivalTaskMobilizationVolunteer.where(mobilization)
    .where(({ volunteerId }) => volunteerId.notIn(volunteerIds))
    .deleteAndCount();
}

async function saveMobilizationTeams(
  orm: Orm,
  mobilizationftId: FestivalTaskWithoutConflicts["id"],
  { id: mobilizationId, teams }: Mobilization,
) {
  const mobilization = { mobilizationId, mobilizationftId };
  for (const { count, team } of teams) {
    await orm.FestivalTaskMobilizationTeam.upsert({
      create: { ...mobilization, count, teamCode: team },
      update: { count },
    });
  }
  await orm.FestivalTaskMobilizationTeam.where(mobilization)
    .where(({ teamCode }) => teamCode.notIn(teams.map(({ team }) => team)))
    .deleteAndCount();
}

async function saveInquiries(
  orm: Orm,
  { id: ftId, inquiries }: FestivalTaskWithoutConflicts,
) {
  for (const inquiry of inquiries) {
    const { slug, quantity } = inquiry;
    const update = isAssignedToDrive(inquiry)
      ? { quantity, drive: inquiry.drive }
      : { quantity };
    await orm.FestivalTaskInquiryRequest.upsert({
      create: { slug, quantity, ftId },
      update,
    });
  }
  await orm.FestivalTaskInquiryRequest.where({ ftId })
    .where(({ slug }) => slug.notIn(inquiries.map(({ slug }) => slug)))
    .deleteAndCount();
}

async function saveFeedbacks(
  orm: Orm,
  { id: ftId, feedbacks }: FestivalTaskWithoutConflicts,
) {
  for (const { author, content, publishedAt } of feedbacks) {
    const feedback = { authorId: author.id, content, publishedAt };
    await orm.FestivalTaskFeedback.upsert({
      create: { ...feedback, ftId },
      update: feedback,
    });
  }
  await orm.FestivalTaskFeedback.where({ ftId })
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

async function saveHistory(orm: Orm, task: FestivalTaskWithoutConflicts) {
  for (const { action, by, at, description } of task.history) {
    await orm.FestivalTaskHistory.upsert({
      create: {
        ftId: task.id,
        event: action,
        instigatorId: by.id,
        at,
        context: description,
        snapshot: task as unknown as JsonValue,
      },
      update: { context: description },
      conflictOn: ["ftId", "event", "instigatorId", "at"],
    });
  }
}

async function removeAssignments(
  orm: Orm,
  { id: festivalTaskId }: FestivalTaskWithoutConflicts,
) {
  await orm.Assignment.where({ festivalTaskId }).deleteAndCount();
}

async function createAssignments(
  orm: Orm,
  { id: festivalTaskId, mobilizations }: ReadyToAssignWithoutConflicts,
) {
  const assignments = mobilizations.flatMap(({ id, assignments }) =>
    assignments.map((assignment) => ({ ...assignment, mobilizationId: id })),
  );
  await orm.Assignment.createAndCount(
    assignments.map(({ id, start, end, mobilizationId }) => ({
      id,
      start,
      end,
      mobilizationId,
      festivalTaskId,
    })),
  );
  await orm.Assignee.createAndCount(
    assignments.flatMap(({ id, mobilizationId, assignees }) =>
      assignees.map((assignee) => ({
        assignmentId: id,
        mobilizationId,
        festivalTaskId,
        userId: assignee.id,
        teamCode: assignee.as,
      })),
    ),
  );
}
