import {
  CatalogGear,
  filterGears,
  GearSearchOptions,
} from "@overbookd/logistic";
import { PrismaService } from "../../prisma.service";
import { convertGearToApiContract, SELECT_GEAR } from "./gear.query";
import { SearchGears } from "./search-gears";

export class PrismaSearchGears implements SearchGears {
  constructor(private readonly prismaService: PrismaService) {}

  async search(searchOptions: GearSearchOptions): Promise<CatalogGear[]> {
    const gears = await this.prismaService.catalogGear.findMany({
      select: SELECT_GEAR,
    });
    return filterGears(gears.map(convertGearToApiContract), searchOptions);
  }
}
