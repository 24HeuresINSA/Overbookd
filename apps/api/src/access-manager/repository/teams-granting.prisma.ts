import type { TeamGranting, TeamsGranting } from "@overbookd/access-manager";
import { isPermission } from "@overbookd/permission";
import { PrismaService } from "../../prisma.service";

export class PrismaTeamsGranting implements TeamsGranting {
  constructor(private prisma: PrismaService) {}

  async find(code: TeamGranting["code"]): Promise<TeamGranting | undefined> {
    const team = await this.prisma.orm.Team.select("code")
      .where({ code })
      .include("permissions", (permissions) =>
        permissions.select("permissionName"),
      )
      .first();
    if (!team) return undefined;
    const permissions = retrievePermissions(team);
    return { ...team, permissions };
  }

  async save(team: TeamGranting): Promise<TeamGranting> {
    const permissionTeamTuples = team.permissions.map((permission) => ({
      permissionName: permission,
      teamCode: team.code,
    }));
    await this.prisma.orm.TeamPermission.createAndCount(permissionTeamTuples, {
      onConflict: "skip",
    });
    return team;
  }
}

type DatabaseTeam = {
  code: string;
  permissions: {
    permissionName: string;
  }[];
};

function retrievePermissions(team: DatabaseTeam) {
  return team.permissions
    .map(({ permissionName }) => permissionName)
    .filter(isPermission);
}
