import { selectUserIdentifier } from "../../common/query/user.query";
import { orm } from "../../orm";

export const BASE_TRANSACTION = [
  "type",
  "amount",
  "context",
  "createdAt",
] as const;

export const selectTransactionWithPayee = orm.Transaction.fragment(
  (transactions) =>
    transactions
      .select(...BASE_TRANSACTION)
      .include("payee", selectUserIdentifier),
);

export const selectTransactionWithParticipants = orm.Transaction.fragment(
  (transactions) =>
    transactions
      .select("id", ...BASE_TRANSACTION)
      .include("payor", selectUserIdentifier)
      .include("payee", selectUserIdentifier),
);
