import { CatalogGear, GearSearchOptions } from "../catalog/gear/gear";
import { InventoryStorage } from "./storage/storage";

export type InventoryRecordSearchOptions = GearSearchOptions & {
  storage?: InventoryStorage["slug"];
};

export type InventoryRecord = {
  gear: CatalogGear;
  quantity: number;
  storage: InventoryStorage;
  comment?: string;
  updatedAt: Date;
};

export type InventoryRecordIdentifier = {
  gearId: CatalogGear["id"];
  storage: InventoryStorage["slug"];
};

export type InventoryRecordForm = Pick<
  InventoryRecord,
  "quantity" | "comment"
> & {
  storage: InventoryStorage["slug"];
};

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
