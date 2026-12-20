import { IProvidePeriod } from "@overbookd/time";

export type TimelineActivity = {
  id: number;
  name: string;
  team: string;
};

export type TimelineAssignee = {
  firstName: string;
  lastName: string;
  teams: string[];
  as?: string;
  phoneNumber: string;
};

export type TimelineAssignment = IProvidePeriod & {
  assignees: TimelineAssignee[];
};

export type TimelineMobilization = IProvidePeriod & {
  teams: string[];
  assignments: TimelineAssignment[];
};

export type TimelineTask = {
  id: number;
  name: string;
  appointment: string;
  mobilizations: TimelineMobilization[];
  topPriority: boolean;
};

export type TimelineEvent = {
  activity: TimelineActivity;
  tasks: TimelineTask[];
};
