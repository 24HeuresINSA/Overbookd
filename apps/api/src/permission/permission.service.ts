import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { GrantPermission, RevokePermission } from "@overbookd/access-manager";
import { Permission } from "@overbookd/permission";
import { existing } from "../common/query/existing";
import { orm } from "../orm";
import { PrismaService } from "../prisma.service";
import { PermissionRequestDto } from "./dto/permission.request.dto";
import { PermissionResponseDto } from "./dto/permission.response.dto";

const selectPermission = orm.Permission.fragment((permissions) =>
  permissions
    .select("id", "name", "description")
    .include("teams", (teams) => teams.select("teamCode")),
);

@Injectable()
export class PermissionService {
  constructor(
    private prisma: PrismaService,
    private readonly grantPermission: GrantPermission,
    private readonly revokePermission: RevokePermission,
  ) {}

  async findAll(): Promise<PermissionResponseDto[]> {
    const permissions = await this.prisma.orm.Permission.with(selectPermission)
      .orderBy(({ name }) => name.asc())
      .all();
    return permissions.map((permission) => ({
      ...permission,
      teams: permission.teams.map(({ teamCode }) => teamCode),
    }));
  }

  async createPermission(
    payload: PermissionRequestDto,
  ): Promise<PermissionResponseDto> {
    try {
      const permission = await this.prisma.orm.Permission.create(payload);
      return { ...permission, teams: [] };
    } catch (e) {
      // Integrity constraint violation
      if (this.prisma.isUniqueConstraintViolation(e)) {
        throw new ConflictException("Permission name already exists");
      }
      throw e;
    }
  }

  async updatePermission(
    id: number,
    params: PermissionRequestDto,
  ): Promise<PermissionResponseDto> {
    const permission = await this.permissionExists(id);
    const newPermission = await existing(
      this.prisma.orm.Permission.where({ id }).updateFirst({
        description: params.description, // Only update description
      }),
    );
    return { ...newPermission, teams: permission.teams };
  }

  async deletePermission(id: number): Promise<void> {
    await this.permissionExists(id);
    await existing(this.prisma.orm.Permission.where({ id }).deleteFirst());
  }

  async linkPermissionToTeam(
    permissionId: number,
    teamCodes: string[],
  ): Promise<PermissionResponseDto> {
    const permission = await this.permissionExists(permissionId);
    await this.assertAllTeamCodesExist(teamCodes);
    await this.forcePermissionTeams(permission.name, teamCodes);

    return { ...permission, teams: teamCodes };
  }

  grant(permission: Permission) {
    return {
      to: (code: string) => {
        return this.grantPermission.apply({ to: code, permission });
      },
    };
  }

  revoke(permission: Permission) {
    return {
      from: (code: string) => {
        return this.revokePermission.apply({ from: code, permission });
      },
    };
  }

  private async permissionExists(
    permissionId: number,
  ): Promise<PermissionResponseDto> {
    const permission = await this.prisma.orm.Permission.with(selectPermission)
      .where({ id: permissionId })
      .first();
    if (!permission) {
      throw new NotFoundException("Permission does not exist");
    }
    return {
      ...permission,
      teams: permission.teams.map(({ teamCode }) => teamCode),
    };
  }

  private async assertAllTeamCodesExist(teamCodes: string[]) {
    const teams = await this.prisma.orm.Team.where(({ code }) =>
      code.in(teamCodes),
    ).all();
    if (teams.length !== teamCodes.length) {
      throw new NotFoundException("All the provided Teams does not exist");
    }
  }

  private async forcePermissionTeams(
    permissionName: string,
    teamCodes: string[],
  ) {
    await this.prisma.transaction(async (orm) => {
      await orm.TeamPermission.where({ permissionName }).deleteAndCount();
      await orm.TeamPermission.createAndCount(
        teamCodes.map((teamCode) => ({ permissionName, teamCode })),
      );
    });
  }
}
