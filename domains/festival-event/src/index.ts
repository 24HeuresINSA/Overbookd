//  **********************
//  COMMON MODULE
//  **********************
export type { Adherent } from "./common/adherent";
export type { Feedback } from "./common/feedback";
export type { FestivalEventIdentifier } from "./common/festival-event";
export { isAssignedToDrive } from "./common/inquiry-request";
export type {
  AssignDrive,
  BaseInquiryRequest,
  InquiryRequest,
  InquiryRequestAssigned,
} from "./common/inquiry-request";
export type { Location } from "./common/location";
export {
  getNameFromReviewer,
  isRefusedReviews,
  isValidatedReviews,
} from "./common/review";
export type {
  ApprovalReviewStatus,
  InReviewReviews,
  RefusedReviews,
  RejectionReviewStatus,
  ReviewStatus,
  Reviewer,
  ReviewingStatus,
  ValidatedReviews,
} from "./common/review";
export type { TimeWindow } from "./common/time-window";

//  **********************
//  FESTIVAL ACTIVITY MODULE
//  **********************
export type {
  CreateFestivalActivityForm,
  FestivalActivity,
  Draft as FestivalActivityDraft,
  InReview as FestivalActivityInReview,
  KeyEvent as FestivalActivityKeyEvent,
  Refused as FestivalActivityRefused,
  Reviewable as FestivalActivityReviewable,
  Validated as FestivalActivityValidated,
  FestivalTaskChild,
  Preview as PreviewFestivalActivity,
  PreviewDraft as PreviewFestivalActivityDraft,
  PreviewReviewable as PreviewFestivalActivityReviewable,
} from "./festival-activity/festival-activity";
export { FestivalActivityError } from "./festival-activity/festival-activity.error";
export { previewOf as previewOfActivity } from "./festival-activity/preview-of";

export type { Contractor } from "./festival-activity/sections/in-charge";

// INQUIRY
export type {
  InquiryOwner,
  InquiryWithPotentialRequests,
  InquiryWithRequests,
  WithInquiries,
} from "./festival-activity/sections/inquiry";

export type { ElectricitySupply } from "./festival-activity/sections/supply";

export type { Public as PublicGeneral } from "./festival-activity/sections/general";
export {
  AFFICHE,
  BACHE,
  PANNEAU,
  isLinkedToCatalogItem,
  signageTypes,
} from "./festival-activity/sections/signa";
export type {
  BaseSignage,
  Signage,
  SignageCatalogItem,
  SignageType,
} from "./festival-activity/sections/signa";

// CREATION
export { CreateFestivalActivity } from "./festival-activity/creation/creation";
export type {
  CreateFestivalActivityRepository,
  FestivalActivityCreationForm,
} from "./festival-activity/creation/creation";
export { InMemoryCreateFestivalActivityRepository } from "./festival-activity/creation/festival-activities.inmemory";
export { defaultDraft } from "./festival-activity/festival-activity.factory";

// PREPARATION
export { PrepareFestivalActivity } from "./festival-activity/preparation/prepare-festival-activity";
export type {
  InitInquiry,
  PrepareFestivalActivityRepository,
} from "./festival-activity/preparation/prepare-festival-activity";
export type {
  PrepareContractorCreation,
  PrepareContractorUpdate,
  PrepareElectricitySupplyCreation,
  PrepareElectricitySupplyUpdate,
  PrepareGeneralUpdate,
  PrepareInChargeUpdate,
  PrepareInquiryRequestCreation,
  PrepareSecurityUpdate,
  PrepareSignaUpdate,
  PrepareSignageCreation,
  PrepareSignageUpdate,
  PrepareSupplyUpdate,
} from "./festival-activity/preparation/prepare-festival-activity.model";
export { findInquiryApproversToResetOnTimeWindowsUpdate } from "./festival-activity/preparation/prepare-in-review-festival-activity";

//ASK FOR REVIEW
export {
  AskForReview,
  isReviewer as isActivityReviewer,
} from "./festival-activity/ask-for-review/ask-for-review";
export type { AskForReviewFestivalActivityRepository } from "./festival-activity/ask-for-review/ask-for-review";
export { InMemoryAskForReviewFestivalActivityRepository } from "./festival-activity/ask-for-review/festival-activities.inmemory";
export { ReviewableSpecification } from "./festival-activity/ask-for-review/in-review-festival-activity";
export type {
  FestivalActivityWithoutStatus,
  InReviewWithoutStatus,
} from "./festival-activity/ask-for-review/in-review-festival-activity";

