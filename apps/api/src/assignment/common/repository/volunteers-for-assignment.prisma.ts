import {
  VolunteerForAssignment,
  VolunteerNotFoundError,
  VolunteersForAssignmentRepository,
} from "@overbookd/assignment";
import { selectAvailabilities } from "../../../common/query/charisma.query";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PERIOD } from "../../../common/query/period.query";
import { selectTeamCode } from "../../../common/query/user.query";
import { PrismaService } from "../../../prisma.service";
import { selectAssignedPeriod } from "./assignment.query";

export class PrismaVolunteersForAssignment implements VolunteersForAssignmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(volunteerId: number): Promise<VolunteerForAssignment> {
    const volunteer = await this.prisma.orm.User.select("id")
      .where({ id: volunteerId, ...IS_NOT_DELETED })
      .include("teams", selectTeamCode)
      .include("availabilities", selectAvailabilities)
      .include("assigned", selectAssignedPeriod)
      .include("breaks", (breaks) => breaks.select(...PERIOD))
      .first();
    if (!volunteer) throw new VolunteerNotFoundError(volunteerId);

    return {
      id: volunteer.id,
      teams: volunteer.teams.map(({ teamCode }) => teamCode),
      availabilities: volunteer.availabilities,
      assignments: volunteer.assigned.map(({ assignment }) => assignment),
      breakPeriods: volunteer.breaks,
    };
  }
}
