import { Category } from "@overbookd/festival-event-constants";
import { IProvidePeriod } from "@overbookd/time";
import { PERIOD } from "../../../common/query/period.query";
import { orm, required } from "../../../orm";

export type DatabaseAssignmentWithTaskCategory = IProvidePeriod & {
  festivalTask: { category: Category | null };
};

export type DatabaseVolunteerAssignmentStatWithAssignees = IProvidePeriod & {
  festivalTask: { category: Category | null };
  assignees: {
    personalData: {
      friends: { requestorId: number }[];
      friendRequestors: { friendId: number }[];
    };
  }[];
};

export const selectPeriodAndTaskCategory = orm.Assignment.fragment(
  (assignments) =>
    assignments
      .select(...PERIOD)
      .include("festivalTask", (task) => required(task.select("category"))),
);

export const selectAssignmentStats = orm.Assignment.fragment((assignments) =>
  assignments
    .with(selectPeriodAndTaskCategory)
    .include("assignees", (assignees) =>
      assignees.select("userId").include("personalData", (volunteer) =>
        required(
          volunteer
            .select("id")
            .include("friends", (friends) => friends.select("requestorId"))
            .include("friendRequestors", (requestors) =>
              requestors.select("friendId"),
            ),
        ),
      ),
    ),
);
