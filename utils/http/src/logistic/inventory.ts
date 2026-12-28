import type { InventoryRecordForm } from "@overbookd/logistic";

export type AddInventoryRecordForm = InventoryRecordForm & {
  gearId: number;
};
