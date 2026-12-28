import { Injectable } from "@nestjs/common";
import {
  TimelineAssignment,
  TimelineEvent,
  TimelineMobilization,
  TimelineTask,
} from "@overbookd/http";
import { IProvidePeriod } from "@overbookd/time";
import { isOverlapping, PERIOD } from "../common/query/period.query";
import { selectTeamCode } from "../common/query/user.query";
import { FieldsOf, required } from "../orm";
import { PrismaService } from "../prisma.service";

type DatabaseAssignment = IProvidePeriod & {
  assignees: {
    personalData: {
      firstName: string;
      lastName: string;
      phoneNumber: string;
      teams: { teamCode: string }[];
    };
    teamCode: string | null;
  }[];
};

type DatabaseMobilization = IProvidePeriod & {
  teams: { teamCode: string }[];
  assignments: DatabaseAssignment[];
};

type DatabaseTask = {
  id: number;
  name: string;
  mobilizations: DatabaseMobilization[];
  topPriority: boolean | null;
  appointment: { name: string } | null;
};

type DatabaseTimeline = {
  id: number;
  name: string;
  teamCode: string | null;
  festivalTasks: DatabaseTask[];
};

@Injectable()
export class TimelineService {
  constructor(private prisma: PrismaService) {}

  async getTimelines(period: IProvidePeriod): Promise<TimelineEvent[]> {
    const hasAssignmentsDuringPeriod = this.buildTasksCondition(period);

    const timelines = await this.prisma.orm.FestivalActivity.select(
      "id",
      "name",
      "teamCode",
    )
      .where(({ festivalTasks }) =>
        festivalTasks.some(hasAssignmentsDuringPeriod),
      )
      .include("festivalTasks", (tasks) =>
        tasks
          .select("id", "name", "topPriority")
          .where(hasAssignmentsDuringPeriod)
          .include("appointment", (appointment) => appointment.select("name"))
          .include("mobilizations", (mobilizations) =>
            mobilizations
              .select(...PERIOD)
              .where(isOverlapping(period))
              .include("teams", (teams) => teams.select("teamCode"))
              .include("assignments", (assignments) =>
                assignments
                  .select(...PERIOD)
                  .where(isOverlapping(period))
                  .include("assignees", (assignees) =>
                    assignees
                      .select("teamCode")
                      .include("personalData", (user) =>
                        required(
                          user
                            .select("firstName", "lastName", "phoneNumber")
                            .include("teams", selectTeamCode),
                        ),
                      ),
                  ),
              ),
          ),
      )
      .all();
    return formatTimelines(timelines);
  }

  private buildTasksCondition(period: IProvidePeriod) {
    return ({ mobilizations }: FieldsOf<"FestivalTask">) =>
      mobilizations.some(({ assignments }) =>
        assignments.some(isOverlapping(period)),
      );
  }
}

function formatTimelines(timelines: DatabaseTimeline[]): TimelineEvent[] {
  return timelines.map(formatTimeline);
}

function formatTimeline(timeline: DatabaseTimeline): TimelineEvent {
  return {
    activity: {
      id: timeline.id,
      name: timeline.name,
      team: timeline.teamCode!,
    },
    tasks: timeline.festivalTasks.map(formatTask),
  };
}

function formatTask(task: DatabaseTask): TimelineTask {
  return {
    id: task.id,
    name: task.name,
    appointment: task.appointment!.name,
    mobilizations: task.mobilizations.map(formatMobilization),
    topPriority: task.topPriority!,
  };
}

function formatMobilization(
  mobilization: DatabaseMobilization,
): TimelineMobilization {
  return {
    start: mobilization.start,
    end: mobilization.end,
    teams: mobilization.teams.map(({ teamCode }) => teamCode),
    assignments: mobilization.assignments.map(formatAssignment),
  };
}

function formatAssignment(assignment: DatabaseAssignment): TimelineAssignment {
  return {
    start: assignment.start,
    end: assignment.end,
    assignees: assignment.assignees.map((assignee) => ({
      firstName: assignee.personalData.firstName,
      lastName: assignee.personalData.lastName,
      phoneNumber: assignee.personalData.phoneNumber,
      teams: assignee.personalData.teams.map(({ teamCode }) => teamCode),
      as: assignee.teamCode ?? undefined,
    })),
  };
}
