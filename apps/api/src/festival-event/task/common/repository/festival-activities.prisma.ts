import { FestivalTask } from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import { FestivalActivities } from "../festival-task-common.model";
import { FestivalActivityBuilder } from "./festival-activity.builder";
import { selectFestivalActivity } from "./festival-activity.query";

export class PrismaFestivalActivities implements FestivalActivities {
  constructor(private readonly prisma: PrismaService) {}

  async find(
    id: FestivalTask["festivalActivity"]["id"],
  ): Promise<FestivalTask["festivalActivity"] | null> {
    const activity = await this.prisma.orm.FestivalActivity.with(
      selectFestivalActivity,
    )
      .where({ id })
      .first();
    return FestivalActivityBuilder.fromDatabase(activity!);
  }
}
