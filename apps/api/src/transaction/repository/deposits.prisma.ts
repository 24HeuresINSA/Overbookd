import {
  DEPOSIT,
  Deposits,
  DepositTransaction,
  DepositTransactionForm,
} from "@overbookd/personal-account";
import { PrismaService } from "../../prisma.service";
import { selectTransactionWithPayee } from "./transaction.query";

export class PrismaDeposits implements Deposits {
  constructor(private readonly prisma: PrismaService) {}

  async save(deposit: DepositTransactionForm): Promise<DepositTransaction> {
    const transaction = await this.prisma.orm.Transaction.with(
      selectTransactionWithPayee,
    ).create({
      amount: deposit.amount,
      context: deposit.context,
      type: deposit.type,
      to: deposit.to,
      createdAt: deposit.date,
    });
    return {
      amount: transaction.amount,
      context: transaction.context,
      type: transaction.type as typeof DEPOSIT,
      to: transaction.payee!,
      date: transaction.createdAt,
    };
  }
}
