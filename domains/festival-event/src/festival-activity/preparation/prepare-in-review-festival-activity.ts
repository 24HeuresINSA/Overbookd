import {
  APPROVED,
  REJECTED,
  REVIEWING,
} from "@overbookd/festival-event-constants";
import { InitInquiry, Prepare } from "./prepare-festival-activity.js";
import { ElectricitySupplies } from "./section-aggregates/electricity-supplies.js";
import { Contractors } from "./section-aggregates/contractors.js";
import { TimeWindows } from "./section-aggregates/time-windows.js";
import { IProvidePeriod } from "@overbookd/time";
import { FestivalActivity, Reviewable } from "../festival-activity.js";
import { Reviews } from "../../common/review.js";
import { InquiryOwner } from "../sections/inquiry.js";
import { InquiryRequest } from "../../common/inquiry-request.js";
import { ElectricitySupply } from "../sections/supply.js";
import { Signage } from "../sections/signa.js";
import { Contractor } from "../sections/in-charge.js";
import {
  TimeWindow,
  readablePeriodFrom,
  readablePeriodFromId,
} from "../../common/time-window.js";
import { Adherent } from "../../common/adherent.js";
import { isDraft, isRefused } from "../../festival-event.js";
import { FestivalActivityKeyEvents } from "../festival-activity.event.js";
import {
  PrepareGeneralUpdate,
  PrepareInChargeUpdate,
  PrepareSignaUpdate,
  PrepareSupplyUpdate,
  PrepareContractorCreation,
  PrepareElectricitySupplyCreation,
  PrepareElectricitySupplyUpdate,
  PrepareContractorUpdate,
  PrepareInquiryRequestCreation,
  PrepareSignageCreation,
  PrepareSignageUpdate,
  LinkInquiryDrive,
  LinkSignageCatalogItem,
  PrepareSecurityUpdate,
  PrepareInquiryRequestRemoving,
  PrepareInquiryRequestUpdating,
} from "./prepare-festival-activity.model.js";
import {
  FestivalActivityError,
  FreePassMustBePositive,
} from "../festival-activity.error.js";
import { hasAtLeastOneItem } from "@overbookd/list";
import {
  AlreadyInitialized,
  CantRemoveLastRequest,
  CantRemoveLastTimeWindow,
  Inquiries,
  NotYetInitialized,
} from "./section-aggregates/inquiries.js";
import { LocationIsRequired, Signages } from "./section-aggregates/signages.js";
import { isPrivate } from "../sections/general.js";
import { AlreadyApprovedBy } from "../../common/review.error.js";
import {
  BARRIERES,
  COMMUNICATION,
  HUMAIN,
  LOG_ELEC,
  LOG_MATOS,
  SECU,
  SIGNA,
} from "@overbookd/team-code";

class IsNotPublicActivity extends FestivalActivityError {
  constructor(missingParts: string[]) {
    const baseError = "Il n'est pas possible de rendre publique cette FA";
    super([baseError, ...missingParts].join("\n"));
  }
}

class NeedAtLeastOneTimeWindow extends FestivalActivityError {
  constructor() {
    super("Il faut garder au moins un créneau.");
  }
}

class TimeWindowNotFound extends FestivalActivityError {
  constructor() {
    super("Le créneau n'a pas été trouvé.");
  }
}

export const PrepareError = {
  IsNotPublicActivity,
  NeedAtLeastOneTimeWindow,
  AlreadyApprovedBy,
  TimeWindowNotFound,
};

type GeneralReviewer = typeof HUMAIN | typeof COMMUNICATION;

class General {
  private constructor(private readonly general: Reviewable["general"]) {}

  static init(general: Reviewable["general"]): General {
    return new General(general);
  }

  isAlreadyValidatedBy(
    reviewer: GeneralReviewer,
    reviews: Reviews<"FA">,
  ): boolean {
    switch (reviewer) {
      case COMMUNICATION:
        return reviews.communication === APPROVED;
      case HUMAIN:
        return reviews.humain === APPROVED;
    }
  }

