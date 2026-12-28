import { ForbiddenException } from "@nestjs/common";
import { FestivalActivity } from "@overbookd/festival-event";
import { atLeastOne } from "../../../../common/query/existing";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { PrismaService } from "../../../../prisma.service";
import { RemoveFestivalActivities } from "../festival-activity-common.model";
import { buildFestivalActivityCondition } from "./festival-activity.query";

export class PrismaRemoveFestivalActivities implements RemoveFestivalActivities {
  constructor(private readonly prisma: PrismaService) {}

  async remove(id: FestivalActivity["id"]): Promise<void> {
    const linkedTasks = await this.prisma.orm.FestivalTask.select("id")
      .where({ festivalActivityId: id, ...IS_NOT_DELETED })
      .all();
    if (linkedTasks.length > 0) {
      const tasksTitles = linkedTasks.map(({ id }) => id).join(", ");
      const startErrorMessage = "Impossible de supprimer la FA, elle est liée";
      const endErrorMessage = `${linkedTasks.length === 1 ? "à la FT" : "aux FTs"} ${tasksTitles}`;
      throw new ForbiddenException(`${startErrorMessage} ${endErrorMessage}`);
    }

    await atLeastOne(
      this.prisma.orm.FestivalActivity.where(
        buildFestivalActivityCondition(id),
      ).updateAndCount({ isDeleted: true }),
    );
  }
}
