import { MemberJoining, MembershipsJoining } from "@overbookd/access-manager";
import { PrismaService } from "../../prisma.service";

export class PrismaMembershipsJoining implements MembershipsJoining {
  constructor(private prisma: PrismaService) {}

  all(teams: string[]) {
    return {
      exist: async () => {
        const { existingTeams } = await this.prisma.orm.Team.where(({ code }) =>
          code.in(teams),
        ).aggregate((team) => ({ existingTeams: team.count() }));
        return existingTeams === teams.length;
      },
    };
  }

  is(member: MemberJoining["id"]) {
    return {
      memberOf: async (teams: string[]) => {
        const { memberOfTeams } = await this.prisma.orm.UserTeam.where({
          userId: member,
        })
          .where(({ teamCode }) => teamCode.in(teams))
          .aggregate((membership) => ({ memberOfTeams: membership.count() }));
        return memberOfTeams === teams.length;
      },
    };
  }

  join(teams: string[]) {
    return {
      as: async (member: MemberJoining) => {
        await this.prisma.orm.UserTeam.createAndCount(
          teams.map((teamCode) => ({ userId: member.id, teamCode })),
          { onConflict: "skip" },
        );
      },
    };
  }
}
