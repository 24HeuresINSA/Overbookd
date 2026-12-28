import { Injectable } from "@nestjs/common";
import {
  CatalogGear,
  CatalogGears,
  GearLinkedItems,
  SavedCatalogGear,
} from "@overbookd/logistic";
import { existing } from "../../../../common/query/existing";
import { PrismaService } from "../../../../prisma.service";
import {
  convertGearToApiContract,
  selectGear,
} from "../../../common/gear.query";

@Injectable()
export class PrismaCatalogGears implements CatalogGears {
  constructor(private readonly prismaService: PrismaService) {}

  async findById(id: number): Promise<CatalogGear | undefined> {
    const gear = await this.prismaService.orm.CatalogGear.with(selectGear)
      .where({ id })
      .first();
    return gear ? convertGearToApiContract(gear) : undefined;
  }

  async findBySlug(slug: string): Promise<CatalogGear | undefined> {
    const gear = await this.prismaService.orm.CatalogGear.with(selectGear)
      .where({ slug })
      .first();
    return gear ? convertGearToApiContract(gear) : undefined;
  }

  async addGear(gear: Omit<SavedCatalogGear, "id">): Promise<CatalogGear> {
    const { category, owner: _, ...baseGear } = gear;
    const newGear = await this.prismaService.orm.CatalogGear.with(
      selectGear,
    ).create({ ...baseGear, categoryId: category!.id });
    return convertGearToApiContract(newGear);
  }

  async updateGear(gear: SavedCatalogGear): Promise<CatalogGear> {
    const { id, category, owner: _, ...data } = gear;
    const updatedGear = await existing(
      this.prismaService.orm.CatalogGear.with(selectGear)
        .where({ id })
        .updateFirst({ ...data, categoryId: category!.id }),
    );
    return convertGearToApiContract(updatedGear);
  }

  async removeGear(id: number): Promise<void> {
    await existing(
      this.prismaService.orm.CatalogGear.where({ id }).deleteFirst(),
    );
  }

  async getLinkedItems(id: number): Promise<GearLinkedItems> {
    const gear = await existing(
      this.prismaService.orm.CatalogGear.select("id")
        .where({ id })
        .include("festivalActivityInquiries", (inquiries) =>
          inquiries.select("faId"),
        )
        .include("festivalTaskInquiries", (inquiries) =>
          inquiries.select("ftId"),
        )
        .include("borrows", (borrows) => borrows.select("borrowId"))
        .first(),
    );
    return {
      activities: gear.festivalActivityInquiries.map(({ faId }) => faId),
      tasks: gear.festivalTaskInquiries.map(({ ftId }) => ftId),
      borrows: gear.borrows.map(({ borrowId }) => borrowId),
    };
  }
}
