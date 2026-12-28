import {
  CharismaEventParticipation,
  CharismaEventParticipations,
  CreateCharismaEventParticipation,
  EditCharismaEventParticipation,
  ParticipantTakingPartInCharismaEvent,
} from "@overbookd/charisma";
import { DateString } from "@overbookd/time";
import { User } from "@overbookd/user";
import { existing } from "../../common/query/existing";
import { PrismaService } from "../../prisma.service";
import { selectParticipation } from "./participation.query";

export class PrismaManageCharismaEventParticipations implements CharismaEventParticipations {
  constructor(private readonly prisma: PrismaService) {}

  async areAlreadyParticipating(
    slug: string,
    eventDate: DateString,
    participants: ParticipantTakingPartInCharismaEvent[],
  ): Promise<User[]> {
    const participations =
      await this.prisma.orm.CharismaEventParticipation.with(selectParticipation)
        .where({ slug, eventDate })
        .where(({ participantId }) =>
          participantId.in(participants.map(({ id }) => id)),
        )
        .all();
    return participations.map(({ participant }) => participant);
  }

  async add(
    ...participations: CreateCharismaEventParticipation[]
  ): Promise<CharismaEventParticipation[]> {
    const newParticipations = await Promise.all(
      participations.map((participation) =>
        this.prisma.orm.CharismaEventParticipation.with(
          selectParticipation,
        ).create(participation),
      ),
    );
    return newParticipations.map((participation) => ({
      ...participation,
      eventDate: participation.eventDate as DateString,
    }));
  }

  async exists(
    slug: string,
    eventDate: DateString,
    participantId: number,
  ): Promise<boolean> {
    const participation =
      await this.prisma.orm.CharismaEventParticipation.where({
        slug,
        eventDate,
        participantId,
      }).first();
    return participation !== null;
  }

  async edit(
    participation: EditCharismaEventParticipation,
  ): Promise<CharismaEventParticipation> {
    const { slug, eventDate, participantId } = participation;
    const updatedParticipation = await existing(
      this.prisma.orm.CharismaEventParticipation.with(selectParticipation)
        .where({ slug, eventDate, participantId })
        .updateFirst(participation),
    );
    return {
      ...updatedParticipation,
      eventDate: updatedParticipation.eventDate as DateString,
    };
  }
}