  update(form: PrepareGeneralUpdate): Reviewable["general"] {
    const name = form.name ?? this.general.name;
    const description = form.description ?? this.general.description;
    const categories = form.categories ?? this.general.categories;
    const toPublish = form.toPublish ?? this.general.toPublish;
    const isFlagship = form.isFlagship ?? this.general.isFlagship;
    const photoLink = form.photoLink ?? this.general.photoLink;
    const { timeWindows } = this.general;

    if (!toPublish) {
      return {
        ...this.general,
        name,
        description,
        toPublish: false,
        categories: [],
        isFlagship: false,
        photoLink: null,
      };
    }

    if (
      !hasAtLeastOneItem(categories) ||
      !this.hasSetPhotoLink(photoLink) ||
      !hasAtLeastOneItem(timeWindows)
    ) {
      const missingPublicParts = [
        {
          verify: hasAtLeastOneItem(categories),
          message: "Il faut au moins une catégorie.",
        },
        {
          verify: this.hasSetPhotoLink(photoLink),
          message: "Il faut définir un lien pour la photo.",
        },
        {
          verify: hasAtLeastOneItem,
          message: "Il faut au moins un créneau.",
        },
      ]
        .filter(({ verify }) => !verify)
        .map(({ message }) => `- ${message}`);

      throw new IsNotPublicActivity(missingPublicParts);
    }

    return {
      name,
      description,
      toPublish,
      categories,
      isFlagship,
      photoLink,
      timeWindows,
    };
  }

  private hasSetPhotoLink(photoLink: string | null): photoLink is string {
    return photoLink !== null;
  }
}

export class PrepareInReviewFestivalActivity implements Prepare<Reviewable> {
  private constructor(private readonly activity: Reviewable) {}

  static build(activity: Reviewable): PrepareInReviewFestivalActivity {
    return new PrepareInReviewFestivalActivity(activity);
  }

  updateGeneral(form: PrepareGeneralUpdate): Reviewable {
    const isSwitchingPrivacy =
      form.toPublish !== undefined &&
      form.toPublish !== this.activity.general.toPublish;
    this.checkIfGeneralAlreadyApproved(
      isSwitchingPrivacy ? COMMUNICATION : undefined,
    );
    const general = General.init(this.activity.general).update(form);
    return { ...this.activity, general };
  }

  private checkIfGeneralAlreadyApproved(askingReviewer?: GeneralReviewer) {
    const { reviews, general: generalData } = this.activity;
    const defaultReviewer = generalData.toPublish ? COMMUNICATION : HUMAIN;
    const reviewer = askingReviewer ?? defaultReviewer;
    const general = General.init(generalData);

    if (general.isAlreadyValidatedBy(reviewer, reviews)) {
      throw new AlreadyApprovedBy([reviewer], "FA");
    }
  }

  addGeneralTimeWindow(period: IProvidePeriod): Reviewable {
    this.checkIfGeneralAlreadyApproved(HUMAIN);
    const timeWindows = TimeWindows.build(
      this.activity.general.timeWindows,
    ).add(period).entries;

    const general = { ...this.activity.general, timeWindows };
    return { ...this.activity, general };
  }

  updateGeneralTimeWindow(
    id: TimeWindow["id"],
    period: IProvidePeriod,
  ): Reviewable {
    this.checkIfGeneralAlreadyApproved(HUMAIN);
    const timeWindows = TimeWindows.build(
      this.activity.general.timeWindows,
    ).update(id, period).entries;

    const general = { ...this.activity.general, timeWindows };
    return { ...this.activity, general };
  }

  removeGeneralTimeWindow(id: TimeWindow["id"]): Reviewable {
    this.checkIfGeneralAlreadyApproved(HUMAIN);

    const currentGeneral = this.activity.general;
    const timeWindowsAggregate = TimeWindows.build(currentGeneral.timeWindows);
    const timeWindows = timeWindowsAggregate.remove(id).entries;

    if (isPrivate(currentGeneral)) {
      const general = { ...currentGeneral, timeWindows };
      return { ...this.activity, general };
    }

    if (!hasAtLeastOneItem(timeWindows)) throw new NeedAtLeastOneTimeWindow();

    const general = { ...currentGeneral, timeWindows };
    return { ...this.activity, general };
  }

  updateInCharge(form: PrepareInChargeUpdate): Reviewable {
    this.checkIfInChargeAlreadyApproved();
    const adherent = form.adherent ?? this.activity.inCharge.adherent;
    const team = form.team ?? this.activity.inCharge.team;

    const inCharge = { ...this.activity.inCharge, adherent, team };
    return { ...this.activity, inCharge };
  }

