import { AssignmentFriend } from "@overbookd/http";
import { User } from "@overbookd/user";
import { existing } from "../../../common/query/existing";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PrismaService } from "../../../prisma.service";
import { AssignmentFriends } from "../volunteer-to-task.service";
import { selectAssignmentFriends } from "./volunteer.query";

export class PrismaAssignmentFriends implements AssignmentFriends {
  constructor(private readonly prisma: PrismaService) {}

  async findFriendsFor(volunteerId: number): Promise<AssignmentFriend[]> {
    const { friends, friendRequestors } = await existing(
      this.prisma.orm.User.with(selectAssignmentFriends)
        .where({ id: volunteerId, ...IS_NOT_DELETED })
        .first(),
    );

    const directFriendIds = new Set<number>(
      friendRequestors.map(({ friend }) => friend.id),
    );

    const uniqueFriends = [
      ...new Map<number, User>([
        ...friends.map(({ requestor }) => [requestor.id, requestor] as const),
        ...friendRequestors.map(({ friend }) => [friend.id, friend] as const),
      ]).values(),
    ];

    return uniqueFriends.map((friend) => ({
      ...friend,
      isDirectFriend: directFriendIds.has(friend.id),
    }));
  }
}
