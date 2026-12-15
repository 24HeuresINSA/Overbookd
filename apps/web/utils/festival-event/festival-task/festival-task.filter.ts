import type { FestivalTask, ReviewStatus } from "@overbookd/festival-event";
import {
  IN_REVIEW,
  VALIDATED,
  REFUSED,
  DRAFT,
  READY_TO_ASSIGN,
} from "@overbookd/festival-event-constants";
import type { User } from "@overbookd/user";
import { stringifyQueryParam } from "~/utils/http/url-params.utils";
import type { Team } from "@overbookd/team";
import type { LocationQuery } from "vue-router";
import { findTaskReviewerStatusByString } from "./festival-task.utils";
import {
  WRITER_QUERY_PARAM,
  ITEMS_PER_PAGE_QUERY_PARAM,
  REVIEWER_QUERY_PARAM,
  SEARCH_QUERY_PARAM,
  STATUS_QUERY_PARAM,
  TEAM_QUERY_PARAM,
} from "../festival-event.constant";
import { HUMAIN, LOG_ELEC, LOG_MATOS } from "@overbookd/team-code";

export type TaskReviewsFilter = {
  humain?: ReviewStatus<"FT">;
  matos?: ReviewStatus<"FT">;
  elec?: ReviewStatus<"FT">;
};

export type TaskFilters = TaskReviewsFilter & {
  search?: string;
  team?: Team;
  writer?: User;
  status?: FestivalTask["status"];
  reviewer?: User;
  itemsPerPage?: number;
};

export class TaskFilterBuilder {
  static getFromRouteQuery(query: LocationQuery): TaskFilters {
    const search = this.extractQueryParamsValue(query, SEARCH_QUERY_PARAM);
    const team = this.extractQueryParamsValue(query, TEAM_QUERY_PARAM);
    const writer = this.extractQueryParamsValue(query, WRITER_QUERY_PARAM);
    const status = this.extractQueryParamsValue(query, STATUS_QUERY_PARAM);
    const reviewer = this.extractQueryParamsValue(query, REVIEWER_QUERY_PARAM);
    const itemsPerPage = this.extractQueryParamsValue(
      query,
      ITEMS_PER_PAGE_QUERY_PARAM,
    );
    const humainReview = this.extractQueryParamsValue(query, HUMAIN);
    const matosReview = this.extractQueryParamsValue(query, LOG_MATOS);
    const elecReview = this.extractQueryParamsValue(query, LOG_ELEC);

    return {
      ...search,
      ...team,
      ...writer,
      ...status,
      ...reviewer,
      ...itemsPerPage,
      ...humainReview,
      ...matosReview,
      ...elecReview,
    };
  }

  private static extractQueryParamsValue(
    params: LocationQuery,
    key: keyof TaskFilters,
  ): TaskFilters {
    switch (key) {
      case SEARCH_QUERY_PARAM: {
        const searchString = stringifyQueryParam(params.search);
        const search = searchString ? searchString : undefined;
        return search ? { search } : {};
      }
      case TEAM_QUERY_PARAM: {
        const teamCode = stringifyQueryParam(params.team);
        const teamStore = useTeamStore();
        const team = teamStore.getTeamByCode(teamCode);
        return team ? { team } : {};
      }
      case WRITER_QUERY_PARAM: {
        const writerId = stringifyQueryParam(params.writer);
        const defaultId = isNaN(+writerId) ? 0 : +writerId;
        const userStore = useUserStore();
        const writer = userStore.taskWriters.find(({ id }) => id === defaultId);
        return writer ? { writer } : {};
      }
      case STATUS_QUERY_PARAM: {
        const statusString = stringifyQueryParam(params.status);
        const status = findStatus(statusString);
        return status ? { status } : {};
      }
      case REVIEWER_QUERY_PARAM: {
        const reviewerId = stringifyQueryParam(params.reviewer);
        const defaultId = isNaN(+reviewerId) ? 0 : +reviewerId;
        const userStore = useUserStore();
        const reviewer = userStore.volunteers.find(
          ({ id }) => id === defaultId,
        );
        return reviewer ? { reviewer } : {};
      }
      case ITEMS_PER_PAGE_QUERY_PARAM: {
        const itemsPerPage = stringifyQueryParam(params.itemsPerPage);
        const isValid = itemsPerPage && !isNaN(+itemsPerPage);
        return isValid ? { itemsPerPage: +itemsPerPage } : {};
      }
      case HUMAIN: {
        const review = stringifyQueryParam(params.humain);
        const humain = findTaskReviewerStatusByString(review);
        return humain ? { humain } : {};
      }
      case LOG_MATOS: {
        const review = stringifyQueryParam(params.matos);
        const matos = findTaskReviewerStatusByString(review);
        return matos ? { matos } : {};
      }
      case LOG_ELEC: {
        const review = stringifyQueryParam(params.elec);
        const elec = findTaskReviewerStatusByString(review);
        return elec ? { elec } : {};
      }
    }
  }
}

export function findStatus(status: string): FestivalTask["status"] | undefined {
  if (!status) return undefined;
  switch (status) {
    case IN_REVIEW:
    case VALIDATED:
    case REFUSED:
    case READY_TO_ASSIGN:
      return status;
    case DRAFT:
    default:
      return DRAFT;
  }
}
