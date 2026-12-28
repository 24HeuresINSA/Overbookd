import {
  EXTERNAL_EVENT,
  ExternalEventTransaction,
  ExternalEventTransactionForm,
  ExternalEventTransactions,
} from "@overbookd/personal-account";
import { PrismaService } from "../../prisma.service";
import { selectTransactionWithPayee } from "./transaction.query";

export class PrismaExternalEventTransactions implements ExternalEventTransactions {
  constructor(private readonly prisma: PrismaService) {}

  async save(
    transaction: ExternalEventTransactionForm,
  ): Promise<ExternalEventTransaction> {
    const newTransaction = await this.prisma.orm.Transaction.with(
      selectTransactionWithPayee,
    ).create({
      amount: transaction.amount,
      context: transaction.context,
      createdAt: transaction.date,
      from: transaction.from,
      type: transaction.type,
    });

    return {
      amount: newTransaction.amount,
      context: newTransaction.context,
      type: newTransaction.type as typeof EXTERNAL_EVENT,
      from: newTransaction.payee!,
      date: newTransaction.createdAt,
    };
  }
}
