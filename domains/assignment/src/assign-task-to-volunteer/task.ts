import { Category, Status } from "@overbookd/festival-event-constants";
import { Assignment, AssignmentSummary } from "./assignment";

export type TaskIdentifier = {
  id: number;
  name: string;
};

export type TaskCategorized = TaskIdentifier & {
  topPriority: boolean;
  category?: Category | null;
  inChargeTeam: string;
};

export type TaskCategorizedForPlanning = TaskCategorized & {
  status: Status;
  hasFriendsAssigned: boolean;
};

export type TaskWithAssignmentsSummary = Omit<
  TaskCategorized,
  "topPriority" | "inChargeTeam"
> & {
  assignments: AssignmentSummary[];
};

export type Task = TaskCategorized & {
  assignments: Assignment[];
};

export type TaskForAssignment = TaskCategorized & {
  teams: string[];
  lastAssignmentEnd: Date;
};
