import { Injectable } from "@nestjs/common";
import {
  CatalogCategories,
  CatalogCategory,
  CatalogCategoryTree,
  CategoryAlreadyExists,
  CategorySearchOptions,
} from "@overbookd/logistic";
import { existing } from "../../../../common/query/existing";
import { FieldsOf, Orm } from "../../../../orm";
import { PrismaService } from "../../../../prisma.service";
import { selectCatalogCategory } from "./catalog-categories.query";

@Injectable()
export class PrismaCatalogCategories implements CatalogCategories {
  constructor(private readonly prismaService: PrismaService) {}

  async getCategory(id: number): Promise<CatalogCategory | undefined> {
    const category = await this.prismaService.orm.CatalogCategory.with(
      selectCatalogCategory,
    )
      .where({ id })
      .first();
    return category ?? undefined;
  }

  async getSubCategories(parentId: number): Promise<CatalogCategory[]> {
    return this.prismaService.orm.CatalogCategory.with(selectCatalogCategory)
      .where({ parent: parentId })
      .all();
  }

  async addCategory(
    category: Omit<CatalogCategory, "id">,
  ): Promise<CatalogCategory> {
    try {
      return await this.prismaService.orm.CatalogCategory.with(
        selectCatalogCategory,
      ).create(this.buildUpsertData(category));
    } catch (e) {
      if (this.prismaService.isUniqueConstraintViolation(e)) {
        throw new CategoryAlreadyExists(category.name);
      }
      throw e;
    }
  }

  async removeCategory(id: number): Promise<CatalogCategory> {
    return existing(
      this.prismaService.orm.CatalogCategory.where({ id }).deleteFirst(),
    );
  }

  updateCategories(categories: CatalogCategory[]): Promise<CatalogCategory[]> {
    return this.prismaService.transaction(async (orm) => {
      const updatedCategories: CatalogCategory[] = [];
      for (const category of categories) {
        updatedCategories.push(await this.saveCategory(orm, category));
      }
      return updatedCategories;
    });
  }

  async updateCategory(category: CatalogCategory): Promise<CatalogCategory> {
    return this.saveCategory(this.prismaService.orm, category);
  }

  private saveCategory(orm: Orm, category: CatalogCategory) {
    const { id, ...baseCategory } = category;
    return existing(
      orm.CatalogCategory.with(selectCatalogCategory)
        .where({ id })
        .updateFirst(this.buildUpsertData(baseCategory)),
    );
  }

  async getCategoryTrees(): Promise<CatalogCategoryTree[]> {
    return this.prismaService.orm.CatalogCategory.with(selectCatalogCategory)
      .where({ parent: null })
      .include("subCategories", (categories) =>
        categories
          .with(selectCatalogCategory)
          .include("subCategories", (subCategories) =>
            subCategories
              .with(selectCatalogCategory)
              .include("subCategories", selectCatalogCategory),
          ),
      )
      .all();
  }

  async searchCategory({
    name,
    owner,
  }: CategorySearchOptions): Promise<CatalogCategory[]> {
    return this.prismaService.orm.CatalogCategory.with(selectCatalogCategory)
      .with((categories) => name && categories.where(hasPathContaining(name)))
      .with(
        (categories) => owner && categories.where(hasOwnerContaining(owner)),
      )
      .all();
  }

  private buildUpsertData(category: Omit<CatalogCategory, "id">) {
    const { owner, parent, ...baseCategory } = category;
    const ownerLink = owner ? { ownerCode: owner.code } : {};
    const parentLink = parent ? { parent } : {};

    return { ...baseCategory, ...ownerLink, ...parentLink };
  }
}

function hasPathContaining(name: string) {
  return ({ path }: FieldsOf<"CatalogCategory">) => path.like(`%${name}%`);
}

function hasOwnerContaining(ownerCode: string) {
  return ({ owner }: FieldsOf<"CatalogCategory">) =>
    owner.some(({ code }) => code.like(`%${ownerCode}%`));
}
