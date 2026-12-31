import { filterGears } from "../catalog/gear/filter-gears";
import { CatalogGear } from "../catalog/gear/gear";
import { sumQuantities } from "../quantity";
import {
  InventoryGroupedRecord,
  InventoryRecord,
  InventoryRecordSearchOptions,
  toLiteRecord,
} from "./inventory";
import { InventoryStorage } from "./storage/storage";

export function searchInventory(
  gears: CatalogGear[],
  records: InventoryRecord[],
  { storage, ...gearOptions }: InventoryRecordSearchOptions,
): InventoryGroupedRecord[] {
  const groupedRecords = filterGears(gears, gearOptions).map((gear) =>
    groupGearRecords(gear, records, storage),
  );

  if (!storage) return groupedRecords;
  return groupedRecords.filter(({ records }) => records.length > 0);
}

function groupGearRecords(
  gear: CatalogGear,
  records: InventoryRecord[],
  storageSlug?: InventoryStorage["slug"],
): InventoryGroupedRecord {
  const gearRecords = records.filter((record) => record.gear.id === gear.id);
  const matchingRecords = gearRecords.filter(isStoredIn(storageSlug));
  return {
    gear,
    quantity: sumQuantities(matchingRecords),
    totalQuantity: sumQuantities(gearRecords),
    records: matchingRecords.map(toLiteRecord),
  };
}

function isStoredIn(
  storageSlug?: InventoryStorage["slug"],
): (record: InventoryRecord) => boolean {
  return ({ storage }) => !storageSlug || storage.slug === storageSlug;
}
