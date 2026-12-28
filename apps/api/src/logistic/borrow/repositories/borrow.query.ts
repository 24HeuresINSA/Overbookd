import { Borrow } from "@overbookd/logistic";
import { orm, required } from "../../../orm";

export const selectBorrow = orm.Borrow.fragment((borrows) =>
  borrows
    .select("id", "lender", "availableOn", "unavailableOn")
    .include("gears", (requests) =>
      requests
        .select("quantity")
        .include("gear", (gear) => required(gear.select("slug", "name"))),
    ),
);

type DatabaseBorrow = {
  id: number;
  lender: string;
  availableOn: Date;
  unavailableOn: Date;
  gears: {
    gear: {
      slug: string;
      name: string;
    };
    quantity: number;
  }[];
};

export function toBorrow(borrow: DatabaseBorrow): Borrow {
  return {
    id: borrow.id,
    lender: borrow.lender,
    availableOn: borrow.availableOn,
    unavailableOn: borrow.unavailableOn,
    gears: borrow.gears.map((gear) => ({
      ...gear.gear,
      quantity: gear.quantity,
    })),
  };
}
