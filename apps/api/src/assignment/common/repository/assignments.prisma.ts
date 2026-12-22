import {
  Assignment,
  AssignmentIdentifier,
  BaseAssigneeForDetails,
  groupAssigneesByPeriod,
  TeamMemberForDetails,
  VolunteersForAssignment,
} from "@overbookd/assignment";
import { TaskForCalendar } from "@overbookd/http";
import { MISSING_ITEM_INDEX } from "@overbookd/list";
import { Period } from "@overbookd/time";
import {
  overlapPeriodCondition,
  SELECT_PERIOD,
  SELECT_PERIOD_WITH_ID,
} from "../../../common/query/period.query";
import { SELECT_USER_IDENTIFIER } from "../../../common/query/user.query";
import { SELECT_LOCATION } from "../../../festival-event/common/repository/location.query";
import { SELECT_CONTACT } from "../../../festival-event/task/common/repository/adherent.query";
import { PrismaService } from "../../../prisma.service";
import { AssignmentRepository } from "../assignment.service";
import {
  DatabaseAssignee,
  DatabaseAssignment,
  SELECT_ASSIGNMENT,
  SELECT_ASSIGNMENT_WITH_ASSIGNEES_NOTE,
  uniqueAssignment,
  updateAssigneesOnAssignment,
} from "./assignment.query";

export class PrismaAssignments implements AssignmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOneForCalendar(
    identifier: AssignmentIdentifier,
    volunteerId: number,
  ): Promise<TaskForCalendar> {
    const assignment = await this.prisma.assignment.findUnique({
      where: uniqueAssignment(identifier),
      select: SELECT_PERIOD_WITH_ID,
    });
    const festivalTask = await this.prisma.festivalTask.findUnique({
      where: { id: identifier.taskId },
      select: {
        id: true,
        name: true,
        status: true,
        globalInstruction: true,
        inChargeInstruction: true,
        inChargeVolunteers: {
          select: { volunteerId: true },
          where: { volunteerId },
        },
        appointment: { select: SELECT_LOCATION },
        contacts: { select: { contact: { select: SELECT_CONTACT } } },
        assignees: {
          where: { assignment: overlapPeriodCondition(assignment) },
          select: {
            personalData: { select: SELECT_USER_IDENTIFIER },
            assignment: { select: SELECT_PERIOD },
          },
        },
      },
    });
    const {
      id,
      name,
      status,
      appointment,
      contacts,
      assignees,
      globalInstruction,
      inChargeVolunteers,
      inChargeInstruction,
    } = festivalTask;
    const assigneesOnPeriod = assignees.map(
      ({ personalData, assignment: assigneeAssignment }) => ({
        volunteer: personalData,
        period: {
          start: assigneeAssignment.start,
          end: assigneeAssignment.end,
        },
      }),
    );
    return {
      id,
      name,
      status,
      appointment,
      contacts: contacts.map(({ contact }) => contact),
      assignees: groupAssigneesByPeriod(assignment, assigneesOnPeriod),
      globalInstruction,
      inChargeInstruction:
        inChargeVolunteers.length > 0 ? inChargeInstruction : null,
      timeWindow: assignment,
    };
  }

  async findOne<T extends boolean>(
    identifier: AssignmentIdentifier,
    withDetails: T,
    canReadNotes: boolean,
  ): Promise<Assignment<{ withDetails: T }>> {
    const assignment = await this.prisma.assignment.findUnique({
      where: uniqueAssignment(identifier),
      select: canReadNotes
        ? SELECT_ASSIGNMENT_WITH_ASSIGNEES_NOTE
        : SELECT_ASSIGNMENT,
    });

    if (!withDetails) {
      type Output = Assignment<{ withDetails: T }>;
      return toAssignment(assignment, identifier) as Output;
    }

    return toAssignmentWithDetails(assignment, identifier);
  }

  async assign({
    assignment: identifier,
    volunteers,
  }: VolunteersForAssignment): Promise<Assignment> {
    const upsert = updateAssigneesOnAssignment(volunteers, identifier);
    const assignment = await this.prisma.assignment.update({
      where: uniqueAssignment(identifier),
      data: { assignees: { upsert } },
      select: SELECT_ASSIGNMENT,
    });

    return toAssignment(assignment, identifier);
  }

  async unassign(
    { assignmentId, mobilizationId, taskId }: AssignmentIdentifier,
    assigneeId: number,
  ): Promise<void> {
    await this.prisma.assignee.delete({
      where: {
        userId_assignmentId_mobilizationId_festivalTaskId: {
          assignmentId,
          mobilizationId,
          festivalTaskId: taskId,
          userId: assigneeId,
        },
      },
    });
  }
}

function toAssignment(
  assignment: DatabaseAssignment,
  identifier: AssignmentIdentifier,
): Assignment {
  const demands = assignment.mobilization.teams.map(({ teamCode, count }) => ({
    team: teamCode,
    demand: count,
  }));
  const assignees = assignment.assignees.map(({ teamCode, personalData }) => {
    const as = teamCode ? { as: teamCode } : {};
    return { id: personalData.id, ...as };
  });
  return {
    ...identifier,
    start: assignment.start,
    end: assignment.end,
    name: assignment.festivalTask.name,
    demands,
    assignees,
  };
}

function toAssignmentWithDetails(
  assignment: DatabaseAssignment,
  identifier: AssignmentIdentifier,
): Assignment<{ withDetails: true }> {
  const demands = assignment.mobilization.teams.map(({ teamCode, count }) => ({
    team: teamCode,
    demand: count,
  }));
  const assignees = assignment.assignees.map((assignee, _, assignees) =>
    toAssigneeForDetails(assignee, assignees),
  );
  return {
    ...identifier,
    start: assignment.start,
    end: assignment.end,
    name: assignment.festivalTask.name,
    appointment: assignment.festivalTask.appointment.name,
    demands,
    assignees,
  };
}

function toAssigneeForDetails(
  assignee: DatabaseAssignee,
  assignees: DatabaseAssignee[],
): BaseAssigneeForDetails | TeamMemberForDetails {
  const baseAssignee = {
    id: assignee.personalData.id,
    firstName: assignee.personalData.firstName,
    lastName: assignee.personalData.lastName,
    comment: assignee.personalData.comment,
    note: assignee.personalData.note,
  };
  if (!assignee.teamCode) return baseAssignee;

  const assignedIds = new Set(
    assignees.map(({ personalData }) => personalData.id),
  );
  const allFriendsAssigned = [
    ...assignee.personalData.friendRequestors.map(({ friend }) => friend),
    ...assignee.personalData.friends.map(({ requestor }) => requestor),
  ].filter(({ id }) => assignedIds.has(id));

  const friends = allFriendsAssigned.reduce(
    (friends: BaseAssigneeForDetails[], friend) => {
      const friendIndex = friends.findIndex(({ id }) => friend.id === id);
      const isAlreadyListed = friendIndex !== MISSING_ITEM_INDEX;
      if (isAlreadyListed) return friends;

      return [...friends, friend];
    },
    [],
  );

  const teams = assignee.personalData.teams.map(({ teamCode }) => teamCode);

  const assignmentDuration = assignee.personalData.assigned.reduce(
    (duration, { assignment }) =>
      duration + Period.init(assignment).duration.inMilliseconds,
    0,
  );

  return {
    ...baseAssignee,
    teams,
    as: assignee.teamCode,
    friends,
    assignmentDuration,
  };
}
