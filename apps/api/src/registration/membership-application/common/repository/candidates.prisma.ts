import { Candidate, Candidates, Membership } from "@overbookd/registration";
import { existing } from "../../../../common/query/existing";
import { PrismaService } from "../../../../prisma.service";

export class PrismaCandidates implements Candidates {
  constructor(private readonly prisma: PrismaService) {}

  async isCandidate(
    id: Candidate["id"],
    edition: number,
    membership: Membership,
  ): Promise<boolean> {
    const application = await this.prisma.orm.MembershipApplication.where({
      userId: id,
      edition,
      membership,
    }).first();
    return application !== null;
  }

  async isRejected(
    id: Candidate["id"],
    edition: number,
    membership: Membership,
  ): Promise<boolean> {
    const rejectedApplication =
      await this.prisma.orm.MembershipApplication.where({
        userId: id,
        edition,
        membership,
        isRejected: true,
      }).first();
    return rejectedApplication !== null;
  }

  async add({
    id,
    edition,
    membership,
    isRejected,
    candidatedAt,
  }: Candidate): Promise<void> {
    await this.prisma.orm.MembershipApplication.create({
      userId: id,
      edition,
      membership,
      isRejected,
      candidatedAt,
    });
  }

  async reject(
    id: Candidate["id"],
    edition: number,
    membership: Membership,
  ): Promise<void> {
    await existing(
      this.prisma.orm.MembershipApplication.where({
        userId: id,
        edition,
        membership,
      }).updateFirst({ isRejected: true }),
    );
  }

  async cancelRejection(
    id: Candidate["id"],
    edition: number,
    membership: Membership,
  ): Promise<void> {
    await existing(
      this.prisma.orm.MembershipApplication.where({
        userId: id,
        edition,
        membership,
      }).updateFirst({ isRejected: false }),
    );
  }

  async switchApplicationMembership(
    id: number,
    edition: number,
    membership: Membership,
    newMembership: Membership,
  ): Promise<void> {
    await existing(
      this.prisma.orm.MembershipApplication.where({
        userId: id,
        edition,
        membership,
      }).updateFirst({ membership: newMembership }),
    );
  }
}
