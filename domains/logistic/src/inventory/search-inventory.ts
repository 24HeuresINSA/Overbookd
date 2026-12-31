import { SlugifyService } from "@overbookd/slugify";
import { filterGears } from "../catalog/gear/filter-gears";
import { CatalogGear } from "../catalog/gear/gear";
import { sumQuantities } from "../quantity";
import {
  InventoryGroupedRecord,
  InventoryRecord,
  InventoryRecordSearchOptions,
  toLiteRecord,
} from "./inventory";

export function searchInventory(
  gears: CatalogGear[],
  records: InventoryRecord[],
  { storage, ...gearOptions }: InventoryRecordSearchOptions,
): InventoryGroupedRecord[] {
  const storageSlug = SlugifyService.applyOnOptional(storage);
  const groupedRecords = filterGears(gears, gearOptions).map((gear) =>
    groupGearRecords(gear, records, storageSlug),
  );

  if (!storageSlug) return groupedRecords;
  return groupedRecords.filter(({ records }) => records.length > 0);
}

function groupGearRecords(
  gear: CatalogGear,
  records: InventoryRecord[],
  storageSlug?: string,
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
  searchedStorageSlug?: string,
): (record: InventoryRecord) => boolean {
  return ({ storage }) => {
    if (!searchedStorageSlug) return true;
    return SlugifyService.apply(storage) === searchedStorageSlug;
  };
}
