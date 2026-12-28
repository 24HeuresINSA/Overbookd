import { Injectable } from "@nestjs/common";
import { HelpingVolunteer } from "@overbookd/http";
import { IProvidePeriod } from "@overbookd/time";
import { User } from "@overbookd/user";
import { and } from "@prisma/orm-postgres/orm-client";
import { selectAvailabilities } from "../common/query/charisma.query";
import { IS_NOT_DELETED } from "../common/query/not-deleted.query";
import {
  isIncluding,
  isOverlapping,
  PERIOD,
} from "../common/query/period.query";
import {
  isMemberOfVolunteerTeam,
  selectTeamCode,
  USER_IDENTIFIER,
} from "../common/query/user.query";
import { FieldsOf, orm, required } from "../orm";
import { PrismaService } from "../prisma.service";
import { HelpingVolunteers } from "./need-help.service";

type DatabaseHelpingVolunteer = User & {
  phoneNumber: string;
  teams: { teamCode: string }[];
  availabilities: IProvidePeriod[];
  assigned: {
    assignment: IProvidePeriod & { festivalTask: { id: number; name: string } };
  }[];
};

const selectVolunteer = orm.User.fragment((users) =>
  users
    .select(...USER_IDENTIFIER, "phoneNumber")
    .include("teams", selectTeamCode)
    .include("availabilities", selectAvailabilities)
    .include("assigned", (assigned) =>
      assigned
        .select("assignmentId")
        .include("assignment", (assignment) =>
          required(
            assignment
              .select(...PERIOD)
              .include("festivalTask", (task) =>
                required(task.select("id", "name")),
              ),
          ),
        ),
    ),
);

@Injectable()
export class PrismaHelpingVolunteers implements HelpingVolunteers {
  constructor(private readonly prisma: PrismaService) {}

  async findAvailableOnPeriod(
    period: IProvidePeriod,
  ): Promise<HelpingVolunteer[]> {
    const volunteers = await this.prisma.orm.User.with(selectVolunteer)
      .where(IS_NOT_DELETED)
      .where(isMemberOfVolunteerTeam)
      .where(this.buildIsAvailableCondition(period))
      .all();

    return volunteers.map(toHelpingVolunteer);
  }

  private buildIsAvailableCondition(period: IProvidePeriod) {
    return ({ availabilities, assigned }: FieldsOf<"User">) =>
      and(
        availabilities.some(isIncluding(period)),
        assigned.none(({ assignment }) =>
          assignment.some(isOverlapping(period)),
        ),
      );
  }
}

function toHelpingVolunteer(
  volunteer: DatabaseHelpingVolunteer,
): HelpingVolunteer {
  return {
    id: volunteer.id,
    lastName: volunteer.lastName,
    nickname: volunteer.nickname,
    firstName: volunteer.firstName,
    phoneNumber: volunteer.phoneNumber,
    teams: volunteer.teams.map(({ teamCode }) => teamCode),
    availabilities: volunteer.availabilities,
    assignments: volunteer.assigned.map((assignment) => ({
      id: assignment.assignment.festivalTask.id,
      name: assignment.assignment.festivalTask.name,
      start: assignment.assignment.start,
      end: assignment.assignment.end,
    })),
  };
}
