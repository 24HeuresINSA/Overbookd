import { Injectable } from "@nestjs/common";
import { ALL_TEAM_MEMBERS } from "@overbookd/festival-event-constants";
import {
  OrgaNeedDetails,
  OrgaNeedRequest,
  OrgaNeedTask,
} from "@overbookd/http";
import {
  Duration,
  IProvidePeriod,
  Period,
  QUARTER_IN_MS,
} from "@overbookd/time";
import { all, and, or } from "@prisma/orm-postgres/orm-client";
import { existsAndIsNotReadyToAssign } from "../assignment/common/repository/task.query";
import { IS_NOT_DELETED } from "../common/query/not-deleted.query";
import { PERIOD, PeriodFields } from "../common/query/period.query";
import { FieldsOf, required } from "../orm";
import { PrismaService } from "../prisma.service";

type RequestedVolunteersOverPeriod = IProvidePeriod & {
  requestedVolunteers: number;
};

type AssignmentsOverPeriod = IProvidePeriod;

type VolunteerAvailability = IProvidePeriod & { userId: number };

type DatabaseOrgaStats = {
  interval: Period;
  assignments: AssignmentsOverPeriod[];
  availabilities: VolunteerAvailability[];
  requestedVolunteers: RequestedVolunteersOverPeriod[];
  tasks: OrgaNeedTaskWithPeriod[];
};

type OrgaNeedTaskWithPeriod = OrgaNeedTask & IProvidePeriod;

type DatabaseVolunteerAvailability = IProvidePeriod & {
  user: {
    id: number;
    festivalTaskMobilizations: { mobilization: IProvidePeriod }[];
    assigned: { assignment: IProvidePeriod }[];
  };
};

@Injectable()
export class OrgaNeedsService {
  constructor(private prisma: PrismaService) {}

  async computeOrgaStats(
    periodAndTeams: OrgaNeedRequest,
  ): Promise<OrgaNeedDetails[]> {
    const intervals = Period.init(periodAndTeams).splitWithInterval(
      Duration.ms(QUARTER_IN_MS),
    );

    const [assignments, availabilities, requestedVolunteers, tasks] =
      await Promise.all([
        this.getAssignments(periodAndTeams),
        this.getAvailabilities(periodAndTeams),
        this.getRequestedVolunteers(periodAndTeams),
        this.getTasksAt(periodAndTeams),
      ]);

    return intervals.map((interval) =>
      this.formatIntervalStats({
        interval,
        assignments,
        availabilities,
        requestedVolunteers,
        tasks,
      }),
    );
  }

  private formatIntervalStats({
    interval,
    assignments,
    availabilities,
    requestedVolunteers,
    tasks,
  }: DatabaseOrgaStats): OrgaNeedDetails {
    const availableVolunteers = this.countAvailableVolunteersOnInterval(
      availabilities,
      interval,
    );

    const requestedVolunteersForInterval =
      this.countRequestedVolunteersOnInterval(requestedVolunteers, interval);

    const assignedVolunteers = this.countAssignedVolunteersOnInterval(
      assignments,
      interval,
    );

    const tasksForInterval = this.listTasksOnInterval(tasks, interval);

    return {
      ...interval,
      assignedVolunteers,
      availableVolunteers,
      requestedVolunteers: requestedVolunteersForInterval,
      tasks: tasksForInterval,
    };
  }

  private countAssignedVolunteersOnInterval(
    assignments: AssignmentsOverPeriod[],
    interval: Period,
  ) {
    return assignments.filter((assignment) =>
      Period.init(assignment).isOverlapping(interval),
    ).length;
  }

  private countRequestedVolunteersOnInterval(
    requestedVolunteers: RequestedVolunteersOverPeriod[],
    interval: Period,
  ) {
    return requestedVolunteers
      .filter((request) => Period.init(request).isOverlapping(interval))
      .reduce((acc, { requestedVolunteers }) => acc + requestedVolunteers, 0);
  }

  private countAvailableVolunteersOnInterval(
    availabilities: VolunteerAvailability[],
    interval: Period,
  ) {
    return availabilities.filter((availability) =>
      Period.init(availability).isOverlapping(interval),
    ).length;
  }

