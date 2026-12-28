import {
  BaseSignage,
  FestivalActivity,
  FestivalActivityDraft,
  FestivalActivityReviewable,
  FestivalActivityWithoutStatus,
  FestivalTaskChild,
  InquiryRequest,
  FestivalActivityKeyEvent as KeyEvent,
  PreviewFestivalActivity,
  PreviewFestivalActivityDraft,
  PreviewFestivalActivityReviewable,
  ReviewStatus,
  ReviewableSpecification,
  Reviewer,
  SignageCatalogItem,
  isRefusedReviews,
  isValidatedReviews,
} from "@overbookd/festival-event";
import {
  APPROVED,
  COMMENTED,
  CREATED,
  DRAFT,
  IN_REVIEW,
  READY_TO_REVIEW,
  REFUSED,
  REJECTED,
  RESET_REVIEW,
  REVIEWING,
  VALIDATED,
} from "@overbookd/festival-event-constants";
import {
  BARRIERES,
  COMMUNICATION,
  HUMAIN,
  LOG_ELEC,
  LOG_MATOS,
  SECU,
  SIGNA,
} from "@overbookd/team-code";
import { DatabaseList, toList } from "../../../../common/query/list";

type DatabaseReview = {
  team: Reviewer<"FA">;
  status: ReviewStatus<"FA">;
};

type DatabaseGeneral = Omit<
  FestivalActivity["general"],
  "timeWindows" | "categories"
> & {
  categories: DatabaseList;
  generalTimeWindows: FestivalActivity["general"]["timeWindows"];
};

type DatabaseInCharge = Omit<
  FestivalActivity["inCharge"],
  "team" | "adherent"
> & {
  adherent: FestivalActivity["inCharge"]["adherent"] | null;
  teamCode: FestivalActivity["inCharge"]["team"];
};

type DatabaseInquiryRequest = {
  slug: InquiryRequest["slug"];
  quantity: InquiryRequest["quantity"];
  drive: string | null;
  catalogItem: {
    name: InquiryRequest["name"];
    category: { owner: { code: string } | null } | null;
  };
};

type DatabaseSignage = BaseSignage & {
  catalogItem: SignageCatalogItem | null;
};

type DatabaseSigna = {
  location: FestivalActivity["signa"]["location"];
  signages: DatabaseSignage[];
};

type DatabaseInquiry = {
  inquiryTimeWindows: FestivalActivity["inquiry"]["timeWindows"];
  inquiries: DatabaseInquiryRequest[];
};

type DatabaseKeyEvent = {
  event: KeyEvent["action"];
  at: KeyEvent["at"];
  instigator: KeyEvent["by"];
  context: KeyEvent["description"] | null;
};

type DatabaseFestivalActivity = DatabaseGeneral &
  DatabaseInCharge &
  FestivalActivity["security"] &
  FestivalActivity["supply"] &
  DatabaseSigna &
  DatabaseInquiry & {
    id: FestivalActivity["id"];
    status: FestivalActivity["status"];
    reviews: DatabaseReview[];
    feedbacks: FestivalActivity["feedbacks"];
    events: DatabaseKeyEvent[];
    festivalTasks: FestivalTaskChild[];
  };

type VisualizeFestivalActivity<
  Activity extends FestivalActivity = FestivalActivity,
  Preview extends PreviewFestivalActivity = PreviewFestivalActivity,
> = {
  preview: Preview;
  festivalActivity: Activity;
};

export class FestivalActivityBuilder<T extends FestivalActivity> {
  constructor(protected readonly activity: T) {}

  static fromDatabase(
    activityData: DatabaseFestivalActivity,
  ): VisualizeFestivalActivity {
    const activityWithoutStatus = this.buildActivityWithoutStatus(activityData);

    switch (activityData.status) {
      case DRAFT:
        return DraftBuilder.init(activityWithoutStatus);
      case IN_REVIEW:
      case VALIDATED:
      case REFUSED:
        return ReviewableBuilder.init(activityWithoutStatus);
    }
  }

  protected static buildActivityWithoutStatus(
    activityData: DatabaseFestivalActivity,
  ) {
    const activityWithoutStatus = {
      id: activityData.id,
      reviews: this.formatReviews(activityData.reviews),
      general: {
        name: activityData.name,
        description: activityData.description,
        categories: toList(activityData.categories),
        toPublish: activityData.toPublish,
        isFlagship: activityData.isFlagship,
        photoLink: activityData.photoLink,
        timeWindows: activityData.generalTimeWindows,
      },
      inCharge: {
        team: activityData.teamCode,
        adherent: activityData.adherent!,
        contractors: activityData.contractors,
      },
      signa: {
        location: activityData.location,
        signages: this.formatSignages(activityData.signages),
      },
      security: {
        specialNeed: activityData.specialNeed,
        freePass: activityData.freePass,
      },
      supply: {
        electricity: activityData.electricity,
        water: activityData.water,
      },
      inquiry: this.formatInquiry(activityData),
      feedbacks: activityData.feedbacks,
      history: this.formatHistory(activityData.events),
      tasks: activityData.festivalTasks,
    };
    return activityWithoutStatus;
  }

  private static formatSignages(signages: DatabaseSignage[]) {
    return signages.map((signage) => {
      const { catalogItem, ...signageWithoutCatalogItem } = signage;
      const catalogItemLink = catalogItem !== null ? { catalogItem } : {};
      return {
        ...signageWithoutCatalogItem,
        ...catalogItemLink,
      };
    });
  }

