import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../../prisma.service";
import { SELECT_CATALOG_CATEGORY } from "../../category/repositories/catalog-categories.query";
import { FindCatalogCategories } from "../gear.service";

@Injectable()
export class PrismaFindCatalogCategories implements FindCatalogCategories {
  constructor(private readonly prismaService: PrismaService) {}

  async findById(categoryId: number) {
    return this.prismaService.catalogCategory.findUnique({
      where: { id: categoryId },
      select: SELECT_CATALOG_CATEGORY,
    });
  }
}
