import { FriendCount } from "@overbookd/assignment";
import { PERSONNE } from "@overbookd/team-code";
import { selectTeamCode } from "../../../common/query/user.query";
import { FieldsOf, orm, required } from "../../../orm";
import { isCurrentEditionCandidateOrVolunteer } from "../../../user/user.query";

export function hasActiveRequestor({ requestor }: FieldsOf<"Friend">) {
  return requestor.some(isCurrentEditionCandidateOrVolunteer);
}

export function hasActiveFriend({ friend }: FieldsOf<"Friend">) {
  return friend.some(isCurrentEditionCandidateOrVolunteer);
}

export const selectRequestorForCount = orm.Friend.fragment((friends) =>
  friends
    .select("requestorId")
    .where(hasActiveRequestor)
    .include("requestor", (requestor) =>
      required(requestor.select("id").include("teams", selectTeamCode)),
    ),
);

export const selectFriendForCount = orm.Friend.fragment((friends) =>
  friends
    .select("friendId")
    .where(hasActiveFriend)
    .include("friend", (friend) =>
      required(friend.select("id").include("teams", selectTeamCode)),
    ),
);

export const selectUserFriendsForCount = orm.User.fragment((users) =>
  users
    .select("id")
    .include("friends", selectRequestorForCount)
    .include("friendRequestors", selectFriendForCount),
);

type DatabaseFriendForCount = {
  id: number;
  teams: { teamCode: string }[];
};

export type DatabaseFriendCount = {
  friends: { requestor: DatabaseFriendForCount }[];
  friendRequestors: { friend: DatabaseFriendForCount }[];
};

function isEnrolledVolunteer({
  teams,
}: {
  teams: { teamCode: string }[];
}): boolean {
  return teams.some(({ teamCode }) => teamCode === PERSONNE);
}

export function getFriendCount({
  friends,
  friendRequestors,
}: DatabaseFriendCount): FriendCount {
  const uniqueFriends = new Map<number, boolean>([
    ...friends.map(
      ({ requestor }) =>
        [requestor.id, isEnrolledVolunteer(requestor)] as const,
    ),
    ...friendRequestors.map(
      ({ friend }) => [friend.id, isEnrolledVolunteer(friend)] as const,
    ),
  ]);

  const friendCount = [...uniqueFriends.values()].reduce<FriendCount>(
    (
      { volunteerCount: volunteers, candidateCount: candidates },
      isVolunteer,
    ) =>
      isVolunteer
        ? { volunteerCount: volunteers + 1, candidateCount: candidates }
        : { volunteerCount: volunteers, candidateCount: candidates + 1 },
    { volunteerCount: 0, candidateCount: 0 },
  );

  return friendCount;
}