  private checkIfInChargeAlreadyApproved() {
    const isValidated = this.activity.reviews.humain === APPROVED;
    if (isValidated) {
      throw new AlreadyApprovedBy([HUMAIN], "FA");
    }
  }

  addContractor(contractor: PrepareContractorCreation): Reviewable {
    this.checkIfInChargeAlreadyApproved();
    const contractors = Contractors.build(
      this.activity.inCharge.contractors,
    ).add(contractor).entries;

    const inCharge = { ...this.activity.inCharge, contractors };
    return { ...this.activity, inCharge };
  }

  updateContractor(contractor: PrepareContractorUpdate): Reviewable {
    this.checkIfInChargeAlreadyApproved();
    const contractors = Contractors.build(
      this.activity.inCharge.contractors,
    ).update(contractor).entries;

    const inCharge = { ...this.activity.inCharge, contractors };
    return { ...this.activity, inCharge };
  }

  removeContractor(id: Contractor["id"]): Reviewable {
    this.checkIfInChargeAlreadyApproved();
    const contractors = Contractors.build(
      this.activity.inCharge.contractors,
    ).remove(id).entries;

    const inCharge = { ...this.activity.inCharge, contractors };
    return { ...this.activity, inCharge };
  }

  updateSigna({ location }: PrepareSignaUpdate): Reviewable {
    this.checkIfSignaAlreadyApproved();
    if (location === null) throw new LocationIsRequired();
    const signa = { ...this.activity.signa, location };
    return { ...this.activity, signa };
  }

  private checkIfSignaAlreadyApproved() {
    const isValidated = this.activity.reviews.signa === APPROVED;
    if (isValidated) {
      throw new AlreadyApprovedBy([SIGNA], "FA");
    }
  }

  addSignage(signage: PrepareSignageCreation): Reviewable {
    this.checkIfSignaAlreadyApproved();
    const signages = Signages.build(this.activity.signa.signages).add(
      signage,
    ).entries;
    const signa = { ...this.activity.signa, signages };
    return { ...this.activity, signa };
  }

  updateSignage(signage: PrepareSignageUpdate): Reviewable {
    this.checkIfSignaAlreadyApproved();
    const signages = Signages.build(this.activity.signa.signages).update(
      signage,
    ).entries;
    const signa = { ...this.activity.signa, signages };
    return { ...this.activity, signa };
  }

  removeSignage(id: Signage["id"]): Reviewable {
    this.checkIfSignaAlreadyApproved();
    const signages = Signages.build(this.activity.signa.signages).remove(
      id,
    ).entries;
    const signa = { ...this.activity.signa, signages };
    return { ...this.activity, signa };
  }

  linkSignageToCatalogItem(link: LinkSignageCatalogItem): Reviewable {
    const signages = Signages.build(
      this.activity.signa.signages,
    ).linkCatalogItem(link).entries;

    const signa = { ...this.activity.signa, signages };
    return { ...this.activity, signa };
  }

  updateSecurity(form: PrepareSecurityUpdate): Reviewable {
    this.checkIfSecurityAlreadyApproved();
    const specialNeed =
      form.specialNeed === undefined
        ? this.activity.security.specialNeed
        : form.specialNeed;
    const freePass = form.freePass ?? this.activity.security.freePass;

    if (freePass < 0) throw new FreePassMustBePositive();

    const security = { ...this.activity.inCharge, specialNeed, freePass };
    return { ...this.activity, security };
  }

  private checkIfSecurityAlreadyApproved() {
    const isValidated = this.activity.reviews.secu === APPROVED;
    if (isValidated) {
      throw new AlreadyApprovedBy([SECU], "FA");
    }
  }

  updateSupply(form: PrepareSupplyUpdate): Reviewable {
    this.checkIfSupplyAlreadyApproved();
    const supply = { ...this.activity.supply, ...form };
    return { ...this.activity, supply };
  }

  private checkIfSupplyAlreadyApproved() {
    const isValidated = this.activity.reviews.elec === APPROVED;
    if (isValidated) {
      throw new AlreadyApprovedBy([LOG_ELEC], "FA");
    }
  }

