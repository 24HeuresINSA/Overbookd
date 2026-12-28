import { Permissions } from "@overbookd/contribution";
import { Permission, isPermission } from "@overbookd/permission";
import { PrismaService } from "../../prisma.service";

export class PrismaPermissions implements Permissions {
  constructor(private readonly prisma: PrismaService) {}

  async mine(id: number): Promise<Permission[]> {
    const permissions = await this.prisma.orm.Permission.select("name")
      .where(({ teams }) =>
        teams.some(({ team }) =>
          team.some(({ users }) => users.some({ userId: id })),
        ),
      )
      .all();
    return permissions.map(({ name }): string => name).filter(isPermission);
  }
}
