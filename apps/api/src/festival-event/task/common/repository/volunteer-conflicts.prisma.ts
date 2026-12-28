import {
  Conflicts,
  FestivalTask,
  FestivalTaskLink,
  Volunteer,
  VolunteerConflicts,
} from "@overbookd/festival-event";
import {
  ALL_TEAM_MEMBERS,
  READY_TO_ASSIGN,
} from "@overbookd/festival-event-constants";
import { IProvidePeriod } from "@overbookd/time";
import { and, not, or } from "@prisma/orm-postgres/orm-client";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import {
  isIncluding,
  isOverlapping,
} from "../../../../common/query/period.query";
import { selectUserWithTeamCodes } from "../../../../common/query/user.query";
import { required } from "../../../../orm";
import { PrismaService } from "../../../../prisma.service";

export class PrismaVolunteerConflicts implements VolunteerConflicts {
  constructor(private readonly prisma: PrismaService) {}

  async on(
    taskId: FestivalTask["id"],
    period: IProvidePeriod,
    volunteerId: Volunteer["id"],
  ): Promise<Conflicts> {
    const tasks = await this.onTask(taskId, period, volunteerId);
    const availability = await this.onAvailability(period, volunteerId);
    const assignments = await this.onAssignments(taskId, period, volunteerId);
    return { tasks, availability, assignments };
  }

  private async onTask(
    taskId: FestivalTask["id"],
    period: IProvidePeriod,
    volunteerId: Volunteer["id"],
  ): Promise<FestivalTaskLink[]> {
    const volunteer = await this.prisma.orm.User.with(selectUserWithTeamCodes)
      .where({ id: volunteerId, ...IS_NOT_DELETED })
      .first();
    const teams = volunteer!.teams.map(({ teamCode }) => teamCode);

    const conflicts = await this.prisma.orm.FestivalTaskMobilization.select(
      "id",
    )
      .where(isOverlapping(period))
      .where(({ ft }) => ft.some(IS_NOT_DELETED))
      .where(({ volunteers, teams: requestedTeams }) =>
        or(
          volunteers.some({ volunteerId }),
          requestedTeams.some(({ count, teamCode }) =>
            and(count.eq(ALL_TEAM_MEMBERS), teamCode.in(teams)),
          ),
        ),
      )
      .where(({ ftId, start, end }) =>
        not(and(ftId.eq(taskId), start.eq(period.start), end.eq(period.end))),
      )
      .where(({ ft }) => not(ft.some({ status: READY_TO_ASSIGN })))
      .include("ft", (task) => required(task.select("id", "name")))
      .all();
    return conflicts.map(({ ft }) => ft);
  }

  private async onAvailability(
    period: IProvidePeriod,
    userId: Volunteer["id"],
  ): Promise<boolean> {
    const { availabilities } =
      await this.prisma.orm.VolunteerAvailability.where({ userId })
        .where(isIncluding(period))
        .aggregate((availability) => ({
          availabilities: availability.count(),
        }));
    return availabilities === 0;
  }

  private async onAssignments(
    taskId: FestivalTask["id"],
    period: IProvidePeriod,
    userId: Volunteer["id"],
  ): Promise<FestivalTaskLink[]> {
    const conflicts = await this.prisma.orm.Assignment.select("id")
      .where(isOverlapping(period))
      .where(({ festivalTask, festivalTaskId, assignees }) =>
        and(
          festivalTask.some(IS_NOT_DELETED),
          festivalTaskId.neq(taskId),
          assignees.some({ userId }),
        ),
      )
      .include("festivalTask", (task) => required(task.select("id", "name")))
      .all();
    return conflicts.map(({ festivalTask }) => festivalTask);
  }
}
