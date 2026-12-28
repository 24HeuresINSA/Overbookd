import { Adherents, Balance } from "@overbookd/personal-account";
import { selectTransactionsForBalance } from "../../common/query/transaction.query";
import { PrismaService } from "../../prisma.service";

export class PrismaAdherents implements Adherents {
  constructor(private readonly prisma: PrismaService) {}

  async getBalance(adherentId: number): Promise<number> {
    const adherent = await this.prisma.orm.User.with(
      selectTransactionsForBalance,
    )
      .where({ id: adherentId })
      .first();
    return Balance.calculate(adherent!);
  }
}
