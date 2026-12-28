import { Volunteer } from "@overbookd/festival-event";
import {
  BY_PERIOD,
  PERIOD_WITH_ID,
} from "../../../../common/query/period.query";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { orm, required } from "../../../../orm";

export const selectMobilization = orm.FestivalTaskMobilization.fragment(
  (mobilizations) =>
    mobilizations
      .select(...PERIOD_WITH_ID, "durationSplitInHour")
      .include("volunteers", (volunteers) =>
        volunteers
          .select("volunteerId")
          .include("volunteer", (volunteer) =>
            required(volunteer.with(selectUserIdentifier)),
          ),
      )
      .include("teams", (teams) => teams.select("count", "teamCode"))
      .include("assignments", (assignments) =>
        assignments.select(...PERIOD_WITH_ID),
      )
      .orderBy(BY_PERIOD),
);

type DatabaseTeam = {
  count: number;
  teamCode: string;
};

export type DatabaseAssignment = {
  start: Date;
  end: Date;
  id: string;
};

export type DatabaseMobilization = {
  id: string;
  start: Date;
  end: Date;
  volunteers: { volunteer: Volunteer }[];
  teams: DatabaseTeam[];
  durationSplitInHour: null | number;
  assignments: DatabaseAssignment[];
};
