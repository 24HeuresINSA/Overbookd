import {
  countAssigneesInTeam,
  isAssignableOn,
  retrieveImplicitTeams,
} from "@overbookd/assignment";
import { Category, Status } from "@overbookd/festival-event-constants";
import { AssignmentSummaryWithTask } from "@overbookd/http";
import { IProvidePeriod, Period } from "@overbookd/time";
import { selectAvailabilities } from "../../../common/query/charisma.query";
import { existing } from "../../../common/query/existing";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PERIOD } from "../../../common/query/period.query";
import { selectTeamCode } from "../../../common/query/user.query";
import { required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import {
  isFriendWith,
  selectAssignedPeriod,
} from "../../common/repository/assignment.query";
import { AvailableAssignments } from "../volunteer-to-task.service";

type DatabaseAssignmentSummaryWithTask = IProvidePeriod & {
  id: string;
  mobilizationId: string;
  festivalTask: {
    id: number;
    name: string;
    category: Category | null;
    status: Status;
    topPriority: boolean | null;
    teamCode: string | null;
  };
  mobilization: { teams: { teamCode: string; count: number }[] };
  assignees: {
    all: { userId: number; teamCode: string | null }[];
    friendsCount: number;
  };
};

export class PrismaAvailableAssignments implements AvailableAssignments {
  constructor(private readonly prisma: PrismaService) {}

  async findAssignableFor(
    volunteerId: number,
  ): Promise<AssignmentSummaryWithTask[]> {
    const volunteer = await existing(
      this.prisma.orm.User.select("id")
        .where({ id: volunteerId, ...IS_NOT_DELETED })
        .include("teams", selectTeamCode)
        .include("availabilities", selectAvailabilities)
        .include("assigned", selectAssignedPeriod)
        .include("breaks", (breaks) => breaks.select(...PERIOD))
        .first(),
    );

    const extendedTeams = retrieveImplicitTeams(
      volunteer.teams.map(({ teamCode }) => teamCode),
    );

    const assignments = await this.prisma.orm.Assignment.select(
      "id",
      "mobilizationId",
      ...PERIOD,
    )
      .where(({ mobilization }) =>
        mobilization.some(({ teams }) =>
          teams.some(({ teamCode }) => teamCode.in(extendedTeams)),
        ),
      )
      .where(({ assignees }) => assignees.none({ userId: volunteerId }))
      .include("festivalTask", (task) =>
        required(
          task.select(
            "id",
            "name",
            "category",
            "status",
            "topPriority",
            "teamCode",
          ),
        ),
      )
      .include("mobilization", (mobilization) =>
        required(
          mobilization
            .select("id")
            .include("teams", (teams) => teams.select("teamCode", "count")),
        ),
      )
      .include("assignees", (assignees) =>
        assignees.combine({
          all: assignees.select("userId", "teamCode"),
          friendsCount: assignees.where(isFriendWith(volunteerId)).count(),
        }),
      )
      .orderBy([
        ({ start }) => start.asc(),
        ({ end }) => end.asc(),
        ({ festivalTaskId }) => festivalTaskId.asc(),
      ])
      .all();

    return assignments
      .filter((assignment) =>
        isAssignableOn(Period.init(assignment), {
          teams: extendedTeams,
          availabilities: volunteer.availabilities,
          assignments: volunteer.assigned.map(({ assignment }) => assignment),
          breakPeriods: volunteer.breaks,
        }),
      )
      .map(toAssignmentSummaryWithTask)
      .filter(({ teams }) => teams.length > 0);
  }
}

function toAssignmentSummaryWithTask(
  assignment: DatabaseAssignmentSummaryWithTask,
): AssignmentSummaryWithTask {
  const teams = assignment.mobilization.teams
    .map((team) => ({
      team: team.teamCode,
      demand: team.count,
      assigned: countAssigneesInTeam(
        team.teamCode,
        assignment.assignees.all.map(({ userId, teamCode }) => ({
          id: userId,
          as: teamCode,
        })),
      ),
    }))
    .filter(({ assigned, demand }) => assigned < demand);

  const hasFriendsAssigned = assignment.assignees.friendsCount > 0;

  return {
    assignmentId: assignment.id,
    mobilizationId: assignment.mobilizationId,
    start: assignment.start,
    end: assignment.end,
    taskId: assignment.festivalTask.id,
    task: {
      ...assignment.festivalTask,
      topPriority: assignment.festivalTask.topPriority!,
      inChargeTeam: assignment.festivalTask.teamCode!,
      hasFriendsAssigned,
    },
    teams,
  };
}
