import {
  BARRIERES,
  COMMUNICATION,
  HUMAIN,
  LOG_ELEC,
  LOG_MATOS,
  SECU,
  SIGNA,
} from "@overbookd/team-code";
import { Adherent } from "../../common/adherent";
import { Reviewer } from "../../common/review";
import { CantAskForReview } from "../../common/review.error";
import { isDraft, isRefused } from "../../festival-event";
import {
  Draft,
  FestivalActivity,
  Refused,
  Reviewable,
} from "../festival-activity";
import { FestivalActivityNotFound } from "../festival-activity.error";
import { InReviewFestivalActivity } from "./in-review-festival-activity";

export type AskForReviewFestivalActivityRepository = {
  findById(id: FestivalActivity["id"]): Promise<FestivalActivity | null>;
  save(festivalActivity: Reviewable): Promise<Reviewable>;
};

export class AskForReview {
  constructor(
    private readonly festivalActivities: AskForReviewFestivalActivityRepository,
  ) {}

  async from(
    activityId: FestivalActivity["id"],
    instigator: Adherent,
  ): Promise<Reviewable> {
    const festivalActivity = await this.festivalActivities.findById(activityId);
    if (!festivalActivity) throw new FestivalActivityNotFound(activityId);

    if (isDraft(festivalActivity)) {
      return this.fromDraft(festivalActivity, instigator);
    }

    if (isRefused(festivalActivity)) {
      return this.fromRefused(festivalActivity, instigator);
    }

    throw new CantAskForReview(activityId);
  }

  private async fromDraft(
    activity: Draft,
    instigator: Adherent,
  ): Promise<Reviewable> {
    const inReview = InReviewFestivalActivity.init(activity, instigator);
    return this.festivalActivities.save(inReview);
  }

  private async fromRefused(
    activity: Refused,
    instigator: Adherent,
  ): Promise<Reviewable> {
    const inReview = InReviewFestivalActivity.build(activity, instigator);
    return this.festivalActivities.save(inReview);
  }
}

export function isReviewer(team: string): team is Reviewer<"FA"> {
  return [
    BARRIERES,
    COMMUNICATION,
    LOG_ELEC,
    HUMAIN,
    LOG_MATOS,
    SECU,
    SIGNA,
  ].includes(team);
}
