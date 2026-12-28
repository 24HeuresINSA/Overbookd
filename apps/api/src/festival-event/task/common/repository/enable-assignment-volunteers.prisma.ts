import {
  Volunteer,
  VolunteersForEnableAssignment,
} from "@overbookd/festival-event";
import { IS_NOT_DELETED } from "../../../../common/query/not-deleted.query";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { PrismaService } from "../../../../prisma.service";

export class PrismaEnableAssignmentVolunteers implements VolunteersForEnableAssignment {
  constructor(private readonly prisma: PrismaService) {}

  async findByTeam(team: string): Promise<Volunteer[]> {
    return this.prisma.orm.User.with(selectUserIdentifier)
      .where(IS_NOT_DELETED)
      .where(({ teams }) => teams.some({ teamCode: team }))
      .all();
  }
}
