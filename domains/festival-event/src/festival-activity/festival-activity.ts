import type { FestivalActivityAction } from "@overbookd/festival-event-constants";
import {
  DRAFT,
  IN_REVIEW,
  READY_TO_ASSIGN,
  REFUSED,
  VALIDATED,
} from "@overbookd/festival-event-constants";
import { Feedback } from "../common/feedback";
import {
  InReviewReviews,
  RefusedReviews,
  ValidatedReviews,
} from "../common/review";
import type { TimeWindow } from "../common/time-window";
import { DraftGeneral, General } from "./sections/general";
import { DraftInCharge, InCharge } from "./sections/in-charge";
import { Inquiry } from "./sections/inquiry";
import { DraftSigna, Signa } from "./sections/signa";
import { Supply } from "./sections/supply";

type Security = {
  specialNeed: string | null;
  freePass: number;
};

export type KeyEvent = {
  action: FestivalActivityAction;
  by: Preview["adherent"];
  at: Date;
  description: string;
};

export type Draft = {
  id: number;
  status: typeof DRAFT;
  general: DraftGeneral;
  inCharge: DraftInCharge;
  signa: DraftSigna;
  security: Security;
  supply: Supply;
  inquiry: Inquiry;
  feedbacks: Feedback[];
  history: KeyEvent[];
  tasks: FestivalTaskChild[];
};

type ReviewableBase = {
  id: number;
  general: General;
  inCharge: InCharge;
  signa: Signa;
  security: Security;
  supply: Supply;
  inquiry: Inquiry;
  feedbacks: Feedback[];
  history: KeyEvent[];
  tasks: FestivalTaskChild[];
};

export type InReview = ReviewableBase & {
  status: typeof IN_REVIEW;
  reviews: InReviewReviews<"FA">;
};

export type Validated = ReviewableBase & {
  status: typeof VALIDATED;
  reviews: ValidatedReviews<"FA">;
};

export type Refused = ReviewableBase & {
  status: typeof REFUSED;
  reviews: RefusedReviews<"FA">;
};

export type Reviewable = InReview | Validated | Refused;

export type FestivalActivity = Draft | Reviewable;

export type CreateFestivalActivityForm = {
  name: string;
};

type PreviewBase = {
  id: FestivalActivity["id"];
  name: FestivalActivity["general"]["name"];
  adherent: FestivalActivity["inCharge"]["adherent"];
  needSupply: boolean;
};

type PreviewReviewableBase = PreviewBase & {
  team: Reviewable["inCharge"]["team"];
};

export type InReviewPreview = PreviewReviewableBase & {
  status: InReview["status"];
  reviews: InReviewReviews<"FA">;
};

export type ValidatedPreview = PreviewReviewableBase & {
  status: Validated["status"];
  reviews: ValidatedReviews<"FA">;
};

export type RefusedPreview = PreviewReviewableBase & {
  status: Refused["status"];
  reviews: RefusedReviews<"FA">;
};

export type PreviewReviewable =
  InReviewPreview | ValidatedPreview | RefusedPreview;

export type PreviewDraft = PreviewBase & {
  status: Draft["status"];
  team: Draft["inCharge"]["team"];
};

export type Preview = PreviewReviewable | PreviewDraft;

export type FestivalTaskChild = {
  id: number;
  name: string;
  status:
    | typeof DRAFT
    | typeof IN_REVIEW
    | typeof REFUSED
    | typeof VALIDATED
    | typeof READY_TO_ASSIGN;
  mobilizations: TimeWindow[];
  assignments: TimeWindow[];
};
