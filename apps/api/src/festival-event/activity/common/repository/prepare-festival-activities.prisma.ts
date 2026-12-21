import {
  FestivalActivity,
  PrepareFestivalActivityRepository,
  PreviewFestivalActivity,
} from "@overbookd/festival-event";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { PrismaService } from "../../../../prisma.service";
import { FestivalActivityBuilder } from "./festival-activity.builder";
import {
  FestivalActivityQueryBuilder,
  SELECT_FESTIVAL_ACTIVITY,
  SELECT_FESTIVAL_ACTIVITY_PREVIEW,
  buildFestivalActivityCondition,
} from "./festival-activity.query";

export class PrismaPrepareFestivalActivities implements PrepareFestivalActivityRepository {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<PreviewFestivalActivity[]> {
    const activities = await this.prisma.festivalActivity.findMany({
      where: IS_NOT_DELETED,
      select: SELECT_FESTIVAL_ACTIVITY_PREVIEW,
      orderBy: { id: "asc" },
    });
    return activities.map(
      (activity) => FestivalActivityBuilder.fromDatabase(activity).preview,
    );
  }

  async findById(id: FestivalActivity["id"]): Promise<FestivalActivity | null> {
    const activity = await this.prisma.festivalActivity.findUnique({
      where: buildFestivalActivityCondition(id),
      select: SELECT_FESTIVAL_ACTIVITY,
    });
    if (!activity) return null;
    return FestivalActivityBuilder.fromDatabase(activity).festivalActivity;
  }

  async save(activity: FestivalActivity): Promise<FestivalActivity> {
    const updated = await this.prisma.festivalActivity.update({
      where: buildFestivalActivityCondition(activity.id),
      select: SELECT_FESTIVAL_ACTIVITY,
      data: FestivalActivityQueryBuilder.update(activity),
    });
    return FestivalActivityBuilder.fromDatabase(updated).festivalActivity;
  }
}
