import { IProvidePeriod } from "@overbookd/time";
import { BreakPeriod } from "../../break-periods/break-periods";
import { AssignableVolunteer } from "../assignable-volunteer";
import { AssignmentIdentifier } from "../assignment";
import { TaskCategorizedForPlanning } from "../task";

export type PlanningEventTask = Omit<
  TaskCategorizedForPlanning,
  "topPriority" | "inChargeTeam"
>;

type AssignmentIdentifierWithoutTaskId = Omit<AssignmentIdentifier, "taskId">;

export type PlanningEvent = IProvidePeriod &
  Partial<AssignmentIdentifierWithoutTaskId> & {
    task: PlanningEventTask;
  };

export type AssignmentEvent = Required<PlanningEvent> & {
  isNamelyAssigned: boolean;
};

export function isAssignmentEvent(
  event: PlanningEvent,
): event is AssignmentEvent {
  return event.assignmentId !== undefined && event.mobilizationId !== undefined;
}

export type Planning = {
  for(volunteer: AssignableVolunteer["id"]): Promise<PlanningEvent[]>;
};

export type Availabilities = {
  for(volunteer: AssignableVolunteer["id"]): Promise<IProvidePeriod[]>;
};

export type BreakPeriods = {
  for(volunteer: AssignableVolunteer["id"]): Promise<BreakPeriod[]>;
};

export type Friends = {
  availableDuringWith(
    period: IProvidePeriod,
    volunteer: AssignableVolunteer["id"],
  ): Promise<AssignableVolunteer[]>;
};
