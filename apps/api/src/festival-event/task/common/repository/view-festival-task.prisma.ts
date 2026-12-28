import {
  FestivalTaskWithoutConflicts,
  FestivalTasksForView,
  PreviewFestivalTask,
} from "@overbookd/festival-event";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { PrismaService } from "../../../../prisma.service";
import { FestivalTaskBuilder } from "./festival-task.builder";
import { findFestivalTask, selectFestivalTask } from "./festival-task.query";

export class PrismaViewFestivalTasks implements FestivalTasksForView {
  constructor(private readonly prisma: PrismaService) {}

  async all(): Promise<PreviewFestivalTask[]> {
    const tasks = await this.prisma.orm.FestivalTask.with(selectFestivalTask)
      .where(IS_NOT_DELETED)
      .orderBy(({ id }) => id.asc())
      .all();
    return tasks.map((task) => FestivalTaskBuilder.fromDatabase(task).preview);
  }

  async one(id: number): Promise<FestivalTaskWithoutConflicts | null> {
    const task = await findFestivalTask(this.prisma.orm, id);
    if (!task) return null;
    return FestivalTaskBuilder.fromDatabase(task).festivalTask;
  }

  async byAdherentId(adherentId: number): Promise<PreviewFestivalTask[]> {
    const tasks = await this.prisma.orm.FestivalTask.with(selectFestivalTask)
      .where({ ...IS_NOT_DELETED, administratorId: adherentId })
      .orderBy(({ id }) => id.asc())
      .all();
    return tasks.map((task) => FestivalTaskBuilder.fromDatabase(task).preview);
  }
}
