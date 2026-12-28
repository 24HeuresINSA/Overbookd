import { BreakPeriod, Breaks } from "@overbookd/assignment";
import { atLeastOne } from "../../../common/query/existing";
import { PERIOD } from "../../../common/query/period.query";
import { PrismaService } from "../../../prisma.service";

export class PrismaBreaks implements Breaks {
  constructor(private readonly prisma: PrismaService) {}

  async of(volunteerId: number): Promise<BreakPeriod[]> {
    return this.prisma.orm.BreakPeriod.select("name", ...PERIOD)
      .where({ volunteerId })
      .all();
  }

  async save(
    volunteerId: number,
    breaks: BreakPeriod[],
  ): Promise<BreakPeriod[]> {
    await this.prisma.orm.BreakPeriod.createAndCount(
      breaks.map((breaks) => ({ ...breaks, volunteerId })),
      { onConflict: "skip" },
    );
    return breaks;
  }

  async remove(
    volunteerId: number,
    { start, end }: BreakPeriod,
  ): Promise<BreakPeriod[]> {
    await atLeastOne(
      this.prisma.orm.BreakPeriod.where({
        volunteerId,
        start,
        end,
      }).deleteAndCount(),
    );
    return this.of(volunteerId);
  }
}
