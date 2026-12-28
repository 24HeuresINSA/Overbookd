import {
  AskForReviewFestivalActivityRepository,
  FestivalActivity,
  FestivalActivityError,
  FestivalActivityReviewable,
  isDraft,
} from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import { FestivalActivityBuilder } from "./festival-activity.builder";
import { findFestivalActivity } from "./festival-activity.query";
import { FestivalActivityWriter } from "./festival-activity.writer";

export class PrismaAskForReview implements AskForReviewFestivalActivityRepository {
  private readonly writer: FestivalActivityWriter;

  constructor(private readonly prisma: PrismaService) {
    this.writer = new FestivalActivityWriter(prisma);
  }

  async findById(id: number): Promise<FestivalActivity> {
    const activity = await findFestivalActivity(this.prisma.orm, id);
    if (!activity) return null!;
    return FestivalActivityBuilder.fromDatabase(activity).festivalActivity;
  }

  async save(
    activity: FestivalActivityReviewable,
  ): Promise<FestivalActivityReviewable> {
    const updated = await this.writer.askForReview(activity);
    const { festivalActivity } = FestivalActivityBuilder.fromDatabase(updated);
    if (isDraft(festivalActivity)) {
      throw new FestivalActivityError("La FA n'est pas encore en relecture");
    }
    return festivalActivity;
  }
}
