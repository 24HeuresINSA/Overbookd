import { Injectable } from "@nestjs/common";
import { ALL_TEAM_MEMBERS } from "@overbookd/festival-event-constants";
import { GeoLocation } from "@overbookd/geo-location";
import { PlanningTask } from "@overbookd/http";
import { IProvidePeriod } from "@overbookd/time";
import { buildUserName } from "@overbookd/user";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { isAssignedToOnExistingTask } from "../../../assignment/common/repository/planning.query";
import { existsAndIsNotReadyToAssign } from "../../../assignment/common/repository/task.query";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { PERIOD, PERIOD_WITH_ID } from "../../../common/query/period.query";
import { selectUserWithTeamCodes } from "../../../common/query/user.query";
import { selectLocation } from "../../../festival-event/common/repository/location.query";
import { required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import { TaskRepository } from "../domain/planning";
import { JsonStoredTask } from "../domain/stored-task";

type DatabaseTask = {
  id: number;
  name: string;
  appointment: { name: string; geoLocation: unknown } | null;
  globalInstruction: string | null;
  inChargeInstruction: string | null;
  inChargeVolunteers: { volunteerId: number }[];
  contacts: {
    contact: {
      id: number;
      firstName: string;
      lastName: string;
      phoneNumber: string;
    };
  }[];
};

type DatabaseAssignmentWithTask = IProvidePeriod & {
  festivalTask: DatabaseTask;
};

type DatabaseAssignmentWithAssignees = IProvidePeriod & {
  festivalTaskId: number;
  assignees: {
    personalData: { id: number; firstName: string; lastName: string };
  }[];
};

@Injectable()
export class PrismaTaskRepository implements TaskRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getVolunteerTasksInChronologicalOrder(
    volunteerId: number,
    after?: Date,
  ): Promise<JsonStoredTask[]> {
    const volunteerAssignments = await this.prisma.orm.Assignment.select(
      ...PERIOD,
    )
      .where(isAssignedToOnExistingTask(volunteerId))
      .with(
        (assignments) =>
          after && assignments.where(({ start }) => start.gte(after)),
      )
      .include("festivalTask", (task) =>
        required(
          task
            .select("id", "name", "globalInstruction", "inChargeInstruction")
            .include("appointment", (appointment) =>
              appointment.select("name", "geoLocation"),
            )
            .include("inChargeVolunteers", (volunteers) =>
              volunteers.select("volunteerId").where({ volunteerId }),
            )
            .include("contacts", (contacts) =>
              contacts
                .select("contactId")
                .include("contact", (contact) =>
                  required(
                    contact.select(
                      "id",
                      "firstName",
                      "lastName",
                      "phoneNumber",
                    ),
                  ),
                ),
            ),
        ),
      )
      .orderBy(({ start }) => start.asc())
      .all();

    const taskIds = volunteerAssignments.map(
      ({ festivalTask }) => festivalTask.id,
    );

    const allAssignments = await this.prisma.orm.Assignment.select(
      ...PERIOD,
      "festivalTaskId",
    )
      .where(({ festivalTaskId }) => festivalTaskId.in(taskIds))
      .include("assignees", (assignees) =>
        assignees
          .select("userId")
          .where(({ userId }) => userId.neq(volunteerId))
          .include("personalData", (volunteer) =>
            required(volunteer.select("id", "firstName", "lastName")),
          ),
      )
      .orderBy(({ start }) => start.asc())
      .all();

    const assignmentsByTaskId = allAssignments.reduce(
      (byTaskId, assignment) => {
        const taskAssignments = byTaskId.get(assignment.festivalTaskId) ?? [];
        byTaskId.set(assignment.festivalTaskId, [
          ...taskAssignments,
          assignment,
        ]);
        return byTaskId;
      },
      new Map<number, DatabaseAssignmentWithAssignees[]>(),
    );

    return volunteerAssignments.map((assignment) =>
      toTask(assignment, assignmentsByTaskId),
    );
  }

  async getVolunteerTasksHeIsPartOf(
    volunteerId: number,
  ): Promise<PlanningTask[]> {
    const volunteer = await this.prisma.orm.User.with(selectUserWithTeamCodes)
      .where({ id: volunteerId, ...IS_NOT_DELETED })
      .first();
    const teams = volunteer!.teams.map(({ teamCode }) => teamCode);

    const mobilizations = await this.prisma.orm.FestivalTaskMobilization.select(
      ...PERIOD_WITH_ID,
    )
      .where((mobilization) =>
        and(
          or(
            mobilization.volunteers.some({ volunteerId }),
            mobilization.teams.some(({ count, teamCode }) =>
              and(count.eq(ALL_TEAM_MEMBERS), teamCode.in(teams)),
            ),
          ),
          mobilization.ft.some(existsAndIsNotReadyToAssign),
        ),
      )
      .include("ft", (task) =>
        required(
          task
            .select("id", "name", "status")
            .include("appointment", selectLocation),
        ),
      )
      .all();

    return mobilizations.map(({ ft, ...timeWindow }) => {
      return { ...ft, timeWindow };
    });
  }
}

function toTask(
  { start, end, festivalTask }: DatabaseAssignmentWithTask,
  assignmentsByTaskId: Map<number, DatabaseAssignmentWithAssignees[]>,
): JsonStoredTask {
  const contacts = festivalTask.contacts.map(({ contact }) => ({
    id: contact.id,
    phoneNumber: contact.phoneNumber,
    name: buildUserName(contact),
  }));
  const instructions =
    festivalTask.inChargeVolunteers.length === 0
      ? `<hr>${festivalTask.globalInstruction}`
      : `<hr>${festivalTask.globalInstruction}<hr><h3>Instructions responsables :</h3>${festivalTask.inChargeInstruction}`;

  const taskAssignments = assignmentsByTaskId.get(festivalTask.id) ?? [];
  const assignees = taskAssignments.flatMap(({ start, end, assignees }) => {
    return assignees.map(({ personalData }) => ({
      period: { start, end },
      id: personalData.id,
      name: buildUserName(personalData),
    }));
  });

  const { appointment } = festivalTask;

  const location = {
    name: appointment!.name,
    geoLocation: appointment!.geoLocation as GeoLocation | null,
  };

  return {
    period: { start, end },
    id: festivalTask.id,
    name: festivalTask.name,
    location,
    instructions,
    contacts,
    assignees,
  };
}
