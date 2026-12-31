import { LogisticError } from "../logistic.error";

class InventoryError extends LogisticError {}

export class GearAlreadyStored extends InventoryError {
  constructor(gearName: string, storage: string) {
    super(`Le matos "${gearName}" est déjà inventorié dans "${storage}"`);
  }
}

export class InventoryRecordNotFound extends InventoryError {
  constructor(gearId: number, storage: string) {
    super(`Le matos #${gearId} n'est pas inventorié dans "${storage}"`);
  }
}
