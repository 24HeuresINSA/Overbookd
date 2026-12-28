import { Injectable } from "@nestjs/common";
import { CatalogTeams, CategoryOwner } from "@overbookd/logistic";
import { PrismaService } from "../../../../prisma.service";

@Injectable()
export class PrismaCatalogTeams implements CatalogTeams {
  constructor(private readonly prismaService: PrismaService) {}

  async getTeam(code: string): Promise<CategoryOwner | undefined> {
    if (!code) return undefined;
    const team = await this.prismaService.orm.Team.select("name", "code")
      .where({ code })
      .first();
    return team ?? undefined;
  }
}
