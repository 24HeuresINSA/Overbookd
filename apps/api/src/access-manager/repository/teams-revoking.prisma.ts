import { TeamRevoking, TeamsRevoking } from "@overbookd/access-manager";
import { Permission } from "@overbookd/permission";
import { existing } from "../../common/query/existing";
import { PrismaService } from "../../prisma.service";

export class PrismaTeamsRevoking implements TeamsRevoking {
  constructor(private prisma: PrismaService) {}

  as(team: TeamRevoking): {
    revoke: (permission: Permission) => Promise<void>;
  } {
    return {
      revoke: async (permission: Permission) => {
        await existing(
          this.prisma.orm.TeamPermission.where({
            teamCode: team,
            permissionName: permission,
          }).deleteFirst(),
        );
      },
    };
  }

  is(team: TeamRevoking): {
    ableTo: (permission: Permission) => Promise<boolean>;
  } {
    return {
      ableTo: async (permission: Permission) => {
        const teamPermission = await this.prisma.orm.TeamPermission.where({
          teamCode: team,
          permissionName: permission,
        }).first();
        return teamPermission !== null;
      },
    };
  }
}
