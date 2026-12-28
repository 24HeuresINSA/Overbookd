import { PreviewFestivalActivity } from "@overbookd/festival-event";
import { Drive } from "@overbookd/festival-event-constants";
import {
  ActivityGearSearchOptions,
  PreviewForCommunication,
  PreviewForLogistic,
  PreviewForSecurity,
} from "@overbookd/http";
import { toList } from "../../../../common/query/list";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { PrismaService } from "../../../../prisma.service";
import { PreviewForSigna } from "../../preview/signa-preview";
import { Previews } from "../festival-activity-common.model";
import { FestivalActivityBuilder } from "./festival-activity.builder";
import { selectFestivalActivity } from "./festival-activity.query";
import {
  hasInquiryMatching,
  IS_PUBLIC,
  selectPreviewForCommunication,
  selectPreviewForLogistic,
  selectPreviewForSecurity,
  selectPreviewForSigna,
  shouldBeInSecurityDashboard,
  shouldBeInSignaPreview,
} from "./previews.query";

export class PrismaPreviews implements Previews {
  constructor(private readonly prisma: PrismaService) {}

  async byAdherentId(adherentId: number): Promise<PreviewFestivalActivity[]> {
    const activities = await this.prisma.orm.FestivalActivity.with(
      selectFestivalActivity,
    )
      .where({ ...IS_NOT_DELETED, adherentId })
      .orderBy(({ id }) => id.asc())
      .all();
    return activities.map(
      (activity) => FestivalActivityBuilder.fromDatabase(activity).preview,
    );
  }

  async forLogistic(
    searchOptions: ActivityGearSearchOptions,
  ): Promise<PreviewForLogistic[]> {
    const fromDatabase = await this.prisma.orm.FestivalActivity.with(
      selectPreviewForLogistic,
    )
      .where(hasInquiryMatching(searchOptions))
      .all();

    return fromDatabase.map((activity) => ({
      id: activity.id,
      name: activity.name,
      status: activity.status,
      team: activity.teamCode,
      inquiries: activity.inquiries.map((inquiry) => {
        const drive = inquiry.drive ? (inquiry.drive as Drive) : undefined;
        return {
          drive,
          quantity: inquiry.quantity,
          isPonctualUsage: inquiry.catalogItem.isPonctualUsage,
          isConsumable: inquiry.catalogItem.isConsumable,
          slug: inquiry.catalogItem.slug,
          name: inquiry.catalogItem.name,
          owner: inquiry.catalogItem.category?.owner?.name,
          category: inquiry.catalogItem.category?.name,
        };
      }),
    }));
  }

  async forSecurity(): Promise<PreviewForSecurity[]> {
    const fromDatabase = await this.prisma.orm.FestivalActivity.with(
      selectPreviewForSecurity,
    )
      .where(shouldBeInSecurityDashboard)
      .all();

    return fromDatabase.map((activity) => ({
      id: activity.id,
      name: activity.name,
      status: activity.status,
      team: activity.teamCode,
      timeWindows: activity.generalTimeWindows,
      specialNeeds: activity.specialNeed,
      freePass: activity.freePass,
    }));
  }

  async forCommunication(): Promise<PreviewForCommunication[]> {
    const fromDatabase = await this.prisma.orm.FestivalActivity.with(
      selectPreviewForCommunication,
    )
      .where(IS_PUBLIC)
      .all();

    return fromDatabase.map((activity) => ({
      id: activity.id,
      status: activity.status,
      name: activity.name,
      timeWindows: activity.generalTimeWindows,
      description: activity.description,
      photoLink: activity.photoLink,
      isFlagship: activity.isFlagship,
      categories: toList(activity.categories),
    }));
  }

  async forSigna(): Promise<PreviewForSigna[]> {
    const fromDatabase = await this.prisma.orm.FestivalActivity.with(
      selectPreviewForSigna,
    )
      .where(shouldBeInSignaPreview)
      .all();

    return fromDatabase.map((activity) => ({
      id: activity.id,
      name: activity.name,
      status: activity.status,
      team: activity.team?.name ?? "",
      locationName: activity.location?.name ?? "",
      signages: activity.signages.map((signage) => ({
        ...signage,
        catalogName: signage.catalogItem?.name ?? "",
      })),
    }));
  }
}
