import { SlugifyService } from "@overbookd/slugify";
import { filterGears } from "../catalog/gear/filter-gears";
import { CatalogGear } from "../catalog/gear/gear";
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
  const matchingRecords = records.filter(isStoredIn(storageSlug));
  const groupedRecords = filterGears(gears, gearOptions).map((gear) =>
    groupGearRecords(gear, matchingRecords),
  );

  if (!storageSlug) return groupedRecords;
  return groupedRecords.filter(({ records }) => records.length > 0);
}

function groupGearRecords(
  gear: CatalogGear,
  records: InventoryRecord[],
): InventoryGroupedRecord {
  const gearRecords = records.filter((record) => record.gear.id === gear.id);
  return {
    gear,
    quantity: gearRecords.reduce((total, { quantity }) => total + quantity, 0),
    records: gearRecords.map(toLiteRecord),
  };
}

function isStoredIn(
  storageSearch?: string,
): (record: InventoryRecord) => boolean {
  return ({ storage }) => {
    if (!storageSearch) return true;
    const storageSlug = SlugifyService.apply(storage);
    return (
      storageSlug.includes(storageSearch) || storageSearch.includes(storageSlug)
    );
  };
}
