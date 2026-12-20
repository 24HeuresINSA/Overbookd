import type { TaskForAssignment } from "@overbookd/assignment";
import type { LocationQuery } from "vue-router";
import { stringifyQueryParam } from "../../http/url-params.utils";
import { SELECTED_TASK_QUERY_PARAM } from "./assignment-filters.constant";

export function getSelectedTaskFromRouteQuery(
  query: LocationQuery,
): TaskForAssignment["id"] | undefined {
  const selectedTaskId = stringifyQueryParam(query[SELECTED_TASK_QUERY_PARAM]);
  if (!selectedTaskId) return undefined;
  const selectedTask = Number(selectedTaskId);
  return Number.isSafeInteger(selectedTask) && selectedTask > 0
    ? selectedTask
    : undefined;
}
