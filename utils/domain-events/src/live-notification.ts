import type {
  PermissionGranted,
  PermissionRevoked,
  TeamLeft,
  TeamsJoined,
} from "@overbookd/access-manager";
import type { Event } from "@overbookd/event";
import {
  previewOfActivity,
  previewOfTask,
  type PreviewFestivalActivityDraft,
  type PreviewFestivalActivityReviewable,
  type PreviewFestivalTaskDraft,
  type PreviewFestivalTaskReviewable,
} from "@overbookd/festival-event";
import type { CandidateEnrolled } from "@overbookd/registration";
import {
  FESTIVAL_ACTIVITY_APPROVED,
  FESTIVAL_ACTIVITY_CREATED,
  FESTIVAL_ACTIVITY_READY_TO_REVIEW,
  FESTIVAL_ACTIVITY_REJECTED,
  type FestivalActivityApproved,
  type FestivalActivityCreated,
  type FestivalActivityReadyToReview,
  type FestivalActivityRejected,
} from "./festival-activity";
import {
  FESTIVAL_TASK_APPROVED,
  FESTIVAL_TASK_CREATED,
  FESTIVAL_TASK_DO_REVIEW,
  FESTIVAL_TASK_IGNORED,
  FESTIVAL_TASK_READY_TO_ASSIGN,
  FESTIVAL_TASK_READY_TO_REVIEW,
  FESTIVAL_TASK_REJECTED,
  type FestivalTaskApproved,
  type FestivalTaskCreated,
  type FestivalTaskDoReview,
  type FestivalTaskIgnored,
  type FestivalTaskReadyToAssign,
  type FestivalTaskReadyToReview,
  type FestivalTaskRejected,
} from "./festival-task";
import type { StaffRegisteredEvent } from "./registration";

type FestivalActivityEvent =
  | FestivalActivityCreated
  | FestivalActivityReadyToReview
  | FestivalActivityApproved
  | FestivalActivityRejected;

type FestivalActivityCreatedNotification = Event<
  typeof FESTIVAL_ACTIVITY_CREATED,
  { festivalActivity: PreviewFestivalActivityDraft }
>;

type FestivalActivityReadyToReviewNotification = Event<
  typeof FESTIVAL_ACTIVITY_READY_TO_REVIEW,
  { festivalActivity: PreviewFestivalActivityReviewable }
>;

type FestivalActivityApprovedNotification = Event<
  typeof FESTIVAL_ACTIVITY_APPROVED,
  { festivalActivity: PreviewFestivalActivityReviewable }
>;

type FestivalActivityRejectedNotification = Event<
  typeof FESTIVAL_ACTIVITY_REJECTED,
  { festivalActivity: PreviewFestivalActivityReviewable }
>;

type FestivalActivityNotification =
  | FestivalActivityCreatedNotification
  | FestivalActivityReadyToReviewNotification
  | FestivalActivityApprovedNotification
  | FestivalActivityRejectedNotification;

export function toFestivalActivityNotification(
  event: FestivalActivityEvent,
): FestivalActivityNotification {
  if (event.type === FESTIVAL_ACTIVITY_CREATED) {
    return {
      ...event,
      data: {
        festivalActivity: previewOfActivity<
          PreviewFestivalActivityDraft["status"]
        >(event.data.festivalActivity),
      },
    };
  }
  return {
    ...event,
    data: {
      festivalActivity: previewOfActivity<
        PreviewFestivalActivityReviewable["status"]
      >(event.data.festivalActivity),
    },
  };
}

type FestivalTaskEvent =
  | FestivalTaskCreated
  | FestivalTaskReadyToReview
  | FestivalTaskRejected
  | FestivalTaskApproved
  | FestivalTaskIgnored
  | FestivalTaskDoReview
  | FestivalTaskReadyToAssign;

type FestivalTaskCreatedNotification = Event<
  typeof FESTIVAL_TASK_CREATED,
  { festivalTask: PreviewFestivalTaskDraft }
>;

type FestivalTaskReadyToReviewNotification = Event<
  typeof FESTIVAL_TASK_READY_TO_REVIEW,
  { festivalTask: PreviewFestivalTaskReviewable }
>;

type FestivalTaskRejectedNotification = Event<
  typeof FESTIVAL_TASK_REJECTED,
  { festivalTask: PreviewFestivalTaskReviewable }
>;

type FestivalTaskApprovedNotification = Event<
  typeof FESTIVAL_TASK_APPROVED,
  { festivalTask: PreviewFestivalTaskReviewable }
>;

type FestivalTaskIgnoredNotification = Event<
  typeof FESTIVAL_TASK_IGNORED,
  { festivalTask: PreviewFestivalTaskReviewable }
>;

type FestivalTaskDoReviewNotification = Event<
  typeof FESTIVAL_TASK_DO_REVIEW,
  { festivalTask: PreviewFestivalTaskReviewable }
>;

type FestivalTaskReadyToAssignNotification = Event<
  typeof FESTIVAL_TASK_READY_TO_ASSIGN,
  { festivalTask: PreviewFestivalTaskReviewable }
>;

type FestivalTaskNotification =
  | FestivalTaskCreatedNotification
  | FestivalTaskReadyToReviewNotification
  | FestivalTaskRejectedNotification
  | FestivalTaskApprovedNotification
  | FestivalTaskIgnoredNotification
  | FestivalTaskDoReviewNotification
  | FestivalTaskReadyToAssignNotification;

export function toFestivalTaskNotification(
  event: FestivalTaskEvent,
): FestivalTaskNotification {
  if (event.type === FESTIVAL_TASK_CREATED) {
    return {
      ...event,
      data: {
        festivalTask: previewOfTask<PreviewFestivalTaskDraft["status"]>(
          event.data.festivalTask,
        ),
      },
    };
  }
  return {
    ...event,
    data: {
      festivalTask: previewOfTask<PreviewFestivalTaskReviewable["status"]>(
        event.data.festivalTask,
      ),
    },
  };
}

export type LiveNotification =
  | StaffRegisteredEvent
  | CandidateEnrolled
  | PermissionGranted
  | PermissionRevoked
  | TeamsJoined
  | TeamLeft
  | FestivalActivityNotification
  | FestivalTaskNotification;

type NotificationOf<T extends LiveNotification["type"]> = Extract<
  LiveNotification,
  { type: T }
>;

type LiveNotificationMessage<T extends LiveNotification["type"]> =
  MessageEvent<unknown> & NotificationOf<T>;

export type HandleEvent<T extends LiveNotification["type"]> = (
  event: LiveNotificationMessage<T>,
) => void;

export function addEventListener<T extends LiveNotification["type"]>(
  eventSource: EventSource,
  type: T,
  handler: HandleEvent<T>,
) {
  const parseAndHandle = ((event: NotificationOf<T> & MessageEvent<string>) => {
    const data: NotificationOf<T> = JSON.parse(event.data);
    handler({ ...event, data });
  }) as EventListenerOrEventListenerObject;

  eventSource.addEventListener(type, parseAndHandle);
}