  private listTasksOnInterval(
    tasks: OrgaNeedTaskWithPeriod[],
    interval: Period,
  ): OrgaNeedTask[] {
    return tasks
      .filter((task) => Period.init(task).isOverlapping(interval))
      .reduce((acc, { id, name, count }) => {
        const existingTask = acc.find((task) => task.id === id);

        if (existingTask) {
          existingTask.count += count;
          return acc;
        }
        return [...acc, { id, name, count }];
      }, [] as OrgaNeedTask[]);
  }

  private async getRequestedVolunteers(
    orgaNeedRequest: OrgaNeedRequest,
  ): Promise<RequestedVolunteersOverPeriod[]> {
    const { teams, ...period } = orgaNeedRequest;

    const mobilizations = await this.prisma.orm.FestivalTaskMobilization.select(
      ...PERIOD,
    )
      .where(isDuring(period))
      .where(({ ft }) => ft.some(IS_NOT_DELETED))
      .where((mobilization) =>
        or(
          mobilization.teams.some(isSearchedAmong(teams)),
          mobilization.volunteers.some(isActiveMemberOf(teams)),
        ),
      )
      .include("teams", (requestedTeams) =>
        requestedTeams
          .select("count")
          .where(isSearchedAmong(teams))
          .where(isRequestingSomeMembers),
      )
      .include("volunteers", (volunteers) =>
        volunteers.select("volunteerId").where(isActiveMemberOf(teams)),
      )
      .all();

    return mobilizations.map(({ start, end, teams, volunteers }) => {
      const teamMembers = teams.reduce((acc, { count }) => acc + count, 0);
      const requestedVolunteers = teamMembers + volunteers.length;

      return { start, end, requestedVolunteers };
    });
  }

  private async getAvailabilities(
    periodWithTeams: OrgaNeedRequest,
  ): Promise<VolunteerAvailability[]> {
    const { teams, ...period } = periodWithTeams;
    const availabilities = await this.prisma.orm.VolunteerAvailability.select(
      ...PERIOD,
    )
      .where(isDuring(period))
      .where(({ user }) =>
        user.some((volunteer) =>
          and(volunteer.isDeleted.eq(false), isMemberOf(teams)(volunteer)),
        ),
      )
      .include("user", (user) =>
        required(
          user
            .select("id")
            .include("assigned", (assigned) =>
              assigned
                .select("assignmentId")
                .where(({ assignment }) => assignment.some(isDuring(period)))
                .include("assignment", (assignment) =>
                  required(assignment.select(...PERIOD)),
                ),
            )
            .include("festivalTaskMobilizations", (mobilizations) =>
              mobilizations
                .select("mobilizationId")
                .where(({ mobilization }) =>
                  mobilization.some(isDuring(period)),
                )
                .include("mobilization", (mobilization) =>
                  required(mobilization.select(...PERIOD)),
                ),
            ),
        ),
      )
      .all();

    return this.formattedAvailabilities(availabilities);
  }

  private formattedAvailabilities(
    availabilities: DatabaseVolunteerAvailability[],
  ): VolunteerAvailability[] {
    return availabilities.flatMap(({ user, ...availabilityPeriod }) => {
      const remainingAvailabilities = this.removeTaskFromAvailability(
        availabilityPeriod,
        user.festivalTaskMobilizations,
        user.assigned,
      );

      return remainingAvailabilities.map((availability) => ({
        userId: user.id,
        start: availability.start,
        end: availability.end,
      }));
    });
  }

  private removeTaskFromAvailability(
    availabilityPeriod: IProvidePeriod,
    mobilizations: { mobilization: IProvidePeriod }[],
    assignments: { assignment: IProvidePeriod }[],
  ) {
    const availability = Period.init(availabilityPeriod);

    const notAvailableDuring = this.retrieveNotAvailablePeriods(
      assignments,
      mobilizations,
    );

    return notAvailableDuring.reduce(
      (remainingAvailabilities, notAvailablePeriod) => {
        return remainingAvailabilities.flatMap((availability) => {
          return availability.remove(notAvailablePeriod);
        });
      },
      [availability],
    );
  }

