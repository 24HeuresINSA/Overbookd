import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma.service";
import { selectCatalogCategory } from "../../category/repositories/catalog-categories.query";
import { FindCatalogCategories } from "../gear.service";

@Injectable()
export class PrismaFindCatalogCategories implements FindCatalogCategories {
  constructor(private readonly prismaService: PrismaService) {}

  async findById(categoryId: number) {
    const category = await this.prismaService.orm.CatalogCategory.with(
      selectCatalogCategory,
    )
      .where({ id: categoryId })
      .first();
    return category ?? undefined;
  }
}
