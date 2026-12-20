import type { Team } from "@overbookd/team";
import { OverDate } from "@overbookd/time";
import type { LocationQuery } from "vue-router";
import {
  stringifyArrayQueryParam,
  stringifyQueryParam,
} from "~/utils/http/url-params.utils";

export type TimelineFilters = {
  start?: Date;
  end?: Date;
  search?: string;
  teams?: Team[];
  requiredTeams?: Team[];
};

export class TimelineFilterBuilder {
  static getFromRouteQuery(query: LocationQuery): TimelineFilters {
    const start = this.extractQueryParamsValue(query, "start");
    const end = this.extractQueryParamsValue(query, "end");
    const search = this.extractQueryParamsValue(query, "search");
    const teams = this.extractQueryParamsValue(query, "teams");
    const requiredTeams = this.extractQueryParamsValue(query, "requiredTeams");
    return { ...start, ...end, ...search, ...teams, ...requiredTeams };
  }

  private static extractQueryParamsValue(
    params: LocationQuery,
    key: keyof TimelineFilters,
  ): TimelineFilters {
    switch (key) {
      case "start": {
        const startString = stringifyQueryParam(params.start);
        if (!startString) return {};
        try {
          const localStartDate = new Date(startString);
          const start = OverDate.fromLocal(localStartDate).date;
          return { start };
        } catch {
          return {};
        }
      }
      case "end": {
        const endString = stringifyQueryParam(params.end);
        if (!endString) return {};
        try {
          const localEndDate = new Date(endString);
          const end = OverDate.fromLocal(localEndDate).date;
          return { end };
        } catch {
          return {};
        }
      }
      case "search": {
        const searchString = stringifyQueryParam(params.search);
        const search = searchString ? searchString : undefined;
        return search ? { search } : {};
      }
      case "teams": {
        const codes = stringifyArrayQueryParam(params.teams);
        const teams = this.toTeams(codes);
        return teams.length > 0 ? { teams } : {};
      }
      case "requiredTeams": {
        const codes = stringifyArrayQueryParam(params.requiredTeams);
        const requiredTeams = this.toTeams(codes);
        return requiredTeams.length > 0 ? { requiredTeams } : {};
      }
    }
  }

  private static toTeams(codes: string[]): Team[] {
    const teamStore = useTeamStore();
    return codes
      .map((code) => {
        const team = teamStore.getTeamByCode(code);
        return team ? { ...team } : undefined;
      })
      .filter((team) => team !== undefined);
  }
}