  private retrieveNotAvailablePeriods(
    assignments: { assignment: IProvidePeriod }[],
    mobilizations: { mobilization: IProvidePeriod }[],
  ) {
    const assignmentPeriods = assignments.map(({ assignment }) =>
      Period.init(assignment),
    );
    const mobilizationPeriods = mobilizations.map(({ mobilization }) =>
      Period.init(mobilization),
    );

    return [...assignmentPeriods, ...mobilizationPeriods];
  }

  private async getAssignments({
    teams,
    ...period
  }: OrgaNeedRequest): Promise<AssignmentsOverPeriod[]> {
    const assignees = await this.prisma.orm.User.select("id")
      .where(IS_NOT_DELETED)
      .where(isMemberOf(teams))
      .where(({ assigned, festivalTaskMobilizations }) =>
        or(
          assigned.some(({ assignment }) => assignment.some(isDuring(period))),
          festivalTaskMobilizations.some(({ mobilization }) =>
            mobilization.some(isDuring(period)),
          ),
        ),
      )
      .include("assigned", (assigned) =>
        assigned
          .select("assignmentId")
          .where(({ assignment }) => assignment.some(isDuring(period)))
          .include("assignment", (assignment) =>
            required(assignment.select(...PERIOD)),
          ),
      )
      .include("festivalTaskMobilizations", (mobilizations) =>
        mobilizations
          .select("mobilizationId")
          .where(({ mobilization }) =>
            mobilization.some((fields) =>
              and(
                fields.ft.some(existsAndIsNotReadyToAssign),
                isDuring(period)(fields),
              ),
            ),
          )
          .include("mobilization", (mobilization) =>
            required(mobilization.select(...PERIOD)),
          ),
      )
      .all();

    return assignees.flatMap(({ assigned, festivalTaskMobilizations }) => [
      ...assigned.map(({ assignment }) => assignment),
      ...festivalTaskMobilizations.map(({ mobilization }) => mobilization),
    ]);
  }

  private async getTasksAt({
    teams,
    ...period
  }: OrgaNeedRequest): Promise<OrgaNeedTaskWithPeriod[]> {
    const isRequestingTeams = (
      mobilization: FieldsOf<"FestivalTaskMobilization">,
    ) =>
      and(
        isDuring(period)(mobilization),
        mobilization.teams.some(isSearchedAmong(teams)),
      );

    const tasks = await this.prisma.orm.FestivalTask.select("id", "name")
      .where(IS_NOT_DELETED)
      .where(({ mobilizations }) => mobilizations.some(isRequestingTeams))
      .include("mobilizations", (mobilizations) =>
        mobilizations
          .select(...PERIOD)
          .where(isRequestingTeams)
          .include("teams", (requestedTeams) =>
            requestedTeams
              .select("count")
              .where(isSearchedAmong(teams))
              .where(isRequestingSomeMembers),
          ),
      )
      .all();

    return tasks.flatMap((task) => {
      return task.mobilizations.map((mobilization) => {
        const count = mobilization.teams.reduce(
          (acc, { count }) => acc + count,
          0,
        );
        return {
          id: task.id,
          name: task.name,
          start: mobilization.start,
          end: mobilization.end,
          count,
        };
      });
    });
  }
}

function isDuring(period: IProvidePeriod) {
  return ({ start, end }: PeriodFields) =>
    and(start.lte(period.end), end.gte(period.start));
}

function isSearchedAmong(teams: string[]) {
  return ({ teamCode }: FieldsOf<"FestivalTaskMobilizationTeam">) =>
    teams.length === 0 ? all() : teamCode.in(teams);
}

function isRequestingSomeMembers({
  count,
}: FieldsOf<"FestivalTaskMobilizationTeam">) {
  return count.neq(ALL_TEAM_MEMBERS);
}

function isMemberOf(teams: string[]) {
  return (user: FieldsOf<"User">) =>
    teams.length === 0
      ? all()
      : user.teams.some(({ teamCode }) => teamCode.in(teams));
}

function isActiveMemberOf(teams: string[]) {
  return ({ volunteer }: FieldsOf<"FestivalTaskMobilizationVolunteer">) =>
    volunteer.some((user) =>
      and(user.isDeleted.eq(false), isMemberOf(teams)(user)),
    );
}
