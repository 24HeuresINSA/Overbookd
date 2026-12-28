import { Gear } from "@overbookd/logistic";
import { PrismaService } from "../../../prisma.service";

export type FindGears = {
  findOne(slug: Gear["slug"]): Promise<Gear | null>;
};

export class PrismaFindGears implements FindGears {
  constructor(private prisma: PrismaService) {}

  async findOne(slug: Gear["slug"]): Promise<Gear | null> {
    return this.prisma.orm.CatalogGear.select("name", "slug")
      .where({ slug })
      .first();
  }
}
