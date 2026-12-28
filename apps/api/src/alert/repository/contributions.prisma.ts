import { Contributions, IDefineContribution } from "@overbookd/contribution";
import { PrismaService } from "../../prisma.service";

export class PrismaContributions implements Contributions {
  constructor(private readonly prisma: PrismaService) {}

  async mine(adherentId: number): Promise<IDefineContribution[]> {
    return this.prisma.orm.Contribution.select("adherentId", "edition")
      .where({ adherentId })
      .all();
  }
}
