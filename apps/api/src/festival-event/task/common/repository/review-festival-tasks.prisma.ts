import {
  FestivalTask,
  FestivalTasksForReview,
  ReviewableWithoutConflicts,
  isDraft,
} from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import {
  FestivalTaskBuilder,
  ReviewableBuilder,
} from "./festival-task.builder";
import { findFestivalTask } from "./festival-task.query";
import { FestivalTaskWriter } from "./festival-task.writer";

export class PrismaFestivalTasksForReview implements FestivalTasksForReview {
  private readonly writer: FestivalTaskWriter;

  constructor(private readonly prisma: PrismaService) {
    this.writer = new FestivalTaskWriter(prisma);
  }

  async findById(
    id: FestivalTask["id"],
  ): Promise<ReviewableWithoutConflicts | null> {
    const task = await findFestivalTask(this.prisma.orm, id);
    if (!task) return null;
    const withConflicts = FestivalTaskBuilder.fromDatabase(task).festivalTask;
    if (isDraft(withConflicts)) return null;
    return withConflicts;
  }

  async save<T extends ReviewableWithoutConflicts>(task: T): Promise<T> {
    const updated = await this.writer.update(task);
    return ReviewableBuilder.fromDatabase(updated).festivalTask as T;
  }
}
