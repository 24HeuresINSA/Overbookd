import { Injectable } from "@nestjs/common";
import { CatalogTeams, CategoryOwner } from "@overbookd/logistic";
import { PrismaService } from "../../../../prisma.service";

@Injectable()
export class PrismaCatalogTeams implements CatalogTeams {
  constructor(private readonly prismaService: PrismaService) {}
  getTeam(code: string): Promise<CategoryOwner> {
    if (!code) return Promise.resolve(undefined);
    return this.prismaService.team.findUnique({
      select: { name: true, code: true },
      where: { code },
    });
  }
}
