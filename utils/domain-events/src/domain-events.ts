import { Observable, filter } from "rxjs";

import type {
  PermissionGranted as PermissionGrantedEvent,
  PermissionRevoked as PermissionRevokedEvent,
  TeamLeft as TeamLeftEvent,
  TeamsJoined as TeamsJoinedEvent,
} from "@overbookd/access-manager";

import { CandidateEnrolled as CandidateEnrolledEvent } from "@overbookd/registration";
import type {
  FestivalActivityApproved,
  FestivalActivityCreated,
  FestivalActivityReadyToReview,
  FestivalActivityRejected,
} from "./festival-activity";
import {
  FestivalTaskApproved,
  FestivalTaskCreated,
  FestivalTaskDoReview,
  FestivalTaskIgnored,
  FestivalTaskReadyToAssign,
  FestivalTaskReadyToReview,
  FestivalTaskRejected,
} from "./festival-task";
import { StaffRegisteredEvent, VolunteerRegisteredEvent } from "./registration";
import type { SharedMealClosed } from "./shared-meal";

export type DomainEvent =
  | StaffRegisteredEvent
  | VolunteerRegisteredEvent
  | CandidateEnrolledEvent
  | FestivalActivityCreated
  | FestivalActivityReadyToReview
  | FestivalActivityApproved
  | FestivalActivityRejected
  | FestivalTaskCreated
  | FestivalTaskReadyToReview
  | FestivalTaskRejected
  | FestivalTaskApproved
  | FestivalTaskIgnored
  | FestivalTaskDoReview
  | FestivalTaskReadyToAssign
  | SharedMealClosed
  | PermissionGrantedEvent
  | PermissionRevokedEvent
  | TeamsJoinedEvent
  | TeamLeftEvent;

export type EventOf<T extends DomainEvent["type"]> = Extract<
  DomainEvent,
  { type: T }
>;

export function filterEvents<T extends DomainEvent["type"]>(
  type: T,
  $domainEvent: Observable<DomainEvent>,
): Observable<EventOf<T>> {
  return $domainEvent.pipe(
    filter((event): event is EventOf<T> => event.type === type),
  );
}
