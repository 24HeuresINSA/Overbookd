import {
  AssignmentEvent,
  Planning,
  PlanningEvent,
  PlanningEventTask,
} from "@overbookd/assignment";
import { IProvidePeriod } from "@overbookd/time";
import { and } from "@prisma/orm-postgres/orm-client";
import { PERIOD_WITH_ID } from "../../../common/query/period.query";
import { required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import { isFriendWith } from "./assignment.query";
import { selectPlanningEventFor, selectTask } from "./planning.query";
import { existsAndIsNotReadyToAssign } from "./task.query";

type DatabaseAssignment = IProvidePeriod & {
  id: string;
  mobilizationId: string;
  festivalTask: Omit<PlanningEventTask, "hasFriendsAssigned">;
  assignees: {
    volunteer: { teamCode: string | null }[];
    friendsCount: number;
  };
};

type DatabaseMobilization = IProvidePeriod & {
  id: string;
  ft: Omit<PlanningEventTask, "hasFriendsAssigned">;
  assignees: number;
};

export class PrismaPlanning implements Planning {
  constructor(private readonly prisma: PrismaService) {}

  async for(volunteerId: number): Promise<PlanningEvent[]> {
    const [dbAssignments, dbMobilizations] = await Promise.all([
      this.prisma.orm.Assignment.with(selectPlanningEventFor(volunteerId))
        .where(({ assignees }) => assignees.some({ userId: volunteerId }))
        .all(),
      this.prisma.orm.FestivalTaskMobilization.select(...PERIOD_WITH_ID)
        .where(({ volunteers, ft }) =>
          and(
            volunteers.some({ volunteerId }),
            ft.some(existsAndIsNotReadyToAssign),
          ),
        )
        .include("ft", (task) => required(task.with(selectTask)))
        .include("assignees", (assignees) =>
          assignees.where(isFriendWith(volunteerId)).count(),
        )
        .all(),
    ]);

    const assignments = dbAssignments.map(toPlanningEventFromAssignment);
    const mobilizations = dbMobilizations.map(toPlanningEventFromMobilization);
    return [...assignments, ...mobilizations];
  }
}

export function toPlanningEventFromAssignment(
  assignment: DatabaseAssignment,
): AssignmentEvent {
  const { start, end, id, mobilizationId, festivalTask, assignees } =
    assignment;
  return {
    start,
    end,
    task: { ...festivalTask, hasFriendsAssigned: assignees.friendsCount > 0 },
    mobilizationId,
    assignmentId: id,
    isNamelyAssigned: assignees.volunteer.some(
      ({ teamCode }) => teamCode === null,
    ),
  };
}

function toPlanningEventFromMobilization(
  mobilization: DatabaseMobilization,
): PlanningEvent {
  const { start, end, ft, assignees } = mobilization;
  return {
    start,
    end,
    task: { ...ft, hasFriendsAssigned: assignees > 0 },
  };
}
