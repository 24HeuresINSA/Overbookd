import { PrismaService } from "../../../../prisma.service";
import { CatalogSignages } from "../festival-activity-common.model";
import { selectCatalogSignage } from "./catalog-signage.query";

export class PrismaCatalogSignages implements CatalogSignages {
  constructor(private readonly prisma: PrismaService) {}

  async find(id: number) {
    return this.prisma.orm.CatalogSignage.with(selectCatalogSignage)
      .where({ id })
      .first();
  }
}
