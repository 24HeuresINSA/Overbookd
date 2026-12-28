import { AssignmentEvent } from "@overbookd/assignment";
import { VolunteerForPlanningLeaflet } from "@overbookd/http";
import { IProvidePeriod, Period } from "@overbookd/time";
import { UserWithTeams } from "@overbookd/user";
import { and } from "@prisma/orm-postgres/orm-client";
import { toPlanningEventFromAssignment } from "../../../assignment/common/repository/planning.prisma";
import {
  isAssignedToOnExistingTask,
  selectPlanningEventFor,
} from "../../../assignment/common/repository/planning.query";
import { selectAvailabilities } from "../../../common/query/charisma.query";
import { PERIOD } from "../../../common/query/period.query";
import {
  selectTeamCode,
  selectUserWithTeamCodes,
  USER_IDENTIFIER,
} from "../../../common/query/user.query";
import { required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import { PlanningVolunteers } from "../planning.service";

export class PrismaPlanningVolunteers implements PlanningVolunteers {
  constructor(private readonly prisma: PrismaService) {}

  async allForLeaflets(): Promise<VolunteerForPlanningLeaflet[]> {
    const volunteers = await this.prisma.orm.User.select(...USER_IDENTIFIER)
      .where(({ assigned, preference }) =>
        and(assigned.some(), preference.some({ paperPlanning: true })),
      )
      .include("teams", selectTeamCode)
      .include("assigned", (assigned) =>
        assigned
          .select("assignmentId")
          .include("assignment", (assignment) =>
            required(assignment.select(...PERIOD)),
          ),
      )
      .all();

    return volunteers.map(({ assigned, teams: teamCodes, ...volunteer }) => {
      const assignment = assigned.reduce((sum, { assignment }) => {
        const duration = Period.init(assignment).duration.inMilliseconds;
        return sum + duration;
      }, 0);
      const teams = teamCodes.map(({ teamCode }) => teamCode);
      return { ...volunteer, assignment, teams };
    });
  }

  async findOne(id: number): Promise<UserWithTeams | null> {
    const volunteer = await this.prisma.orm.User.with(selectUserWithTeamCodes)
      .where({ id })
      .first();
    if (!volunteer) return null;
    return {
      ...volunteer,
      teams: volunteer.teams.map(({ teamCode }) => teamCode),
    };
  }

  async assignmentsFor(volunteerId: number): Promise<AssignmentEvent[]> {
    const assignments = await this.prisma.orm.Assignment.with(
      selectPlanningEventFor(volunteerId),
    )
      .where(isAssignedToOnExistingTask(volunteerId))
      .all();

    return assignments.map(toPlanningEventFromAssignment);
  }

  async availabilitiesFor(volunteerId: number): Promise<IProvidePeriod[]> {
    return this.prisma.orm.VolunteerAvailability.with(selectAvailabilities)
      .where({ userId: volunteerId })
      .all();
  }
}
