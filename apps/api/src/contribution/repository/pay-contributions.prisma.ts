import {
  Adherent,
  Contribution,
  PayContributions,
} from "@overbookd/contribution";
import { PrismaService } from "../../prisma.service";
import { canPayContribution, selectAdherent } from "./contribution.query";

export class PrismaPayContributions implements PayContributions {
  constructor(private readonly prisma: PrismaService) {}

  async findAdherentsOutToDate(edition: number): Promise<Adherent[]> {
    const prismaAdherents = await this.prisma.orm.User.with(selectAdherent)
      .where(({ contributions }) => contributions.none({ edition }))
      .where(canPayContribution)
      .all();
    return prismaAdherents.map(({ teams: teamCodes, ...adherent }) => {
      const teams = teamCodes.map(({ teamCode }) => teamCode);
      return { ...adherent, teams };
    });
  }

  async pay(contribution: Contribution): Promise<Contribution> {
    return this.prisma.orm.Contribution.create(contribution);
  }

  async isAllowedToPay(memberId: number): Promise<boolean> {
    const user = this.prisma.orm.User.where({ id: memberId }).where(
      canPayContribution,
    );
    return Boolean(user);
  }

  async hasAlreadyPayed(adherentId: number, edition: number): Promise<boolean> {
    const contribution = await this.prisma.orm.Contribution.where({
      adherentId,
      edition,
    }).first();
    return Boolean(contribution);
  }
}
