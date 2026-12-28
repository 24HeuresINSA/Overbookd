import { Balance } from "@overbookd/personal-account";
import { AnonymousMember, MemberRepository } from "@overbookd/registration";
import { all, and, or } from "@prisma/orm-postgres/orm-client";
import { existing } from "../../common/query/existing";
import { IS_NOT_DELETED } from "../../common/query/not-deleted.query";
import { selectTransactionsForBalance } from "../../common/query/transaction.query";
import { PrismaService } from "../../prisma.service";

export class PrismaForgetMemberRepository implements MemberRepository {
  constructor(private readonly prisma: PrismaService) {}

  async hasFutureAssignments(id: number): Promise<boolean> {
    const user = await this.prisma.orm.User.where({ id })
      .where(({ assigned }) =>
        assigned.some(({ assignment }) =>
          assignment.some(({ end }) => end.gt(new Date())),
        ),
      )
      .first();
    return user !== null;
  }

  async activityIds(id: number): Promise<number[]> {
    const activities = await this.prisma.orm.FestivalActivity.select("id")
      .where({ adherentId: id })
      .all();
    return activities.map((a) => a.id);
  }

  async taskIds(id: number): Promise<number[]> {
    const tasks = await this.prisma.orm.FestivalTask.select("id")
      .where((task) =>
        or(
          task.administratorId.eq(id),
          task.contacts.some({ contactId: id }),
          task.inChargeVolunteers.some({ volunteerId: id }),
          task.mobilizations.some(({ assignees }) =>
            assignees.some({ userId: id }),
          ),
        ),
      )
      .all();
    return tasks.map((t) => t.id);
  }

  async openSharedMealDates(id: number): Promise<string[]> {
    const sharedMeals = await this.prisma.orm.SharedMeal.select("date")
      .where(({ closedAt, chefId, shotguns }) =>
        and(
          or(closedAt.isNull(), closedAt.gt(new Date())),
          or(chefId.eq(id), shotguns.some({ guestId: id })),
        ),
      )
      .all();
    return sharedMeals.map((sm) => sm.date);
  }

  async hasDebts(id: number): Promise<boolean> {
    const balance = await this.getBalance(id);
    return balance < 0;
  }

  async hasMoney(id: number): Promise<boolean> {
    const balance = await this.getBalance(id);
    return balance > 0;
  }

  private async getBalance(id: number): Promise<number> {
    const user = await this.prisma.orm.User.with(selectTransactionsForBalance)
      .where({ id })
      .first();
    return Balance.calculate(user!);
  }

  async hasTransactions(id: number): Promise<boolean> {
    const { transactions } = await this.prisma.orm.Transaction.where(
      IS_NOT_DELETED,
    )
      .where(({ from, to }) => or(from.eq(id), to.eq(id)))
      .aggregate((transaction) => ({ transactions: transaction.count() }));
    return transactions > 0;
  }

  async delete(id: number): Promise<void> {
    await existing(this.prisma.orm.User.where({ id }).deleteFirst());
  }

  async anonymize(
    id: number,
    anonymous: AnonymousMember,
  ): Promise<AnonymousMember> {
    await this.prisma.transaction(async (orm) => {
      await orm.Preference.where({ userId: id }).deleteAndCount();
      await existing(
        orm.User.where({ id }).updateFirst({
          isDeleted: true,

          zitadelId: anonymous.oidcId,
          firstName: anonymous.firstName,
          lastName: anonymous.lastName,
          phoneNumber: anonymous.mobilePhone,
          birthDate: anonymous.birthDate,
          nickname: anonymous.nickname,
          comment: anonymous.comment,
          note: anonymous.note,
          email: anonymous.email,

          hasApprovedEULA: false,
          hasSignedVolunteerCharter: false,
          profilePicture: null,

          teams: (teams) => teams.where(all()).deleteAll(),
          contributions: (contributions) =>
            contributions.where(all()).deleteAll(),
          friends: (friends) => friends.where(all()).deleteAll(),
          friendRequestors: (requestors) => requestors.where(all()).deleteAll(),
          membershipApplications: (applications) =>
            applications.where(all()).deleteAll(),

          availabilities: (availabilities) =>
            availabilities.where(all()).deleteAll(),
          breaks: (breaks) => breaks.where(all()).deleteAll(),
          charismaEventParticipations: (participations) =>
            participations.where(all()).deleteAll(),

          faFeedbacks: (feedbacks) => feedbacks.where(all()).deleteAll(),
          ftFeedbacks: (feedbacks) => feedbacks.where(all()).deleteAll(),
          festivalActivityInstigations: (instigations) =>
            instigations.where(all()).deleteAll(),
          festivalTaskInstigations: (instigations) =>
            instigations.where(all()).deleteAll(),
          festivalTasksToReview: (tasks) => tasks.where(all()).deleteAll(),
        }),
      );
    });
    return anonymous;
  }
}