  private static formatInquiry(activity: DatabaseFestivalActivity) {
    const gears = activity.inquiries
      .filter((request) => isOwnedBy(request, LOG_MATOS))
      .map(this.formatInquiryRequest);

    const barriers = activity.inquiries
      .filter((request) => isOwnedBy(request, BARRIERES))
      .map(this.formatInquiryRequest);

    const electricity = activity.inquiries
      .filter((request) => isOwnedBy(request, LOG_ELEC))
      .map(this.formatInquiryRequest);

    return {
      timeWindows: activity.inquiryTimeWindows,
      gears,
      barriers,
      electricity,
    };
  }

  private static formatInquiryRequest(
    request: DatabaseInquiryRequest,
  ): InquiryRequest {
    const drive = request.drive ? { drive: request.drive } : {};
    return {
      slug: request.slug,
      name: request.catalogItem.name,
      quantity: request.quantity,
      ...drive,
    };
  }

  private static formatReviews(reviews: DatabaseReview[]) {
    if (reviews.length === 0) return {};
    return {
      humain: this.findReviewStatusByTeam(reviews, HUMAIN),
      signa: this.findReviewStatusByTeam(reviews, SIGNA),
      barrieres: this.findReviewStatusByTeam(reviews, BARRIERES),
      communication: this.findReviewStatusByTeam(reviews, COMMUNICATION),
      elec: this.findReviewStatusByTeam(reviews, LOG_ELEC),
      matos: this.findReviewStatusByTeam(reviews, LOG_MATOS),
      secu: this.findReviewStatusByTeam(reviews, SECU),
    };
  }

  private static findReviewStatusByTeam(
    reviews: DatabaseReview[],
    reviewer: Reviewer<"FA">,
  ): ReviewStatus<"FA"> {
    const review = reviews.find((review) => review.team === reviewer);
    return review?.status ?? REVIEWING;
  }

  private static formatHistory(history: DatabaseKeyEvent[]): KeyEvent[] {
    return history.map(({ instigator, event, at, context }) => ({
      action: event,
      at,
      description: context ?? getDefaultContext(event),
      by: instigator,
    }));
  }
}

class ReviewableBuilder
  extends FestivalActivityBuilder<FestivalActivityReviewable>
  implements
    VisualizeFestivalActivity<
      FestivalActivityReviewable,
      PreviewFestivalActivityReviewable
    >
{
  static init(activityWithoutStatus: FestivalActivityWithoutStatus) {
    if (!ReviewableSpecification.isSatisfiedBy(activityWithoutStatus)) {
      return DraftBuilder.init(activityWithoutStatus);
    }
    const { reviews } = activityWithoutStatus;

    if (isValidatedReviews(reviews)) {
      return new ReviewableBuilder({
        ...activityWithoutStatus,
        status: VALIDATED,
        reviews,
      });
    }
    if (isRefusedReviews(reviews)) {
      return new ReviewableBuilder({
        ...activityWithoutStatus,
        status: REFUSED,
        reviews,
      });
    }

    return new ReviewableBuilder({
      ...activityWithoutStatus,
      status: IN_REVIEW,
      reviews,
    });
  }

  get preview(): PreviewFestivalActivityReviewable {
    const supply = this.activity.supply;
    const base = {
      id: this.activity.id,
      name: this.activity.general.name,
      adherent: this.activity.inCharge.adherent,
      team: this.activity.inCharge.team,
      needSupply: supply.electricity.length > 0 || !!supply.water,
    };
    const { reviews } = this.activity;

    if (isValidatedReviews(reviews)) {
      return { ...base, reviews, status: VALIDATED };
    }
    if (isRefusedReviews(reviews)) {
      return { ...base, reviews, status: REFUSED };
    }

    return { ...base, status: IN_REVIEW, reviews };
  }

  get festivalActivity() {
    return this.activity;
  }
}

export class DraftBuilder
  extends FestivalActivityBuilder<FestivalActivityDraft>
  implements
    VisualizeFestivalActivity<
      FestivalActivityDraft,
      PreviewFestivalActivityDraft
    >
{
  static init(activityWithoutStatus: FestivalActivityWithoutStatus) {
    return new DraftBuilder({ ...activityWithoutStatus, status: DRAFT });
  }

  static fromDatabase(
    activityData: DatabaseFestivalActivity,
  ): VisualizeFestivalActivity<
    FestivalActivityDraft,
    PreviewFestivalActivityDraft
  > {
    const activityWithoutStatus = this.buildActivityWithoutStatus(activityData);
    return this.init(activityWithoutStatus);
  }

  get preview() {
    const supply = this.activity.supply;
    return {
      id: this.activity.id,
      name: this.activity.general.name,
      status: this.activity.status,
      adherent: this.activity.inCharge.adherent,
      team: this.activity.inCharge.team,
      needSupply: supply.electricity.length > 0 || !!supply.water,
    };
  }

  get festivalActivity() {
    return this.activity;
  }
}

function isOwnedBy(
  { catalogItem }: DatabaseInquiryRequest,
  team: string,
): boolean {
  return catalogItem.category!.owner!.code === team;
}

function getDefaultContext(action: KeyEvent["action"]): string {
  switch (action) {
    case CREATED:
      return "FA créée";
    case READY_TO_REVIEW:
      return "Demande de relecture de la FA";
    case APPROVED:
      return "FA approuvée";
    case REJECTED:
      return "FA rejetée";
    case COMMENTED:
      return "FA commentée";
    case RESET_REVIEW:
      return "Précédentes approbations réinitialisées";
  }
}
