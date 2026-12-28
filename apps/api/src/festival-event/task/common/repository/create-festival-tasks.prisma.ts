import {
  DraftWithoutConflicts,
  FestivalTasksForCreate,
} from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import { DraftBuilder } from "./festival-task.builder";
import { FestivalTaskWriter } from "./festival-task.writer";

export class PrismaCreateFestivalTasks implements FestivalTasksForCreate {
  private readonly writer: FestivalTaskWriter;

  constructor(prisma: PrismaService) {
    this.writer = new FestivalTaskWriter(prisma);
  }

  async add(task: DraftWithoutConflicts): Promise<DraftWithoutConflicts> {
    const saved = await this.writer.create(task);
    return DraftBuilder.fromDatabase(saved).festivalTask;
  }
}
