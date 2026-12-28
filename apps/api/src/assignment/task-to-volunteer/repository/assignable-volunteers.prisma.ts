import {
  AssignableVolunteers,
  AssignmentIdentifier,
  AssignmentSpecification,
  extendOneOfTeams,
  StoredAssignableVolunteer,
} from "@overbookd/assignment";
import { Charisma } from "@overbookd/charisma";
import { NO_PREF } from "@overbookd/preference";
import { Period } from "@overbookd/time";
import { and, or } from "@prisma/orm-postgres/orm-client";
import {
  CHARISMA_PERIOD,
  MinimalCharismaPeriod,
} from "../../../common/query/charisma.query";
import {
  isIncluding,
  isOverlapping,
  PERIOD,
} from "../../../common/query/period.query";
import { isMemberOfVolunteerTeam } from "../../../common/query/user.query";
import { FieldsOf, orm, required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import { selectPeriodAndTaskCategory } from "../../common/repository/assignment-stats.query";
import {
  ASSIGNMENT_IDENTIFIER,
  uniqueAssignment,
} from "../../common/repository/assignment.query";
import {
  DatabaseFriendCount,
  getFriendCount,
  hasActiveFriend,
  hasActiveRequestor,
  selectUserFriendsForCount,
} from "../../common/repository/friend.query";
import { existsAndIsNotReadyToAssign } from "../../common/repository/task.query";
import { selectVolunteer } from "../../common/repository/volunteer.query";
import {
  DatabaseFriend,
  DatabaseStoredAssignableVolunteer,
} from "./assignable-volunteer.query";

export class PrismaAssignableVolunteers implements AssignableVolunteers {
  constructor(private readonly prisma: PrismaService) {}

  async on(
    assignmentIdentifier: AssignmentIdentifier,
    assignmentSpecification: AssignmentSpecification,
  ): Promise<StoredAssignableVolunteer[]> {
    const { oneOfTheTeams, period } = assignmentSpecification;
    const isAssignable = isAssignableOn(oneOfTheTeams, period);
    const isAssignableOrAssigned = (user: FieldsOf<"User">) =>
      or(isAssignable(user), isAssignedOn(assignmentIdentifier)(user));
    const selectFriend = selectFriendAssignedDuring(period);

    const [volunteers, charismaPeriods, volunteerFriends] = await Promise.all([
      this.prisma.orm.User.with(selectVolunteer)
        .where(isAssignable)
        .include("assigned", (assigned) =>
          assigned
            .select("assignmentId")
            .include("assignment", (assignment) =>
              required(assignment.with(selectPeriodAndTaskCategory)),
            ),
        )
        .include("festivalTaskMobilizations", (mobilizations) =>
          mobilizations
            .select("mobilizationId")
            .where(({ mobilization }) =>
              mobilization.some((fields) =>
                and(
                  isIncluding(period)(fields),
                  fields.ft.some(existsAndIsNotReadyToAssign),
                ),
              ),
            )
            .include("mobilization", (mobilization) =>
              required(mobilization.select(...PERIOD)),
            ),
        )
        .include("friends", (friends) =>
          friends
            .select("requestorId")
            .where(hasActiveRequestor)
            .where(({ requestor }) => requestor.some(isAssignableOrAssigned))
            .include("requestor", (requestor) =>
              required(requestor.with(selectFriend)),
            ),
        )
        .include("friendRequestors", (requestors) =>
          requestors
            .select("friendId")
            .where(hasActiveFriend)
            .where(({ friend }) => friend.some(isAssignableOrAssigned))
            .include("friend", (friend) => required(friend.with(selectFriend))),
        )
        .all(),
      this.prisma.orm.CharismaPeriod.select(...CHARISMA_PERIOD).all(),
      this.prisma.orm.User.with(selectUserFriendsForCount)
        .where(isAssignable)
        .all(),
    ]);

    const volunteerFriendsMap = new Map<number, DatabaseFriendCount>(
      volunteerFriends.map(({ id, ...friends }) => [id, friends]),
    );

    return volunteers.map((volunteer) => {
      const friendsForCount: DatabaseFriendCount = volunteerFriendsMap.get(
        volunteer.id,
      ) ?? {
        friends: [],
        friendRequestors: [],
      };

      return toStoredAssignableVolunteer(
        volunteer,
        assignmentIdentifier,
        charismaPeriods,
        friendsForCount,
      );
    });
  }
}

function toStoredAssignableVolunteer(
  volunteer: DatabaseStoredAssignableVolunteer,
  { assignmentId, mobilizationId, taskId }: AssignmentIdentifier,
  charismaPeriods: MinimalCharismaPeriod[],
  friendsForCount: DatabaseFriendCount,
): StoredAssignableVolunteer {
  const assignments = volunteer.assigned.flatMap(({ assignment }) => ({
    start: assignment.start,
    end: assignment.end,
    category: assignment.festivalTask.category,
  }));

  const requestedDuring = volunteer.festivalTaskMobilizations.map(
    ({ mobilization }) => Period.init(mobilization),
  );

  const uniqueFriends = [
    ...new Map<number, DatabaseFriend>([
      ...volunteer.friends.map(
        ({ requestor }) => [requestor.id, requestor] as const,
      ),
      ...volunteer.friendRequestors.map(
        ({ friend }) => [friend.id, friend] as const,
      ),
    ]).values(),
  ];

  const assignedFriendIds = new Set<number>(
    uniqueFriends
      .filter((friend) =>
        friend.assigned.some(
          ({ assignment }) =>
            assignment.festivalTaskId === taskId &&
            assignment.mobilizationId === mobilizationId &&
            assignment.id === assignmentId,
        ),
      )
      .map(({ id }) => id),
  );

  const assignableFriendsIds = uniqueFriends
    .filter(({ id }) => {
      const isFriendAlreadyAssigned = assignedFriendIds.has(id);
      return !isFriendAlreadyAssigned;
    })
    .map(({ id }) => id);

  const charisma = Charisma.init()
    .addEvents(volunteer.charismaEventParticipations)
    .addAvailabilities(volunteer.availabilities, charismaPeriods)
    .calculate();
  return {
    id: volunteer.id,
    firstName: volunteer.firstName,
    lastName: volunteer.lastName,
    nickname: volunteer.nickname,
    charisma,
    comment: volunteer.comment,
    note: volunteer.note,
    teams: volunteer.teams.map((team) => team.teamCode),
    birthDate: volunteer.birthDate,
    assignments,
    requestedDuring,
    assignableFriendsIds: assignableFriendsIds,
    hasFriendAssigned: assignedFriendIds.size > 0,
    friendCount: getFriendCount(friendsForCount),
    assignmentPreference: volunteer.preference?.assignment || NO_PREF,
  };
}

function isAssignableOn(oneOfTheTeams: string[], period: Period) {
  return (user: FieldsOf<"User">) =>
    and(
      user.isDeleted.eq(false),
      isMemberOfVolunteerTeam(user),
      user.teams.some(({ teamCode }) =>
        teamCode.in(extendOneOfTeams(oneOfTheTeams)),
      ),
      user.availabilities.some(isIncluding(period)),
      user.assigned.none(({ assignment }) =>
        assignment.some(isOverlapping(period)),
      ),
      user.breaks.none(isOverlapping(period)),
    );
}

function isAssignedOn(identifier: AssignmentIdentifier) {
  return ({ assigned }: FieldsOf<"User">) =>
    assigned.some(({ assignment }) =>
      assignment.some(uniqueAssignment(identifier)),
    );
}

function selectFriendAssignedDuring({ start, end }: Period) {
  return orm.User.fragment((users) =>
    users.select("id").include("assigned", (assigned) =>
      assigned
        .select("assignmentId")
        .where(({ assignment }) => assignment.some({ start, end }))
        .include("assignment", (assignment) =>
          required(assignment.select(...ASSIGNMENT_IDENTIFIER, ...PERIOD)),
        ),
    ),
  );
}
