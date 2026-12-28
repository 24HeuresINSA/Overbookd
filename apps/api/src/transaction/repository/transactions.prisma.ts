import { BadRequestException, NotFoundException } from "@nestjs/common";
import {
  BARREL,
  DEPOSIT,
  EXTERNAL_EVENT,
  INITIALIZATION,
  MyTransaction,
  PROVISIONS,
  SHARED_MEAL,
  SharedMealTransaction,
  TransactionWithSenderAndReceiver,
  TRANSFER,
} from "@overbookd/personal-account";
import { or } from "@prisma/orm-postgres/orm-client";
import { existing } from "../../common/query/existing";
import { IS_NOT_DELETED } from "../../common/query/not-deleted.query";
import { PrismaService } from "../../prisma.service";
import { Transactions } from "../transaction.service";
import {
  BASE_TRANSACTION,
  selectTransactionWithParticipants,
} from "./transaction.query";

export class PrismaTransactions implements Transactions {
  constructor(private readonly prisma: PrismaService) {}

  async getAll(): Promise<TransactionWithSenderAndReceiver[]> {
    const transactions = await this.prisma.orm.Transaction.with(
      selectTransactionWithParticipants,
    )
      .select("id", ...BASE_TRANSACTION, "isDeleted")
      .orderBy(({ createdAt }) => createdAt.desc())
      .all();
    return transactions.map(({ createdAt, payor, payee, ...transaction }) => ({
      ...transaction,
      payor: payor!,
      payee: payee!,
      date: createdAt,
    }));
  }

  async checkIfDeletable(id: number): Promise<void> {
    const transaction = await this.prisma.orm.Transaction.select("isDeleted")
      .where({ id })
      .first();

    if (!transaction) {
      throw new NotFoundException(`Transaction avec l'id ${id} introuvable`);
    }
    if (transaction.isDeleted) {
      throw new BadRequestException(
        `Transaction avec l'id ${id} déjà supprimée`,
      );
    }
  }

  async deleteOne(id: number): Promise<void> {
    await existing(
      this.prisma.orm.Transaction.where({ id }).updateFirst({
        isDeleted: true,
      }),
    );
  }

  async getMine(myId: number): Promise<MyTransaction[]> {
    const transactions = await this.prisma.orm.Transaction.with(
      selectTransactionWithParticipants,
    )
      .where(IS_NOT_DELETED)
      .where(({ from, to }) => or(from.eq(myId), to.eq(myId)))
      .orderBy(({ createdAt }) => createdAt.desc())
      .all();

    return transactions.map((transaction) => {
      const { type, amount, context, createdAt, payee, payor } = transaction;
      const date = createdAt;

      switch (type) {
        case DEPOSIT:
          return { type, amount, context, date, to: payee! };
        case BARREL:
        case PROVISIONS:
        case EXTERNAL_EVENT:
          return { type, amount, context, date, from: payor! };
        case TRANSFER:
          if (payor && this.isPayor(payor.id, myId)) {
            return { type, amount, context, date, to: payee! };
          }
          return { type, amount, context, date, from: payor! };
        case SHARED_MEAL:
          if (payor && this.isPayor(payor.id, myId)) {
            return { type, amount, context, date, to: payee! };
          }
          return { type, amount, context, date, from: payor! };
        case INITIALIZATION:
          if (payor && this.isPayor(payor.id, myId)) {
            return { type, amount, context, date, to: payee! };
          }
          return { type, amount, context, date, from: payor! };
      }
    });
  }

  private isPayor(from: number, myId: number) {
    return from === myId;
  }

  async createManyForSharedMeal(
    transactions: SharedMealTransaction[],
  ): Promise<void> {
    await this.prisma.orm.Transaction.createAndCount(transactions);
  }
}
