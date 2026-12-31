import { CatalogGear, GearSearchOptions } from "../catalog/gear/gear";

export type InventoryRecordSearchOptions = GearSearchOptions & {
  storage?: string;
};

export type InventoryRecord = {
  gear: CatalogGear;
  quantity: number;
  storage: string;
  comment?: string;
  updatedAt: Date;
};

export type InventoryRecordIdentifier = {
  gearId: CatalogGear["id"];
  storage: InventoryRecord["storage"];
};

export type InventoryRecordForm = Omit<InventoryRecord, "gear" | "updatedAt">;

export type LiteInventoryRecord = Omit<InventoryRecord, "gear">;

export type InventoryGroupedRecord = {
  gear: CatalogGear;
  quantity: number;
  totalQuantity: number;
  records: LiteInventoryRecord[];
};

export function toLiteRecord(record: InventoryRecord): LiteInventoryRecord {
  const { gear: _, ...liteRecord } = record;
  return liteRecord;
}
