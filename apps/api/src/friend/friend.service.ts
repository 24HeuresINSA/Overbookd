import { ForbiddenException, Injectable } from "@nestjs/common";
import { MANAGE_USERS } from "@overbookd/permission";
import { CAMION, FEN, VOITURE } from "@overbookd/team-code";
import { Friend, UserWithProfilePicture, UserWithTeams } from "@overbookd/user";
import { and } from "@prisma/orm-postgres/orm-client";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { existing } from "../common/query/existing";
import {
  selectTeamCode,
  selectUserWithTeamCodes,
  USER_WITH_PROFILE_PICTURE,
} from "../common/query/user.query";
import { orm, required } from "../orm";
import { PrismaService } from "../prisma.service";
import { isCurrentEditionCandidateOrVolunteer } from "../user/user.query";

type DatabaseFriend = UserWithProfilePicture & {
  teams: { teamCode: string }[];
};

const selectFriend = orm.Friend.fragment((friends) =>
  friends
    .select("friendId")
    .include("friend", (friend) =>
      required(
        friend
          .select(...USER_WITH_PROFILE_PICTURE)
          .include("teams", selectTeamCode),
      ),
    ),
);

@Injectable()
export class FriendService {
  constructor(private prisma: PrismaService) {}

  async findPotentialFriendsFor(
    id: number,
    author: RequestHydratedUser,
  ): Promise<UserWithTeams[]> {
    FriendService.checkCanViewFriendsOf(id, author);
    const nonFriendableTeams = [FEN, VOITURE, CAMION];

    const friends = await this.prisma.orm.User.with(selectUserWithTeamCodes)
      .where((user) =>
        and(
          user.teams.none(({ teamCode }) => teamCode.in(nonFriendableTeams)),
          user.friends.none({ requestorId: id }),
          isCurrentEditionCandidateOrVolunteer(user),
        ),
      )
      .all();
    return friends.map(FriendService.formatToFriend);
  }

  async findUserFriends(
    id: number,
    author: RequestHydratedUser,
  ): Promise<Friend[]> {
    FriendService.checkCanViewFriendsOf(id, author);
    const friends = await this.prisma.orm.Friend.with(selectFriend)
      .where({ requestorId: id })
      .where(({ requestor }) =>
        requestor.some(isCurrentEditionCandidateOrVolunteer),
      )
      .all();
    return friends.map(({ friend }) => FriendService.formatToFriend(friend));
  }

  async create(requestorId: number, friendId: number): Promise<Friend> {
    const isAlreadyFriend = await this.prisma.orm.Friend.where({
      requestorId,
      friendId,
    }).first();
    if (isAlreadyFriend) {
      throw new ForbiddenException(
        "Cette personne fait déjà partie des ami·e·s",
      );
    }

    const { friend } = await this.prisma.orm.Friend.with(selectFriend).create({
      requestorId,
      friendId,
    });
    return FriendService.formatToFriend(friend);
  }

  async delete(requestorId: number, friendId: number): Promise<void> {
    await existing(
      this.prisma.orm.Friend.where({ requestorId, friendId }).deleteFirst(),
    );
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
