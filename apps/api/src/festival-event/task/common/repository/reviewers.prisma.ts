import { ReviewerStat, Reviewers } from "@overbookd/festival-event";
import { HUMAIN } from "@overbookd/team-code";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { PrismaService } from "../../../../prisma.service";

export class PrismaReviewers implements Reviewers {
  constructor(private readonly prisma: PrismaService) {}

  async getAll(): Promise<ReviewerStat[]> {
    const reviewers = await this.prisma.orm.User.with(selectUserIdentifier)
      .where(({ teams }) => teams.some({ teamCode: HUMAIN }))
      .include("festivalTasksToReview", (tasks) => tasks.count())
      .all();

    return reviewers.map((reviewer) => ({
      adherent: {
        id: reviewer.id,
        firstName: reviewer.firstName,
        lastName: reviewer.lastName,
        nickname: reviewer.nickname,
      },
      count: reviewer.festivalTasksToReview,
    }));
  }
}
