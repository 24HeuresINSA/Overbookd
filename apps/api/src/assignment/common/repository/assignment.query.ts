import {
  AssignmentIdentifier,
  BaseAssigneeForDetails,
} from "@overbookd/assignment";
import { IProvidePeriod } from "@overbookd/time";
import { User } from "@overbookd/user";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { PERIOD } from "../../../common/query/period.query";
import {
  selectTeamCode,
  selectUserIdentifier,
  USER_IDENTIFIER,
} from "../../../common/query/user.query";
import { FieldsOf, orm, required } from "../../../orm";
import { isCurrentEditionCandidateOrVolunteer } from "../../../user/user.query";

export type DatabaseAssignee = {
  teamCode: string | null;
  personalData: User & {
    comment: string | null;
    note?: string | null;
    teams: { teamCode: string }[];
    friends: { requestor: BaseAssigneeForDetails }[];
    friendRequestors: { friend: BaseAssigneeForDetails }[];
    assigned: { assignment: IProvidePeriod }[];
  };
};

export type DatabaseAssignment = IProvidePeriod & {
  festivalTask: {
    name: string;
    appointment: { name: string } | null;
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

const ASSIGNEE_PERSONAL_DATA = [...USER_IDENTIFIER, "comment"] as const;

export const selectAssignedPeriod = orm.Assignee.fragment((assigned) =>
  assigned
    .select("assignmentId")
    .include("assignment", (assignment) =>
      required(assignment.select(...PERIOD)),
    ),
);

const selectAssigneePersonalData = orm.User.fragment((users) =>
  users
    .select(...ASSIGNEE_PERSONAL_DATA)
    .include("teams", selectTeamCode)
    .include("friends", (friends) =>
      friends
        .select("requestorId")
        .include("requestor", (requestor) =>
          required(requestor.with(selectUserIdentifier)),
        ),
    )
    .include("friendRequestors", (requestors) =>
      requestors
        .select("friendId")
        .include("friend", (friend) =>
          required(friend.with(selectUserIdentifier)),
        ),
    )
    .include("assigned", selectAssignedPeriod),
);

const selectAssigneePersonalDataWithNote = orm.User.fragment((users) =>
  users
    .with(selectAssigneePersonalData)
    .select(...ASSIGNEE_PERSONAL_DATA, "note"),
);

const selectBaseAssignment = orm.Assignment.fragment((assignments) =>
  assignments
    .select(...PERIOD, "id")
    .include("festivalTask", (task) =>
      required(
        task
          .select("id", "name")
          .include("appointment", (appointment) => appointment.select("name")),
      ),
    )
    .include("mobilization", (mobilization) =>
      required(
        mobilization
          .select("id")
          .include("teams", (teams) => teams.select("teamCode", "count")),
      ),
    ),
);

export const selectAssignment = orm.Assignment.fragment((assignments) =>
  assignments
    .with(selectBaseAssignment)
    .include("assignees", (assignees) =>
      assignees
        .select("teamCode")
        .include("personalData", (volunteer) =>
          required(volunteer.with(selectAssigneePersonalData)),
        ),
    ),
);

export const selectAssignmentWithAssigneesNote = orm.Assignment.fragment(
  (assignments) =>
    assignments
      .with(selectBaseAssignment)
      .include("assignees", (assignees) =>
        assignees
          .select("teamCode")
          .include("personalData", (volunteer) =>
            required(volunteer.with(selectAssigneePersonalDataWithNote)),
          ),
      ),
);

export const ASSIGNMENT_IDENTIFIER = [
  "id",
  "mobilizationId",
  "festivalTaskId",
] as const;

export function uniqueAssignment({
  taskId,
  mobilizationId,
  assignmentId,
}: AssignmentIdentifier) {
  return { festivalTaskId: taskId, mobilizationId, id: assignmentId };
}

export function uniqueAssignee(
  { taskId, mobilizationId, assignmentId }: AssignmentIdentifier,
  volunteerId: number,
) {
  return {
    festivalTaskId: taskId,
    mobilizationId,
    assignmentId,
    userId: volunteerId,
  };
}

export function isFriendWith(volunteerId: number) {
  return ({ personalData }: FieldsOf<"Assignee">) =>
    personalData.some(({ friends, friendRequestors }) =>
      or(
        friends.some(({ requestorId, friend }) =>
          and(
            requestorId.eq(volunteerId),
            friend.some(isCurrentEditionCandidateOrVolunteer),
          ),
        ),
        friendRequestors.some(({ friendId, requestor }) =>
          and(
            friendId.eq(volunteerId),
            requestor.some(isCurrentEditionCandidateOrVolunteer),
          ),
        ),
      ),
    );
}
