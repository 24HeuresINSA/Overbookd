import { VolunteerWithAssignments, Volunteers } from "@overbookd/assignment";
import { Charisma } from "@overbookd/charisma";
import { NO_PREF } from "@overbookd/preference";
import { Period } from "@overbookd/time";
import {
  CHARISMA_PERIOD,
  MinimalCharismaPeriod,
} from "../../../common/query/charisma.query";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { isMemberOfVolunteerTeam } from "../../../common/query/user.query";
import { PrismaService } from "../../../prisma.service";
import { getFriendCount } from "../../common/repository/friend.query";
import {
  DatabaseAssigneeWithAssignments,
  selectVolunteerWithAssignments,
} from "./volunteer.query";

export class PrismaVolunteers implements Volunteers {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<VolunteerWithAssignments[]> {
    const [volunteers, charismaPeriods] = await Promise.all([
      this.prisma.orm.User.with(selectVolunteerWithAssignments)
        .where(IS_NOT_DELETED)
        .where(({ availabilities }) => availabilities.some())
        .where(isMemberOfVolunteerTeam)
        .all(),
      this.prisma.orm.CharismaPeriod.select(...CHARISMA_PERIOD).all(),
    ]);
    return volunteers
      .map((volunteer) =>
        toVolunteerWithAssignments(volunteer, charismaPeriods),
      )
      .sort((a, b) => b.charisma - a.charisma);
  }
}

function toVolunteerWithAssignments(
  volunteer: DatabaseAssigneeWithAssignments,
  charismaPeriods: MinimalCharismaPeriod[],
): VolunteerWithAssignments {
  const assignments = volunteer.assigned.map(({ assignment }) =>
    Period.init(assignment),
  );
  const charisma = Charisma.init()
    .addEvents(volunteer.charismaEventParticipations)
    .addAvailabilities(volunteer.availabilities, charismaPeriods)
    .calculate();

  return {
    id: volunteer.id,
    firstName: volunteer.firstName,
    lastName: volunteer.lastName,
    nickname: volunteer.nickname,
    comment: volunteer.comment,
    note: volunteer.note,
    charisma,
    birthDate: volunteer.birthDate,
    teams: volunteer.teams.map(({ teamCode }) => teamCode),
    assignmentPreference: volunteer.preference?.assignment || NO_PREF,
    friendCount: getFriendCount(volunteer),
    assignments,
  };
}
