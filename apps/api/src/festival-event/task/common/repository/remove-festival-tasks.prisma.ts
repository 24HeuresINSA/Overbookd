import {
  FestivalTask,
  FestivalTasksForRemoval,
} from "@overbookd/festival-event";
import { atLeastOne } from "../../../../common/query/existing";
import { PrismaService } from "../../../../prisma.service";
import { buildFestivalTaskCondition } from "./festival-task.query";

export class PrismaFestivalTasksForRemoval implements FestivalTasksForRemoval {
  constructor(private readonly prisma: PrismaService) {}

  async findStatus(
    id: FestivalTask["id"],
  ): Promise<FestivalTask["status"] | null> {
    const task = await this.prisma.orm.FestivalTask.select("status")
      .where(buildFestivalTaskCondition(id))
      .first();
    return task?.status ?? null;
  }

  async one(id: FestivalTask["id"]): Promise<void> {
    await atLeastOne(
      this.prisma.orm.FestivalTask.where(
        buildFestivalTaskCondition(id),
      ).updateAndCount({ isDeleted: true }),
    );
  }
}
