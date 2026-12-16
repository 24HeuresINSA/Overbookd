import { AnonymousMember, MemberRepository } from "@overbookd/registration";
import { PrismaService } from "../../prisma.service";
import { SELECT_TRANSACTIONS_FOR_BALANCE } from "../../common/query/transaction.query";
import { Balance } from "@overbookd/personal-account";
import { IS_NOT_DELETED } from "../../common/query/not-deleted.query";
import { EditionContext } from "../../edition/edition.context";

// A member is forgotten from every edition: their history spans all of them
const { runAcrossEditions } = EditionContext;

export class PrismaForgetMemberRepository implements MemberRepository {
  constructor(private readonly prisma: PrismaService) {}

  async hasFutureAssignments(id: number): Promise<boolean> {
    const user = await this.prisma.user.findFirst({
      where: {
        id,
        assigned: { some: { assignment: { end: { gt: new Date() } } } },
      },
    });
    return user !== null;
  }

  async activityIds(id: number): Promise<number[]> {
    const activities = await runAcrossEditions(() =>
      this.prisma.festivalActivity.findMany({
        where: { adherentId: id },
        select: { id: true },
      }),
    );
    return activities.map((a) => a.id);
  }

  async taskIds(id: number): Promise<number[]> {
    const tasks = await runAcrossEditions(() =>
      this.prisma.festivalTask.findMany({
        where: {
          OR: [
            { administratorId: id },
            { contacts: { some: { contactId: id } } },
            { inChargeVolunteers: { some: { volunteerId: id } } },
            {
              mobilizations: { some: { assignees: { some: { userId: id } } } },
            },
          ],
        },
        select: { id: true },
      }),
    );
    return tasks.map((t) => t.id);
  }

  async openSharedMealDates(id: number): Promise<string[]> {
    const sharedMeals = await this.prisma.sharedMeal.findMany({
      where: {
        AND: [
          { OR: [{ closedAt: null }, { closedAt: { gt: new Date() } }] },
          { OR: [{ chefId: id }, { shotguns: { some: { guestId: id } } }] },
        ],
      },
      select: { date: true },
    });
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
    const user = await this.prisma.user.findFirst({
      where: { id },
      select: SELECT_TRANSACTIONS_FOR_BALANCE,
    });
    return Balance.calculate(user);
  }

  async hasTransactions(id: number): Promise<boolean> {
    const transactions = await runAcrossEditions(() =>
      this.prisma.transaction.count({
        where: {
          ...IS_NOT_DELETED,
          OR: [{ payor: { id } }, { payee: { id } }],
        },
      }),
    );
    return transactions > 0;
  }

  async delete(id: number): Promise<void> {
    await runAcrossEditions(() => this.prisma.user.delete({ where: { id } }));
  }

  async anonymize(
    id: number,
    anonymous: AnonymousMember,
  ): Promise<AnonymousMember> {
    await runAcrossEditions(() => this.anonymizeEverywhere(id, anonymous));
    return anonymous;
  }

  private async anonymizeEverywhere(
    id: number,
    anonymous: AnonymousMember,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.preference.deleteMany({ where: { userId: id } });
      await tx.user.update({
        where: { id },
        data: {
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

          eulaApprovedEdition: null,
          volunteerCharterSignedEdition: null,
          profilePicture: null,

          teams: { deleteMany: {} },
          contributions: { deleteMany: {} },
          friends: { deleteMany: {} },
          friendRequestors: { deleteMany: {} },
          membershipApplications: { deleteMany: {} },

          availabilities: { deleteMany: {} },
          breaks: { deleteMany: {} },
          charismaEventParticipations: { deleteMany: {} },

          faFeedbacks: { deleteMany: {} },
          ftFeedbacks: { deleteMany: {} },
          festivalActivityInstigations: { deleteMany: {} },
          festivalTaskInstigations: { deleteMany: {} },
          festivalTasksToReview: { deleteMany: {} },
        },
      });
    });
  }
}
