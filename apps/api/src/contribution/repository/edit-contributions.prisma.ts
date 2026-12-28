import { Contribution, EditContributions } from "@overbookd/contribution";
import { existing } from "../../common/query/existing";
import { PrismaService } from "../../prisma.service";

export class PrismaEditContributions implements EditContributions {
  constructor(private readonly prisma: PrismaService) {}

  async findCurrentContributions(edition: number): Promise<Contribution[]> {
    return this.prisma.orm.Contribution.where({ edition }).all();
  }

  async find(
    adherentId: Contribution["adherentId"],
    edition: Contribution["edition"],
  ): Promise<Contribution | null> {
    return this.prisma.orm.Contribution.where({ adherentId, edition }).first();
  }

  async save(contribution: Contribution): Promise<Contribution> {
    const { adherentId, edition } = contribution;
    return existing(
      this.prisma.orm.Contribution.where({ adherentId, edition }).updateFirst(
        contribution,
      ),
    );
  }

  async remove(
    adherentId: Contribution["adherentId"],
    edition: Contribution["edition"],
  ): Promise<void> {
    await existing(
      this.prisma.orm.Contribution.where({ adherentId, edition }).deleteFirst(),
    );
  }
}