// Reviewing
export { Reviewing } from "./festival-activity/reviewing/reviewing";
export type { ReviewingFestivalActivities } from "./festival-activity/reviewing/reviewing";

//  **********************
//  FESTIVAL TASK MODULE
//  **********************
export {
  AskForReview as AskForReviewTask,
  isReviewer as isTaskReviewer,
} from "./festival-task/ask-for-review/ask-for-review";
export type {
  AskForReviewTasks,
  ReviewerStat,
  Reviewers,
} from "./festival-task/ask-for-review/ask-for-review";
export {
  InChargeInstructionsSpecification,
  InReviewSpecification,
} from "./festival-task/ask-for-review/in-review-specification";
export { CreateFestivalTask } from "./festival-task/create/create";
export type { FestivalTasksForCreate } from "./festival-task/create/create";
export { EnableAssignment } from "./festival-task/enable-assignment/enable-assignment";
export type {
  FestivalTasksForEnableAssignment,
  VolunteersForEnableAssignment,
} from "./festival-task/enable-assignment/enable-assignment";
export { isReadyToAssign } from "./festival-task/festival-task";
export type {
  Categorize,
  FestivalTask,
  Draft as FestivalTaskDraft,
  InReview as FestivalTaskInReview,
  ReadyToAssign as FestivalTaskReadyToAssign,
  Refused as FestivalTaskRefused,
  Reviewable as FestivalTaskReviewable,
  Validated as FestivalTaskValidated,
  Preview as PreviewFestivalTask,
  PreviewDraft as PreviewFestivalTaskDraft,
  PreviewInReview as PreviewFestivalTaskInReview,
  PreviewReadyToAssign as PreviewFestivalTaskReadyToAssign,
  PreviewRefused as PreviewFestivalTaskRefused,
  PreviewReviewable as PreviewFestivalTaskReviewable,
  PreviewValidated as PreviewFestivalTaskValidated,
} from "./festival-task/festival-task";
export { FestivalTaskError } from "./festival-task/festival-task.error";
export type { KeyEvent as FestivalTaskKeyEvent } from "./festival-task/festival-task.event";
export {
  PrepareFestivalTask,
  extractApprovers,
} from "./festival-task/prepare/prepare";
export type {
  AddMobilization,
  FestivalTasksForPrepare,
  UpdateGeneral,
  UpdateInstructions,
  UpdateMobilization,
} from "./festival-task/prepare/prepare";
export type {
  ForceGlobalInstructions,
  ForceInChargeInstructions,
  ForceInstructions,
} from "./festival-task/prepare/sections/instructions";
export { previewOf as previewOfTask } from "./festival-task/preview-of";
export { RemoveFestivalTask } from "./festival-task/remove/remove";
export type { FestivalTasksForRemoval } from "./festival-task/remove/remove";
export {
  Review as ReviewTask,
  canIgnoreFestivalTaskAs,
} from "./festival-task/review/review";
export type { FestivalTasksForReview } from "./festival-task/review/review";
export type {
  Contact,
  Volunteer,
  WithInChargeInstructions,
  WithoutInChargeInstructions,
} from "./festival-task/sections/instructions";
export {
  requirableTeams,
  requirableTeamsExtended,
} from "./festival-task/sections/mobilizations";
export type {
  Assignment,
  AtLeastOneTeam,
  AtLeastOneVolunteer,
  Conflicts,
  FestivalTaskLink,
  Mobilization,
  MobilizationOptions,
  ReviewableMobilization,
  TeamMobilization,
  VolunteerWithConflicts,
} from "./festival-task/sections/mobilizations";
export { ViewFestivalTask } from "./festival-task/view/view";
export type { FestivalTasksForView } from "./festival-task/view/view";
export { FestivalTaskTranslator } from "./festival-task/volunteer-conflicts";
export type {
  DraftWithoutConflicts,
  WithConflicts as FestivalTaskWithConflicts,
  WithoutConflicts as FestivalTaskWithoutConflicts,
  ReadyToAssignWithConflicts,
  ReadyToAssignWithoutConflicts,
  RefusedWithoutConflicts,
  ReviewableWithoutConflicts,
  VolunteerConflicts,
} from "./festival-task/volunteer-conflicts";

//  **********************
//  FESTIVAL EVENT MODULE
//  **********************
export {
  FestivalEventError,
  isDraft,
  isInReview,
  isRefused,
  isValidated,
} from "./festival-event";
export type { FestivalEvent } from "./festival-event";
