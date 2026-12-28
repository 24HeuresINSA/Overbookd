import { CharismaEventParticipation } from "@overbookd/charisma";
import { DateString } from "@overbookd/time";
import { existing } from "../../common/query/existing";
import { PrismaService } from "../../prisma.service";
import { ViewParticipations } from "../charisma-event.service";
import { selectParticipation } from "./participation.query";

export class PrismaViewCharismaEventParticipations implements ViewParticipations {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CharismaEventParticipation[]> {
    const participations =
      await this.prisma.orm.CharismaEventParticipation.with(selectParticipation)
        .orderBy(({ eventDate }) => eventDate.desc())
        .all();
    return participations.map((participation) => ({
      ...participation,
      eventDate: participation.eventDate as DateString,
    }));
  }

  async remove(
    slug: string,
    eventDate: DateString,
    participantId: number,
  ): Promise<void> {
    await existing(
      this.prisma.orm.CharismaEventParticipation.where({
        participantId,
        slug,
        eventDate,
      }).deleteFirst(),
    );
  }
}