  addElectricitySupply(
    electricitySupply: PrepareElectricitySupplyCreation,
  ): Reviewable {
    this.checkIfSupplyAlreadyApproved();
    const electricity = ElectricitySupplies.build(
      this.activity.supply.electricity,
    ).add(electricitySupply).entries;

    const supply = { ...this.activity.supply, electricity };
    return { ...this.activity, supply };
  }

  updateElectricitySupply(
    electricitySupply: PrepareElectricitySupplyUpdate,
  ): Reviewable {
    this.checkIfSupplyAlreadyApproved();
    const electricity = ElectricitySupplies.build(
      this.activity.supply.electricity,
    ).update(electricitySupply).entries;

    const supply = { ...this.activity.supply, electricity };
    return { ...this.activity, supply };
  }

  removeElectricitySupply(id: ElectricitySupply["id"]): Reviewable {
    this.checkIfSupplyAlreadyApproved();
    const electricity = ElectricitySupplies.build(
      this.activity.supply.electricity,
    ).remove(id).entries;

    const supply = { ...this.activity.supply, electricity };
    return { ...this.activity, supply };
  }

  initInquiry({ request, timeWindow }: InitInquiry): Reviewable {
    if (Inquiries.alreadyInitialized(this.activity.inquiry)) {
      throw new AlreadyInitialized();
    }
    this.checkIfInquiryAlreadyApprovedBy(request.owner);

    const inquiry = Inquiries.init()
      .addRequest(request)
      .addTimeWindow(timeWindow).inquiry;

    return { ...this.activity, inquiry };
  }

  clearInquiry(): Reviewable {
    this.checkIfHasImpactOnApprovedRequests();
    const inquiry = Inquiries.init().inquiry;
    return { ...this.activity, inquiry };
  }

  addInquiryTimeWindow(
    period: IProvidePeriod,
    instigator: Adherent,
  ): Reviewable {
    this.checkIfInquiryTimeWindowsAreUpdatable();
    this.checkIfAlreadyInitialized();

    const inquiry = Inquiries.build(this.activity.inquiry).addTimeWindow(
      period,
    ).inquiry;

    return this.resetApprovalsImpactedByTimeWindowsOnLogisticRejection(
      { ...this.activity, inquiry },
      instigator,
      `l'ajout du créneau matos ${readablePeriodFrom(period)}`,
    );
  }

  updateInquiryTimeWindow(
    id: TimeWindow["id"],
    period: IProvidePeriod,
    instigator: Adherent,
  ): Reviewable {
    this.checkIfInquiryTimeWindowsAreUpdatable();
    this.checkIfAlreadyInitialized();

    const inquiry = Inquiries.build(this.activity.inquiry).updateTimeWindow(
      id,
      period,
    ).inquiry;

    return this.resetApprovalsImpactedByTimeWindowsOnLogisticRejection(
      { ...this.activity, inquiry },
      instigator,
      `la modification du créneau matos ${readablePeriodFromId(id)}`,
    );
  }

  private checkIfHasImpactOnApprovedRequests() {
    const impactedTeams = listInquiryApproversWithRequests(this.activity);
    if (impactedTeams.length > 0) {
      throw new AlreadyApprovedBy(impactedTeams, "FA");
    }
  }

  private checkIfInquiryTimeWindowsAreUpdatable() {
    if (isRejectedByLogistic(this.activity)) return;
    this.checkIfHasImpactOnApprovedRequests();
  }

  private resetApprovalsImpactedByTimeWindowsOnLogisticRejection(
    updated: Reviewable,
    instigator: Adherent,
    reason: string,
  ): Reviewable {
    if (!isRefused(updated)) return updated;

    const impactedTeams = findInquiryApproversToResetOnTimeWindowsUpdate(
      this.activity,
    );
    if (impactedTeams.length === 0) return updated;

    const resetIfImpacted = <T>(team: InquiryOwner, review: T) =>
      impactedTeams.includes(team) ? REVIEWING : review;
    const reviews = {
      ...updated.reviews,
      matos: resetIfImpacted(LOG_MATOS, updated.reviews.matos),
      elec: resetIfImpacted(LOG_ELEC, updated.reviews.elec),
      barrieres: resetIfImpacted(BARRIERES, updated.reviews.barrieres),
    };
    const history = [
      ...updated.history,
      FestivalActivityKeyEvents.resetReview(instigator, reason),
    ];

    return { ...updated, reviews, history };
  }

