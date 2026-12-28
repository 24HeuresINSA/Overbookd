import {
  Assignment,
  AssignmentIdentifier,
  BaseAssigneeForDetails,
  groupAssigneesByPeriod,
  isTeamMember,
  TeamMemberForDetails,
  VolunteersForAssignment,
} from "@overbookd/assignment";
import { TaskForCalendar } from "@overbookd/http";
import { MISSING_ITEM_INDEX } from "@overbookd/list";
import { Period } from "@overbookd/time";
import { existing } from "../../../common/query/existing";
import {
  isOverlapping,
  PERIOD_WITH_ID,
} from "../../../common/query/period.query";
import { selectUserIdentifier } from "../../../common/query/user.query";
import { selectLocation } from "../../../festival-event/common/repository/location.query";
import { selectContact } from "../../../festival-event/task/common/repository/adherent.query";
import { required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import { AssignmentRepository } from "../assignment.service";
import {
  DatabaseAssignee,
  DatabaseAssignment,
  selectAssignedPeriod,
  selectAssignment,
  selectAssignmentWithAssigneesNote,
  uniqueAssignee,
  uniqueAssignment,
} from "./assignment.query";

export class PrismaAssignments implements AssignmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOneForCalendar(
    identifier: AssignmentIdentifier,
    volunteerId: number,
  ): Promise<TaskForCalendar> {
    const assignment = await existing(
      this.prisma.orm.Assignment.select(...PERIOD_WITH_ID)
        .where(uniqueAssignment(identifier))
        .first(),
    );
    const festivalTask = await existing(
      this.prisma.orm.FestivalTask.select(
        "id",
        "name",
        "status",
        "globalInstruction",
        "inChargeInstruction",
      )
        .where({ id: identifier.taskId })
        .include("inChargeVolunteers", (volunteers) =>
          volunteers.select("volunteerId").where({ volunteerId }),
        )
        .include("appointment", selectLocation)
        .include("contacts", (contacts) =>
          contacts
            .select("contactId")
            .include("contact", (contact) =>
              required(contact.with(selectContact)),
            ),
        )
        .include("assignees", (assignees) =>
          assignees
            .with(selectAssignedPeriod)
            .where(({ assignment: assigneeAssignment }) =>
              assigneeAssignment.some(isOverlapping(assignment)),
            )
            .include("personalData", (volunteer) =>
              required(volunteer.with(selectUserIdentifier)),
            ),
        )
        .first(),
    );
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
    const assignment = await existing(
      this.prisma.orm.Assignment.with(
        canReadNotes ? selectAssignmentWithAssigneesNote : selectAssignment,
      )
        .where(uniqueAssignment(identifier))
        .first(),
    );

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
    const teamMembers = volunteers.filter(isTeamMember);

    const assignment = await this.prisma.transaction(async (orm) => {
      for (const { id, as } of teamMembers) {
        await orm.Assignee.upsert({
          create: { ...uniqueAssignee(identifier, id), teamCode: as },
          update: { teamCode: as },
        });
      }
      return existing(
        orm.Assignment.with(selectAssignment)
          .where(uniqueAssignment(identifier))
          .first(),
      );
    });

    return toAssignment(assignment, identifier);
  }

  async unassign(
    identifier: AssignmentIdentifier,
    assigneeId: number,
  ): Promise<void> {
    await existing(
      this.prisma.orm.Assignee.where(
        uniqueAssignee(identifier, assigneeId),
      ).deleteFirst(),
    );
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
    appointment: assignment.festivalTask.appointment!.name,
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
