import {
  Assignee,
  AssignmentIdentifier,
  AssignmentIdentifierWithTeam,
  BaseAssigneeForDetails,
  isTeamMember,
} from "@overbookd/assignment";
import { IProvidePeriod } from "@overbookd/time";
import { User } from "@overbookd/user";
import { SELECT_PERIOD } from "../../../common/query/period.query";
import {
  SELECT_USER_IDENTIFIER,
  SELECT_USER_WITH_TEAM_CODES,
} from "../../../common/query/user.query";
import { IS_CURRENT_EDITION_CANDIDATE_OR_VOLUNTEER } from "../../../user/user.query";

export type DatabaseAssignee = {
  teamCode: string;
  personalData: User & {
    comment?: string;
    note?: string;
    teams: { teamCode: string }[];
    friends: { requestor: BaseAssigneeForDetails }[];
    friendRequestors: { friend: BaseAssigneeForDetails }[];
    assigned: { assignment: IProvidePeriod }[];
  };
};

export type DatabaseAssignment = IProvidePeriod & {
  festivalTask: {
    name: string;
    appointment: { name: string };
  };
  assignees: DatabaseAssignee[];
  mobilization: {
    teams: { teamCode: string; count: number }[];
  };
};

export type DatabaseAssignmentIdentifier = {
  id: string;
  mobilizationId: string;
  festivalTaskId: number;
};

const SELECT_ASSIGNEE_PERSONAL_DATA = {
  ...SELECT_USER_WITH_TEAM_CODES,
  comment: true,
  friends: { select: { requestor: { select: SELECT_USER_IDENTIFIER } } },
  friendRequestors: {
    select: { friend: { select: SELECT_USER_IDENTIFIER } },
  },
  assigned: { select: { assignment: { select: SELECT_PERIOD } } },
};

const SELECT_TEAM_DEMANDS = { teamCode: true, count: true };

const SELECT_TASK = {
  id: true,
  name: true,
  appointment: { select: { name: true } },
};

const SELECT_ASSIGNEE = {
  teamCode: true,
  personalData: { select: SELECT_ASSIGNEE_PERSONAL_DATA },
};

const SELECT_ASSIGNEE_WITH_NOTE = {
  teamCode: true,
  personalData: { select: { ...SELECT_ASSIGNEE_PERSONAL_DATA, note: true } },
};

const SELECT_MOBILIZATION = {
  id: true,
  teams: { select: SELECT_TEAM_DEMANDS },
};

export const SELECT_ASSIGNMENT = {
  ...SELECT_PERIOD,
  id: true,
  festivalTask: { select: SELECT_TASK },
  assignees: { select: SELECT_ASSIGNEE },
  mobilization: { select: SELECT_MOBILIZATION },
};

export const SELECT_ASSIGNMENT_WITH_ASSIGNEES_NOTE = {
  ...SELECT_ASSIGNMENT,
  assignees: { select: SELECT_ASSIGNEE_WITH_NOTE },
};

export const SELECT_ASSIGNMENT_IDENTIFIER = {
  id: true,
  mobilizationId: true,
  festivalTaskId: true,
};

export function uniqueAssignment(identifier: AssignmentIdentifier) {
  const { taskId, mobilizationId, assignmentId } = identifier;
  return {
    id_mobilizationId_festivalTaskId: {
      festivalTaskId: taskId,
      mobilizationId,
      id: assignmentId,
    },
  };
}

export function updateAssigneesOnAssignment(
  volunteers: Assignee[],
  { assignmentId, mobilizationId, taskId }: AssignmentIdentifier,
) {
  return volunteers.filter(isTeamMember).map(({ id, as }) => ({
    where: {
      userId_assignmentId_mobilizationId_festivalTaskId: {
        assignmentId,
        mobilizationId,
        festivalTaskId: taskId,
        userId: id,
      },
    },
    update: { teamCode: as },
    create: { userId: id, teamCode: as },
  }));
}

export function updateAssigneeOnAssignmentWithTeam(
  volunteerId: Assignee["id"],
  { assignmentId, mobilizationId, taskId, as }: AssignmentIdentifierWithTeam,
) {
  return {
    where: {
      userId_assignmentId_mobilizationId_festivalTaskId: {
        assignmentId,
        mobilizationId,
        festivalTaskId: taskId,
        userId: volunteerId,
      },
    },
    update: { teamCode: as },
    create: { userId: volunteerId, teamCode: as },
  };
}

export function friendAssigneesCount(volunteerId: number) {
  return {
    _count: {
      select: {
        assignees: {
          where: {
            personalData: {
              OR: [
                {
                  friends: {
                    some: {
                      requestorId: volunteerId,
                      friend: IS_CURRENT_EDITION_CANDIDATE_OR_VOLUNTEER,
                    },
                  },
                },
                {
                  friendRequestors: {
                    some: {
                      friendId: volunteerId,
                      requestor: IS_CURRENT_EDITION_CANDIDATE_OR_VOLUNTEER,
                    },
                  },
                },
              ],
            },
          },
        },
      },
    },
  };
}