  private checkIfInquiryAlreadyApprovedBy(owner: InquiryOwner) {
    if (isInquiryApprovedBy(this.activity, owner)) {
      throw new AlreadyApprovedBy([owner], "FA");
    }
  }

  removeInquiryTimeWindow(
    id: TimeWindow["id"],
    instigator: Adherent,
  ): Reviewable {
    this.checkIfInquiryTimeWindowsAreUpdatable();
    const inquiry = Inquiries.build(this.activity.inquiry).removeTimeWindow(
      id,
    ).inquiry;

    if (this.hasNoTimeWindowRemaining(inquiry)) {
      throw new CantRemoveLastTimeWindow();
    }

    return this.resetApprovalsImpactedByTimeWindowsOnLogisticRejection(
      { ...this.activity, inquiry },
      instigator,
      `la suppression du créneau matos ${readablePeriodFromId(id)}`,
    );
  }

  private hasNoTimeWindowRemaining(inquiry: FestivalActivity["inquiry"]) {
    return inquiry.timeWindows.length === 0;
  }

  addInquiry(request: PrepareInquiryRequestCreation): Reviewable {
    this.checkIfInquiryAlreadyApprovedBy(request.owner);
    this.checkIfAlreadyInitialized();
    const inquiry = Inquiries.build(this.activity.inquiry).addRequest(
      request,
    ).inquiry;

    return { ...this.activity, inquiry };
  }

  private checkIfAlreadyInitialized() {
    if (!Inquiries.alreadyInitialized(this.activity.inquiry)) {
      throw new NotYetInitialized();
    }
  }

  updateInquiry(request: PrepareInquiryRequestUpdating): Reviewable {
    this.checkIfInquiryAlreadyApprovedBy(request.owner);
    const inquiry = Inquiries.build(this.activity.inquiry).updateRequest(
      request,
    ).inquiry;

    return { ...this.activity, inquiry };
  }

  removeInquiry(request: PrepareInquiryRequestRemoving): Reviewable {
    this.checkIfInquiryAlreadyApprovedBy(request.owner);
    const inquiry = Inquiries.build(this.activity.inquiry).removeRequest(
      request.slug,
    ).inquiry;

    if (this.hasNoRequestRemaining(inquiry)) {
      throw new CantRemoveLastRequest();
    }

    return { ...this.activity, inquiry };
  }

  private hasNoRequestRemaining(inquiry: FestivalActivity["inquiry"]) {
    const requests = [
      ...inquiry.gears,
      ...inquiry.barriers,
      ...inquiry.electricity,
    ];
    return requests.length === 0;
  }

  assignInquiryToDrive(link: LinkInquiryDrive): Reviewable {
    const inquiry = Inquiries.build(this.activity.inquiry).assignDrive(
      link,
    ).inquiry;

    return { ...this.activity, inquiry };
  }
}

function isInquiryApprovedBy(activity: Reviewable, owner: InquiryOwner) {
  const { reviews } = activity;
  switch (owner) {
    case LOG_MATOS:
      return reviews.matos === APPROVED;
    case LOG_ELEC:
      return reviews.elec === APPROVED;
    case BARRIERES:
      return reviews.barrieres === APPROVED;
  }
}

function isRejectedByLogistic({ reviews }: Reviewable): boolean {
  return (
    reviews.matos === REJECTED ||
    reviews.elec === REJECTED ||
    reviews.barrieres === REJECTED
  );
}

function listInquiryApproversWithRequests(
  activity: Reviewable,
): InquiryOwner[] {
  type ListAndOwner = [InquiryRequest[], InquiryOwner];

  const elec: ListAndOwner = [activity.inquiry.electricity, LOG_ELEC];
  const gear: ListAndOwner = [activity.inquiry.gears, LOG_MATOS];
  const barrier: ListAndOwner = [activity.inquiry.barriers, BARRIERES];

  return [elec, gear, barrier]
    .filter(([requests, owner]) => {
      const hasRequest = requests.length > 0;
      return hasRequest && isInquiryApprovedBy(activity, owner);
    })
    .map(([, owner]) => owner);
}

export function findInquiryApproversToResetOnTimeWindowsUpdate(
  activity: FestivalActivity,
): InquiryOwner[] {
  if (isDraft(activity)) return [];
  if (!isRejectedByLogistic(activity)) return [];
  return listInquiryApproversWithRequests(activity);
}
