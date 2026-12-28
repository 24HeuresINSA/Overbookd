import {
  AssignmentIdentifier,
  AssignmentIdentifierWithTeam,
  TeamAssignments,
} from "@overbookd/assignment";
import { Volunteer } from "@overbookd/festival-event";
import { ALL_TEAM_MEMBERS } from "@overbookd/festival-event-constants";
import { and } from "@prisma/orm-postgres/orm-client";
import { existing } from "../../../common/query/existing";
import { IS_NOT_DELETED } from "../../../common/query/not-deleted.query";
import { selectUserWithTeamCodes } from "../../../common/query/user.query";
import { FieldsOf, required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import {
  ASSIGNMENT_IDENTIFIER,
  DatabaseAssignmentIdentifier,
  uniqueAssignee,
} from "./assignment.query";

type DatabaseAssignmentForTeamAssignment = DatabaseAssignmentIdentifier & {
  mobilization: { teams: { teamCode: string }[] };
};

export class PrismaTeamAssignments implements TeamAssignments {
  constructor(private readonly prisma: PrismaService) {}

  async findTeamAssignmentsToAddForVolunteer(
    volunteerId: Volunteer["id"],
  ): Promise<AssignmentIdentifierWithTeam[]> {
    const teams = await this.findTeamsOf(volunteerId);

    const isFullyRequested = ({
      teamCode,
      count,
    }: FieldsOf<"FestivalTaskMobilizationTeam">) =>
      and(teamCode.in(teams), count.eq(ALL_TEAM_MEMBERS));

    const assignments = await this.prisma.orm.Assignment.select(
      ...ASSIGNMENT_IDENTIFIER,
    )
      .where(({ mobilization, assignees }) =>
        and(
          mobilization.some(({ teams }) => teams.some(isFullyRequested)),
          assignees.none({ userId: volunteerId }),
        ),
      )
      .include("mobilization", (mobilization) =>
        required(
          mobilization
            .select("id")
            .include("teams", (teams) =>
              teams.select("teamCode").where(isFullyRequested),
            ),
        ),
      )
      .all();

    return assignments.map(toAssignmentIdentifierWithTeam);
  }

  async findTeamAssignmentsToRemoveForVolunteer(
    volunteerId: Volunteer["id"],
  ): Promise<AssignmentIdentifier[]> {
    const teams = await this.findTeamsOf(volunteerId);

    const assignments = await this.prisma.orm.Assignment.select(
      ...ASSIGNMENT_IDENTIFIER,
    )
      .where(({ assignees }) =>
        assignees.some(({ userId, teamCode }) =>
          and(
            userId.eq(volunteerId),
            teamCode.isNotNull(),
            teamCode.notIn(teams),
          ),
        ),
      )
      .all();

    return assignments.map(toAssignmentIdentifier);
  }

  async assign(
    assignments: AssignmentIdentifierWithTeam[],
    volunteerId: Volunteer["id"],
  ): Promise<void> {
    await this.prisma.transaction(async (orm) => {
      for (const { as, ...identifier } of assignments) {
        await orm.Assignee.upsert({
          create: { ...uniqueAssignee(identifier, volunteerId), teamCode: as },
          update: { teamCode: as },
        });
      }
    });
  }

  async unassign(
    assignments: AssignmentIdentifier[],
    assigneeId: number,
  ): Promise<void> {
    await this.prisma.transaction(async (orm) => {
      for (const identifier of assignments) {
        await existing(
          orm.Assignee.where(
            uniqueAssignee(identifier, assigneeId),
          ).deleteFirst(),
        );
      }
    });
  }

  private async findTeamsOf(volunteerId: Volunteer["id"]): Promise<string[]> {
    const volunteer = await this.prisma.orm.User.with(selectUserWithTeamCodes)
      .where({ id: volunteerId, ...IS_NOT_DELETED })
      .first();
    return volunteer!.teams.map(({ teamCode }) => teamCode);
  }
}

function toAssignmentIdentifierWithTeam({
  id,
  mobilizationId,
  festivalTaskId,
  mobilization,
}: DatabaseAssignmentForTeamAssignment): AssignmentIdentifierWithTeam {
  const team = mobilization.teams.at(0)!.teamCode;
  return {
    assignmentId: id,
    mobilizationId,
    taskId: festivalTaskId,
    as: team,
  };
}

function toAssignmentIdentifier({
  id,
  mobilizationId,
  festivalTaskId,
}: DatabaseAssignmentIdentifier): AssignmentIdentifier {
  return {
    assignmentId: id,
    mobilizationId,
    taskId: festivalTaskId,
  };
}
