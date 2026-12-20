import { describe, expect, it } from "vitest";
import type { LocationQuery } from "vue-router";
import { SELECTED_TASK_QUERY_PARAM } from "./assignment-filters.constant";
import { getSelectedTaskFromRouteQuery } from "./task-orga.filter";

describe("getSelectedTaskFromRouteQuery", () => {
  it("should return the selected task id", () => {
    const query = { [SELECTED_TASK_QUERY_PARAM]: "42" };

    expect(getSelectedTaskFromRouteQuery(query)).toBe(42);
  });

  it.each<LocationQuery>([
    {},
    { [SELECTED_TASK_QUERY_PARAM]: null },
    { [SELECTED_TASK_QUERY_PARAM]: "" },
    { [SELECTED_TASK_QUERY_PARAM]: "not-a-number" },
    { [SELECTED_TASK_QUERY_PARAM]: "0" },
    { [SELECTED_TASK_QUERY_PARAM]: "-1" },
    { [SELECTED_TASK_QUERY_PARAM]: "1.5" },
    { [SELECTED_TASK_QUERY_PARAM]: "Infinity" },
    { [SELECTED_TASK_QUERY_PARAM]: "9007199254740992" },
    { [SELECTED_TASK_QUERY_PARAM]: ["42", "43"] },
  ])("should ignore an absent or invalid task id in %j", (query) => {
    expect(getSelectedTaskFromRouteQuery(query)).toBeUndefined();
  });
});
