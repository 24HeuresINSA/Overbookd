import {
  FestivalActivity,
  PrepareFestivalActivityRepository,
  PreviewFestivalActivity,
} from "@overbookd/festival-event";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { PrismaService } from "../../../../prisma.service";
import { FestivalActivityBuilder } from "./festival-activity.builder";
import {
  findFestivalActivity,
  selectFestivalActivity,
} from "./festival-activity.query";
import { FestivalActivityWriter } from "./festival-activity.writer";

export class PrismaPrepareFestivalActivities implements PrepareFestivalActivityRepository {
  private readonly writer: FestivalActivityWriter;

  constructor(private readonly prisma: PrismaService) {
    this.writer = new FestivalActivityWriter(prisma);
  }

  async findAll(): Promise<PreviewFestivalActivity[]> {
    const activities = await this.prisma.orm.FestivalActivity.with(
      selectFestivalActivity,
    )
      .where(IS_NOT_DELETED)
      .orderBy(({ id }) => id.asc())
      .all();
    return activities.map(
      (activity) => FestivalActivityBuilder.fromDatabase(activity).preview,
    );
  }

  async findById(id: FestivalActivity["id"]): Promise<FestivalActivity | null> {
    const activity = await findFestivalActivity(this.prisma.orm, id);
    if (!activity) return null;
    return FestivalActivityBuilder.fromDatabase(activity).festivalActivity;
  }

  async save(activity: FestivalActivity): Promise<FestivalActivity> {
    const updated = await this.writer.update(activity);
    return FestivalActivityBuilder.fromDatabase(updated).festivalActivity;
  }
}
