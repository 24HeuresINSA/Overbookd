import {
  FestivalTask,
  FestivalTaskWithoutConflicts,
  FestivalTasksForPrepare,
} from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import { FestivalTaskBuilder } from "./festival-task.builder";
import { findFestivalTask } from "./festival-task.query";
import { FestivalTaskWriter } from "./festival-task.writer";

export class PrismaPrepareFestivalTasks implements FestivalTasksForPrepare {
  private readonly writer: FestivalTaskWriter;

  constructor(private readonly prisma: PrismaService) {
    this.writer = new FestivalTaskWriter(prisma);
  }

  async findById(
    id: FestivalTask["id"],
  ): Promise<FestivalTaskWithoutConflicts | null> {
    const task = await findFestivalTask(this.prisma.orm, id);
    if (!task) return null;
    return FestivalTaskBuilder.fromDatabase(task).festivalTask;
  }

  async save(
    task: FestivalTaskWithoutConflicts,
  ): Promise<FestivalTaskWithoutConflicts> {
    const updated = await this.writer.update(task);
    return FestivalTaskBuilder.fromDatabase(updated).festivalTask;
  }
}
