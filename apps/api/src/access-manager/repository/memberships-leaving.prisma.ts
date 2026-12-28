import { MemberLeaving, MembershipsLeaving } from "@overbookd/access-manager";
import { existing } from "../../common/query/existing";
import { PrismaService } from "../../prisma.service";

export class PrismaMembershipsLeaving implements MembershipsLeaving {
  constructor(private readonly prisma: PrismaService) {}

  leave(team: string) {
    return {
      as: async (member: MemberLeaving) => {
        await existing(
          this.prisma.orm.UserTeam.where({
            userId: member.id,
            teamCode: team,
          }).deleteFirst(),
        );
      },
    };
  }

  is(member: MemberLeaving["id"]) {
    return {
      memberOf: async (team: string) => {
        const membership = await this.prisma.orm.UserTeam.where({
          userId: member,
          teamCode: team,
        }).first();
        return membership !== null;
      },
    };
  }
}
