import { Category } from "@overbookd/festival-event-constants";
import { IProvidePeriod, Period } from "@overbookd/time";
import { FriendCount } from "../friends";
import { Volunteer } from "../volunteer";

export type AssignableVolunteer = Volunteer & {
  totalAssignmentDuration: number;
  assignmentDuration: number;
  isRequestedOnSamePeriod: boolean;
  hasFriendAssigned: boolean;
  friendCount: FriendCount;
  assignableFriendsIds: number[];
};

export type StoredAssignment = IProvidePeriod & { category: Category | null };

export type StoredAssignableVolunteer = Omit<
  AssignableVolunteer,
  "assignmentDuration" | "isRequestedOnSamePeriod" | "totalAssignmentDuration"
> & {
  assignments: StoredAssignment[];
  requestedDuring: Period[];
};
