import { Charisma } from "@overbookd/charisma";
import { CharismaEventPotentialParticipant } from "@overbookd/http";
import {
  CHARISMA_PERIOD,
  selectAvailabilities,
  selectCharisma,
} from "../../common/query/charisma.query";
import { IS_NOT_DELETED } from "../../common/query/not-deleted.query";
import {
  isMemberOfVolunteerTeam,
  USER_IDENTIFIER,
} from "../../common/query/user.query";
import { PrismaService } from "../../prisma.service";
import { PotentialParticipants } from "../charisma-event.service";

export class PrismaCharismaEventPotentialParticipants implements PotentialParticipants {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CharismaEventPotentialParticipant[]> {
    const [participants, charismaPeriods] = await Promise.all([
      this.prisma.orm.User.select(...USER_IDENTIFIER)
        .where(IS_NOT_DELETED)
        .where(isMemberOfVolunteerTeam)
        .include("charismaEventParticipations", selectCharisma)
        .include("availabilities", selectAvailabilities)
        .all(),
      this.prisma.orm.CharismaPeriod.select(...CHARISMA_PERIOD).all(),
    ]);
    return participants.map(
      ({ charismaEventParticipations, availabilities, ...participant }) => {
        const charisma = Charisma.init()
          .addEvents(charismaEventParticipations)
          .addAvailabilities(availabilities, charismaPeriods)
          .calculate();
        return { ...participant, charisma };
      },
    );
  }
}
