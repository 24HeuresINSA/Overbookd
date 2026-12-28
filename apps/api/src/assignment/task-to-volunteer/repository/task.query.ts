import { Categorize } from "@overbookd/festival-event";
import { READY_TO_ASSIGN } from "@overbookd/festival-event-constants";
import { IProvidePeriod } from "@overbookd/time";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PERIOD } from "../../../common/query/period.query";
import { orm } from "../../../orm";

export const IS_READY_AND_EXISTS = {
  ...IS_NOT_DELETED,
  status: READY_TO_ASSIGN,
} as const;

export const selectTaskWithAssignments = orm.FestivalTask.fragment((tasks) =>
  tasks
    .select("id", "name", "topPriority", "category", "teamCode")
    .include("mobilizations", (mobilizations) =>
      mobilizations
        .select("id")
        .include("teams", (teams) => teams.select("teamCode", "count"))
        .include("assignments", (assignments) =>
          assignments
            .select("id", ...PERIOD)
            .include("assignees", (assignees) =>
              assignees.select("teamCode", "userId"),
            ),
        ),
    ),
);

export type DatabaseTask = {
  topPriority: Categorize["topPriority"] | null;
  category: Categorize["category"] | null;
  id: number;
  name: string;
  teamCode: string | null;
  mobilizations: {
    id: string;
    teams: { teamCode: string; count: number }[];
    assignments: (IProvidePeriod & {
      id: string;
      assignees: { teamCode: string | null; userId: number }[];
    })[];
  }[];
};
