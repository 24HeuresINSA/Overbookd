import { ForbiddenException, Injectable } from "@nestjs/common";
import { MANAGE_USERS } from "@overbookd/permission";
import { CAMION, FEN, VOITURE } from "@overbookd/team-code";
import { Friend, UserWithProfilePicture, UserWithTeams } from "@overbookd/user";
import { PrismaService } from "../../src/prisma.service";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import {
  SELECT_TEAM_CODES,
  SELECT_USER_WITH_PROFILE_PICTURE,
  SELECT_USER_WITH_TEAM_CODES,
} from "../common/query/user.query";
import { IS_CURRENT_EDITION_CANDIDATE_OR_VOLUNTEER } from "../user/user.query";

type DatabaseFriend = UserWithProfilePicture & {
  teams: { teamCode: string }[];
};

const SELECT_FRIEND = {
  ...SELECT_USER_WITH_PROFILE_PICTURE,
  ...SELECT_TEAM_CODES,
};

@Injectable()
export class FriendService {
  constructor(private prisma: PrismaService) {}

  async findPotentialFriendsFor(
    id: number,
    author: RequestHydratedUser,
  ): Promise<UserWithTeams[]> {
    FriendService.checkCanViewFriendsOf(id, author);
    const nonFriendableTeams = [FEN, VOITURE, CAMION];

    const friends = await this.prisma.user.findMany({
      select: SELECT_USER_WITH_TEAM_CODES,
      where: {
        teams: {
          none: { team: { code: { in: nonFriendableTeams } } },
        },
        friends: { none: { requestorId: id } },
        ...IS_CURRENT_EDITION_CANDIDATE_OR_VOLUNTEER,
      },
    });
    return friends.map(FriendService.formatToFriend);
  }

  async findUserFriends(
    id: number,
    author: RequestHydratedUser,
  ): Promise<Friend[]> {
    FriendService.checkCanViewFriendsOf(id, author);
    const friends = await this.prisma.friend.findMany({
      where: {
        requestor: { id, ...IS_CURRENT_EDITION_CANDIDATE_OR_VOLUNTEER },
      },
      select: { friend: { select: SELECT_FRIEND } },
    });
    return friends.map(({ friend }) => FriendService.formatToFriend(friend));
  }

  async create(requestorId: number, friendId: number): Promise<Friend> {
    const isAlreadyFriend = await this.prisma.friend.findFirst({
      where: { requestorId, friendId },
    });
    if (isAlreadyFriend) {
      throw new ForbiddenException(
        "Cette personne fait déjà partie des ami·e·s",
      );
    }

    const { friend } = await this.prisma.friend.create({
      data: { requestorId, friendId },
      select: { friend: { select: SELECT_FRIEND } },
    });
    return FriendService.formatToFriend(friend);
  }

  async delete(requestorId: number, friendId: number): Promise<void> {
    await this.prisma.friend.delete({
      where: { requestorId_friendId: { requestorId, friendId } },
    });
  }

  private static checkCanViewFriendsOf(
    userId: number,
    author: RequestHydratedUser,
  ): void {
    if (author.id === userId || author.can(MANAGE_USERS)) return;
    throw new ForbiddenException(
      "Tu n'as pas le droit de voir les ami·e·s de cette personne",
    );
  }

  static formatToFriend({
    teams: teamCodes,
    ...friend
  }: DatabaseFriend): Friend {
    const teams = teamCodes.map(({ teamCode }) => teamCode);
    return { teams, ...friend };
  }
}
