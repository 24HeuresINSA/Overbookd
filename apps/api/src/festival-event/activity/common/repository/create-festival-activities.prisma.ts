import {
  CreateFestivalActivityRepository,
  FestivalActivityDraft,
} from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import { DraftBuilder } from "./festival-activity.builder";
import { FestivalActivityWriter } from "./festival-activity.writer";

export class PrismaCreateFestivalActivities implements CreateFestivalActivityRepository {
  private readonly writer: FestivalActivityWriter;

  constructor(prisma: PrismaService) {
    this.writer = new FestivalActivityWriter(prisma);
  }

  async create(
    activity: FestivalActivityDraft,
  ): Promise<FestivalActivityDraft> {
    const saved = await this.writer.create(activity);
    return DraftBuilder.fromDatabase(saved).festivalActivity;
  }
}
