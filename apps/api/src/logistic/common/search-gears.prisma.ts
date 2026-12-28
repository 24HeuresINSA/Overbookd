import {
  CatalogGear,
  GearReferenceCodeGenerator,
  GearSearchOptions,
} from "@overbookd/logistic";
import { PrismaService } from "../../prisma.service";
import { filterGears } from "./filter-gears";
import { convertGearToApiContract, selectGear } from "./gear.query";
import { SearchGears } from "./search-gears";

export class PrismaSearchGears implements SearchGears {
  constructor(private readonly prismaService: PrismaService) {}

  async search(searchOptions: GearSearchOptions): Promise<CatalogGear[]> {
    const gears =
      await this.prismaService.orm.CatalogGear.with(selectGear).all();
    const filteredGears = filterGears(gears, searchOptions);
    return filteredGears.map((gear) => ({
      ...convertGearToApiContract(gear),
      code: gear.category
        ? GearReferenceCodeGenerator.generate(gear.category, gear.id)
        : undefined,
    }));
  }
}
