import {
  FestivalActivity,
  FestivalActivityReviewable,
  ReviewingFestivalActivities,
} from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import { FestivalActivityBuilder } from "./festival-activity.builder";
import { findFestivalActivity } from "./festival-activity.query";
import { FestivalActivityWriter } from "./festival-activity.writer";

export class PrismaReviewingFestivalActivities implements ReviewingFestivalActivities {
  private readonly writer: FestivalActivityWriter;

  constructor(private readonly prisma: PrismaService) {
    this.writer = new FestivalActivityWriter(prisma);
  }

  async findById(id: FestivalActivity["id"]): Promise<FestivalActivity | null> {
    const activity = await findFestivalActivity(this.prisma.orm, id);
    if (!activity) return null;
    return FestivalActivityBuilder.fromDatabase(activity).festivalActivity;
  }

  async save<T extends FestivalActivityReviewable>(activity: T): Promise<T> {
    const updated = await this.writer.update(activity);
    return FestivalActivityBuilder.fromDatabase(updated).festivalActivity as T;
  }
}
