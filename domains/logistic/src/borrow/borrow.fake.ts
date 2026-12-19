import { Borrow } from "./borrow";
import { friday17At12, sunday20At10, table } from "./borrow.test-utils";

export const karnaBorrow: Borrow = {
  id: 1,
  lender: "KARNA",
  availableOn: friday17At12,
  unavailableOn: sunday20At10,
  gears: [{ ...table, quantity: 2 }],
};
