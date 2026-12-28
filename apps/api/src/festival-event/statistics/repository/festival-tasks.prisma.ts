import { FestivalTask } from "@overbookd/festival-event";
import { REFUSED } from "@overbookd/festival-event-constants";
import { Statistics } from "@overbookd/http";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PrismaService } from "../../../prisma.service";
import { FestivalEventStatistics } from "../statistics.service";
import { FestivalEventStatisticsBuilder } from "./festival-event-statistics.builder";

const INIT_STATUS_STATISTICS: Statistics<FestivalTask>["status"] = {
  DRAFT: 0,
  IN_REVIEW: 0,
  REFUSED: 0,
  VALIDATED: 0,
  READY_TO_ASSIGN: 0,
};

export class PrismaFestivalTaskStatistics<
  T extends FestivalTask = FestivalTask,
> implements FestivalEventStatistics<T> {
  constructor(private readonly prisma: PrismaService) {}

  async byTeams(): Promise<Statistics<T>[]> {
    const statusStatistics = await this.prisma.orm.FestivalTask.where(
      IS_NOT_DELETED,
    )
      .groupBy("teamCode", "status")
      .orderBy(({ teamCode }) => teamCode.asc())
      .aggregate((events) => ({ count: events.count() }));

    return FestivalEventStatisticsBuilder.generateStatistics(
      INIT_STATUS_STATISTICS,
      statusStatistics,
    );
  }

  async countRefusalsByUser(administratorId: number): Promise<number> {
    const { refusals } = await this.prisma.orm.FestivalTask.where({
      ...IS_NOT_DELETED,
      status: REFUSED,
      administratorId,
    }).aggregate((events) => ({ refusals: events.count() }));
    return refusals;
  }
}
