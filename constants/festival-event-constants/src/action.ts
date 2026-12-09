export const CREATED = "CREATED";
export const COMMENTED = "COMMENTED";
export const READY_TO_REVIEW = "READY_TO_REVIEW";
export const APPROVED = "APPROVED";
export const REJECTED = "REJECTED";
export const RESET_REVIEW = "RESET_REVIEW";
export const ASSIGNMENT_STARTED = "ASSIGNMENT_STARTED";
export const FORCED_UPDATE = "FORCED_UPDATE";

export const festivalActivityActions = [
  CREATED,
  COMMENTED,
  READY_TO_REVIEW,
  APPROVED,
  REJECTED,
  RESET_REVIEW,
] as const;

export type FestivalActivityAction = (typeof festivalActivityActions)[number];

export const festivalTaskActions = [
  ...festivalActivityActions,
  ASSIGNMENT_STARTED,
  FORCED_UPDATE,
] as const;

export type FestivalTaskAction = (typeof festivalTaskActions)[number];
