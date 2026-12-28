import { and } from "@prisma/orm-postgres/orm-client";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PERIOD_WITH_ID } from "../../../common/query/period.query";
import { FieldsOf, orm, required } from "../../../orm";
import { isFriendWith } from "./assignment.query";

export const selectTask = orm.FestivalTask.fragment((tasks) =>
  tasks.select("name", "status", "id", "category"),
);

export function isAssignedToOnExistingTask(volunteerId: number) {
  return ({ assignees, festivalTask }: FieldsOf<"Assignment">) =>
    and(
      assignees.some({ userId: volunteerId }),
      festivalTask.some(IS_NOT_DELETED),
    );
}

export function selectPlanningEventFor(volunteerId: number) {
  return orm.Assignment.fragment((assignments) =>
    assignments
      .select(...PERIOD_WITH_ID, "mobilizationId")
      .include("festivalTask", (task) => required(task.with(selectTask)))
      .include("assignees", (assignees) =>
        assignees.combine({
          volunteer: assignees.select("teamCode").where({
            userId: volunteerId,
          }),
          friendsCount: assignees.where(isFriendWith(volunteerId)).count(),
        }),
      ),
  );
}
