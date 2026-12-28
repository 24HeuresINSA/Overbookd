import {
  CandidateToEnroll,
  JoinableTeam,
  JoinedTeam,
  Memberships,
} from "@overbookd/registration";
import { PERSONNE } from "@overbookd/team-code";
import { toStandAloneUser } from "@overbookd/user";
import { and } from "@prisma/orm-postgres/orm-client";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { PrismaService } from "../../../../prisma.service";

export class PrismaMemberships implements Memberships {
  constructor(private readonly prisma: PrismaService) {}

  join(teams: [JoinableTeam, typeof PERSONNE]) {
    return {
      as: async (candidates: CandidateToEnroll[]) => {
        await this.prisma.orm.UserTeam.createAndCount(
          candidates.flatMap((candidate) =>
            teams.map((teamCode) => ({ userId: candidate.id, teamCode })),
          ),
          { onConflict: "skip" },
        );
      },
    };
  }

  enrolledIn(team: JoinedTeam) {
    return {
      among: async (candidates: CandidateToEnroll[]) => {
        const candidateIds = candidates.map(({ id }) => id);

        const enrolledCandidates = await this.prisma.orm.User.with(
          selectUserIdentifier,
        )
          .where(({ id, teams }) =>
            and(id.in(candidateIds), teams.some({ teamCode: team })),
          )
          .all();
        return enrolledCandidates.map(toStandAloneUser);
      },
    };
  }
}
