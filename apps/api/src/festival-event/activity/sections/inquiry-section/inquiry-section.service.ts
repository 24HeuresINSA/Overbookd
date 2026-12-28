import { Injectable, NotFoundException } from "@nestjs/common";
import {
  FestivalActivity,
  InquiryRequest,
  PrepareFestivalActivity,
  TimeWindow,
} from "@overbookd/festival-event";
import { Drive } from "@overbookd/festival-event-constants";
import {
  AddInquiryRequestForm,
  InitInquiryRequest,
  UpdateInquiryRequestForm,
} from "@overbookd/http";
import { IProvidePeriod } from "@overbookd/time";
import { RequestHydratedUser } from "../../../../authentication-zitadel/request-hydrated-user";
import { checkMembership } from "../../../../team/team.utils";
import {
  Adherents,
  Inquiries,
} from "../../common/festival-activity-common.model";

type LinkDriveToInquiryRequest = {
  activityId: FestivalActivity["id"];
  slug: InquiryRequest["slug"];
  drive: Drive;
};

@Injectable()
export class InquirySectionService {
  constructor(
    private readonly inquiries: Inquiries,
    private readonly prepare: PrepareFestivalActivity,
    private readonly adherents: Adherents,
  ) {}

  async initInquiry(
    faId: FestivalActivity["id"],
    inquiryInitializer: InitInquiryRequest,
  ) {
    const inquiry = await this.inquiries.find(inquiryInitializer.request.slug);
    if (!inquiry) {
      throw new NotFoundException("Le matos demandé n'existe pas");
    }

    const request = { ...inquiryInitializer.request, ...inquiry };
    const initializer = { ...inquiryInitializer, request };
    return this.prepare.initInquiry(faId, initializer);
  }

  async clearInquiry(faId: FestivalActivity["id"]): Promise<FestivalActivity> {
    return this.prepare.clearInquiry(faId);
  }

  async addInquiryTimeWindow(
    faId: FestivalActivity["id"],
    timeWindow: IProvidePeriod,
    user: RequestHydratedUser,
  ) {
    const instigator = (await this.adherents.find(user.id))!;
    return this.prepare.addTimeWindowInInquiry(faId, timeWindow, instigator);
  }

  async updateInquiryTimeWindow(
    faId: FestivalActivity["id"],
    timeWindowId: TimeWindow["id"],
    period: IProvidePeriod,
    user: RequestHydratedUser,
  ) {
    const instigator = (await this.adherents.find(user.id))!;
    return this.prepare.updateTimeWindowInInquiry(
      faId,
      timeWindowId,
      period,
      instigator,
    );
  }

  async removeInquiryTimeWindow(
    faId: FestivalActivity["id"],
    timeWindowId: TimeWindow["id"],
    user: RequestHydratedUser,
  ) {
    const instigator = (await this.adherents.find(user.id))!;
    return this.prepare.removeTimeWindowFromInquiry(
      faId,
      timeWindowId,
      instigator,
    );
  }

  async addInquiryRequest(
    faId: FestivalActivity["id"],
    { slug, quantity }: AddInquiryRequestForm,
  ) {
    const gear = await this.inquiries.find(slug);
    if (!gear) throw new NotFoundException("Le matos recherché n'existe pas");

    const request = { ...gear, quantity };
    return this.prepare.addInquiryRequest(faId, request);
  }

  async updateInquiryRequest(
    faId: FestivalActivity["id"],
    slug: InquiryRequest["slug"],
    { quantity }: UpdateInquiryRequestForm,
  ) {
    const gear = await this.inquiries.find(slug);
    if (!gear) throw new NotFoundException("Le matos recherché n'existe pas");

    const request = { ...gear, quantity };
    return this.prepare.updateInquiryRequest(faId, request);
  }

  async removeInquiryRequest(
    faId: FestivalActivity["id"],
    slug: InquiryRequest["slug"],
  ) {
    const inquiry = await this.inquiries.find(slug);
    return this.prepare.removeInquiryRequest(faId, {
      slug,
      owner: inquiry!.owner,
    });
  }

  async linkInquiryRequestToDrive(
    user: RequestHydratedUser,
    { activityId, slug, drive }: LinkDriveToInquiryRequest,
  ): Promise<FestivalActivity> {
    const gear = await this.inquiries.find(slug);
    if (!gear) throw new NotFoundException("Le matos recherché n'existe pas");

    checkMembership(user, gear.owner);

    return this.prepare.assignInquiryToDrive(activityId, {
      drive,
      slug,
      owner: gear.owner,
    });
  }
}
