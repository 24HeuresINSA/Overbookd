import {
  AskForReviewTasks,
  DraftWithoutConflicts,
  FestivalTaskError,
  FestivalTaskInReview,
  isInReview,
  isRefused,
  RefusedWithoutConflicts,
} from "@overbookd/festival-event";
import { DRAFT } from "@overbookd/festival-event-constants";
import { PrismaService } from "../../../../prisma.service";
import {
  DraftBuilder,
  FestivalTaskBuilder,
  ReviewableBuilder,
} from "./festival-task.builder";
import { findFestivalTask } from "./festival-task.query";
import { FestivalTaskWriter } from "./festival-task.writer";

export class PrismaAskForReview implements AskForReviewTasks {
  private readonly writer: FestivalTaskWriter;

  constructor(private readonly prisma: PrismaService) {
    this.writer = new FestivalTaskWriter(prisma);
  }

  async findById(
    id: number,
  ): Promise<DraftWithoutConflicts | RefusedWithoutConflicts | null> {
    const task = await findFestivalTask(this.prisma.orm, id);
    if (!task) return null;
    if (task.status === DRAFT) {
      return DraftBuilder.fromDatabase(task).festivalTask;
    }
    const inReview = ReviewableBuilder.fromDatabase(task).festivalTask;
    return isRefused(inReview) ? inReview : null;
  }

  async save(task: FestivalTaskInReview): Promise<FestivalTaskInReview> {
    const updated = await this.writer.askForReview(task);
    const { festivalTask } = FestivalTaskBuilder.fromDatabase(updated);
    if (!isInReview(festivalTask)) {
      throw new FestivalTaskError("La FT n'est pas encore en relecture");
    }
    return festivalTask;
  }
}
