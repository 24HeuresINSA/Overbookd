import { FestivalEvent } from "@overbookd/festival-event";
import { Statistics } from "@overbookd/http";
import { updateItemToList } from "@overbookd/list";

type DatabaseStatusStatistics<T extends FestivalEvent> = {
  teamCode: string | null;
  count: number;
  status: T["status"];
};

export class FestivalEventStatisticsBuilder {
  static generateStatistics<T extends FestivalEvent>(
    defaultStatus: Statistics<T>["status"],
    statusStatistics: DatabaseStatusStatistics<T>[],
  ) {
    return statusStatistics.reduce<Statistics<T>[]>(
      (acc, { teamCode, count, status }) => {
        const teamIndex = acc.findIndex((stat) => stat.teamCode === teamCode);
        const previous = acc.at(teamIndex);

        if (teamIndex === -1 || !previous) {
          const initialisedStatus = this.init(
            defaultStatus,
            teamCode,
            count,
            status,
          );
          return [...acc, initialisedStatus];
        }

        const merged = this.merge(previous, count, status, teamCode);

        return updateItemToList(acc, teamIndex, merged);
      },
      [],
    );
  }

  private static init<T extends FestivalEvent>(
    defaultStatus: Statistics<T>["status"],
    teamCode: string | null,
    total: number,
    status: T["status"],
  ): Statistics<T> {
    const firstStatus = { ...defaultStatus, [status]: total };

    return { teamCode: teamCode!, total, status: firstStatus };
  }

  private static merge<T extends FestivalEvent>(
    previous: Statistics<T>,
    count: number,
    status: T["status"],
    teamCode: string | null,
  ): Statistics<T> {
    const total = previous.total + count;
    const mergedStatus = { ...previous.status, [status]: count };

    return { teamCode: teamCode!, total, status: mergedStatus };
  }
}
