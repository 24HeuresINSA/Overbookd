import { orm } from "../../orm";
import { IS_NOT_DELETED } from "./not-deleted.query";

export const selectAmounts = orm.Transaction.fragment((transactions) =>
  transactions.select("amount").where(IS_NOT_DELETED),
);

export const selectTransactionsForBalance = orm.User.fragment((users) =>
  users
    .select("id")
    .include("transactionsFrom", selectAmounts)
    .include("transactionsTo", selectAmounts),
);

export type WithTransactionsForBalance = {
  transactionsFrom: { amount: number }[];
  transactionsTo: { amount: number }[];
};
