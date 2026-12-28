import { IProvidePeriod } from "@overbookd/time";
import { selectUserIdentifier } from "../../../common/query/user.query";
import { orm, required } from "../../../orm";
import { selectAssignedPeriod } from "../../common/repository/assignment.query";
import {
  DatabaseFriendCount,
  hasActiveFriend,
  hasActiveRequestor,
  selectFriendForCount,
  selectRequestorForCount,
} from "../../common/repository/friend.query";
import {
  DatabaseVolunteer,
  selectVolunteer,
} from "../../common/repository/volunteer.query";

export const selectVolunteerWithAssignments = orm.User.fragment((users) =>
  users
    .with(selectVolunteer)
    .include("assigned", selectAssignedPeriod)
    .include("friends", selectRequestorForCount)
    .include("friendRequestors", selectFriendForCount),
);

export type DatabaseAssigneeWithAssignments = DatabaseVolunteer &
  DatabaseFriendCount & {
    assigned: { assignment: IProvidePeriod }[];
  };

export const selectAssignmentFriends = orm.User.fragment((users) =>
  users
    .select("id")
    .include("friends", (friends) =>
      friends
        .select("requestorId")
        .where(hasActiveRequestor)
        .include("requestor", (requestor) =>
          required(requestor.with(selectUserIdentifier)),
        ),
    )
    .include("friendRequestors", (requestors) =>
      requestors
        .select("friendId")
        .where(hasActiveFriend)
        .include("friend", (friend) =>
          required(friend.with(selectUserIdentifier)),
        ),
    ),
);
