import { GearPreview, GearWithDetails } from "@overbookd/http";
import { GearSearchOptions } from "@overbookd/logistic";
import { Period } from "@overbookd/time";
import { existing } from "../../../common/query/existing";
import { PrismaService } from "../../../prisma.service";
import { filterGears } from "../../common/filter-gears";
import { DashboardGears, GearRequirementForCsv } from "../dashboard.service";
import { DashboardGear } from "../domain/dashboard-gear";
import { selectDashboardGear } from "./dashboard.query";

export class PrismaDashboardGears implements DashboardGears {
  constructor(private readonly prisma: PrismaService) {}

  async getSummaries(
    searchOptions: GearSearchOptions,
    period: Period,
  ): Promise<GearPreview[]> {
    const gears =
      await this.prisma.orm.CatalogGear.with(selectDashboardGear).all();
    const filteredGears = filterGears(gears, searchOptions);
    return filteredGears.map((gear) =>
      DashboardGear.generatePreview(gear, period),
    );
  }

  async getDetails(slug: string, period: Period): Promise<GearWithDetails> {
    const gear = await existing(
      this.prisma.orm.CatalogGear.with(selectDashboardGear)
        .where({ slug })
        .first(),
    );
    const details = DashboardGear.generateDetails(gear, period);

    return { name: gear.name, slug: gear.slug, details };
  }

  async getRequirementsForCsv(): Promise<GearRequirementForCsv[]> {
    const gears =
      await this.prisma.orm.CatalogGear.with(selectDashboardGear).all();
    return gears
      .map(DashboardGear.generateRequirementForCsv)
      .filter((requirement) => requirement !== null);
  }
}
