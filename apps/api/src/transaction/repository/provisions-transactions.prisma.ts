import {
  PROVISIONS,
  ProvisionsTransaction,
  ProvisionsTransactionForm,
  ProvisionsTransactions,
} from "@overbookd/personal-account";
import { PrismaService } from "../../prisma.service";
import { selectTransactionWithPayee } from "./transaction.query";

export class PrismaProvisionsTransactions implements ProvisionsTransactions {
  constructor(private readonly prisma: PrismaService) {}

  async saveMany(
    transactions: ProvisionsTransactionForm[],
  ): Promise<ProvisionsTransaction[]> {
    const created = await Promise.all(
      transactions.map((transaction) =>
        this.prisma.orm.Transaction.with(selectTransactionWithPayee).create({
          amount: transaction.amount,
          context: transaction.context,
          createdAt: transaction.date,
          from: transaction.from,
          type: transaction.type,
        }),
      ),
    );

    return created.map((transaction) => ({
      amount: transaction.amount,
      context: transaction.context,
      type: transaction.type as typeof PROVISIONS,
      from: transaction.payee!,
      date: transaction.createdAt,
    }));
  }
}
