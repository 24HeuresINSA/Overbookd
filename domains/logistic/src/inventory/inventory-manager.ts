import { CatalogGear } from "../catalog/gear/gear";
import { GearNotFound, NotEnoughQuantity } from "../logistic.error";
import {
  InventoryGroupedRecord,
  InventoryRecord,
  InventoryRecordForm,
  InventoryRecordIdentifier,
  InventoryRecordSearchOptions,
} from "./inventory";
import { GearAlreadyStored, InventoryRecordNotFound } from "./inventory.error";
import { searchInventory } from "./search-inventory";
import { InventoryStorage } from "./storage/storage";
import { StorageNotFound } from "./storage/storage.error";

export type InventoryRecords = {
  findAll(): Promise<InventoryRecord[]>;
  findByGearId(gearId: number): Promise<InventoryRecord[]>;
  add(record: InventoryRecord): Promise<InventoryRecord>;
  update(
    identifier: InventoryRecordIdentifier,
    record: InventoryRecord,
  ): Promise<InventoryRecord>;
  remove(identifier: InventoryRecordIdentifier): Promise<void>;
};

export type FindCatalogGears = {
  findById(id: number): Promise<CatalogGear | undefined>;
  findAll(): Promise<CatalogGear[]>;
};

export type FindInventoryStorages = {
  find(slug: InventoryStorage["slug"]): Promise<InventoryStorage | undefined>;
};

export class InventoryManager {
  constructor(
    private readonly records: InventoryRecords,
    private readonly gears: FindCatalogGears,
    private readonly storages: FindInventoryStorages,
  ) {}

  async add(
    gearId: CatalogGear["id"],
    { quantity, comment, storage: storageSlug }: InventoryRecordForm,
  ): Promise<InventoryRecord> {
    this.checkQuantity(quantity);

    const gear = await this.gears.findById(gearId);
    if (!gear) throw new GearNotFound(gearId);

    const storage = await this.findStorage(storageSlug);
    const gearRecords = await this.records.findByGearId(gearId);
    this.checkStorageIsAvailable(storage, gearRecords);

    return this.records.add({
      gear,
      storage,
      quantity,
      comment,
      updatedAt: new Date(),
    });
  }

  async update(
    identifier: InventoryRecordIdentifier,
    { quantity, comment, storage: storageSlug }: InventoryRecordForm,
  ): Promise<InventoryRecord> {
    this.checkQuantity(quantity);
    const { gearId, storage: currentStorageSlug } = identifier;

    const gearRecords = await this.records.findByGearId(gearId);
    const currentRecord = gearRecords.find(
      ({ storage }) => storage.slug === currentStorageSlug,
    );
    if (!currentRecord) {
      throw new InventoryRecordNotFound(gearId, currentStorageSlug);
    }

    const storage = await this.findStorage(storageSlug);
    const otherRecords = gearRecords.filter(
      (record) => record !== currentRecord,
    );
    this.checkStorageIsAvailable(storage, otherRecords);

    const { gear } = currentRecord;
    return this.records.update(identifier, {
      gear,
      storage,
      quantity,
      comment,
      updatedAt: new Date(),
    });
  }

  remove(identifier: InventoryRecordIdentifier): Promise<void> {
    return this.records.remove(identifier);
  }

  async search(
    options: InventoryRecordSearchOptions = {},
  ): Promise<InventoryGroupedRecord[]> {
    const [gears, records] = await Promise.all([
      this.gears.findAll(),
      this.records.findAll(),
    ]);
    return searchInventory(gears, records, options);
  }

  private checkQuantity(quantity: number): void {
    if (quantity < 1) throw new NotEnoughQuantity();
  }

  private async findStorage(
    slug: InventoryStorage["slug"],
  ): Promise<InventoryStorage> {
    const storage = await this.storages.find(slug);
    if (!storage) throw new StorageNotFound(slug);
    return storage;
  }

  private checkStorageIsAvailable(
    { slug, name }: InventoryStorage,
    gearRecords: InventoryRecord[],
  ): void {
    const similarRecord = gearRecords.find(
      ({ storage }) => storage.slug === slug,
    );
    if (!similarRecord) return;
    throw new GearAlreadyStored(similarRecord.gear.name, name);
  }
}
