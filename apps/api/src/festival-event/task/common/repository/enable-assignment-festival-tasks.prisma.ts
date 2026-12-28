import {
  FestivalTask,
  FestivalTaskReadyToAssign,
  FestivalTaskWithoutConflicts,
  FestivalTasksForEnableAssignment,
  ReadyToAssignWithoutConflicts,
} from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import {
  FestivalTaskBuilder,
  ReadyToReviewBuilder,
} from "./festival-task.builder";
import { findFestivalTask } from "./festival-task.query";
import { FestivalTaskWriter } from "./festival-task.writer";

export class PrismaEnableAssignmentFestivalTasks implements FestivalTasksForEnableAssignment {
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
    task: FestivalTaskReadyToAssign,
  ): Promise<ReadyToAssignWithoutConflicts> {
    const readyToAssign = await this.writer.enableAssignment(task);
    return ReadyToReviewBuilder.fromDatabase(readyToAssign).festivalTask;
  }
}
