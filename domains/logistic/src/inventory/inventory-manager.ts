import { SlugifyService } from "@overbookd/slugify";
import { CatalogGear } from "../catalog/gear/gear";
import { GearNotFound, NotEnoughQuantity } from "../logistic.error";
import { groupInventoryRecords } from "./group-inventory-record";
import {
  InventoryGroupedRecord,
  InventoryRecord,
  InventoryRecordForm,
  InventoryRecordIdentifier,
  InventoryRecordSearchOptions,
} from "./inventory";
import {
  GearAlreadyStored,
  InventoryRecordNotFound,
  StorageRequired,
} from "./inventory.error";

export type InventoryRecords = {
  findAll(): Promise<InventoryRecord[]>;
  findByGearId(gearId: number): Promise<InventoryRecord[]>;
  add(record: InventoryRecord): Promise<InventoryRecord>;
  update(
    identifier: InventoryRecordIdentifier,
    record: InventoryRecord,
  ): Promise<InventoryRecord>;
  remove(identifier: InventoryRecordIdentifier): Promise<void>;
  getStorages(): Promise<string[]>;
};

export type InventoryGears = {
  findById(id: number): Promise<CatalogGear | undefined>;
};

export class InventoryManager {
  constructor(
    private readonly records: InventoryRecords,
    private readonly gears: InventoryGears,
  ) {}

  async add(
    gearId: CatalogGear["id"],
    form: InventoryRecordForm,
  ): Promise<InventoryRecord> {
    const validForm = this.validate(form);

    const gear = await this.gears.findById(gearId);
    if (!gear) throw new GearNotFound(gearId);

    const gearRecords = await this.records.findByGearId(gearId);
    this.checkStorageIsAvailable(validForm.storage, gearRecords);

    return this.records.add({ ...validForm, gear, updatedAt: new Date() });
  }

  async update(
    identifier: InventoryRecordIdentifier,
    form: InventoryRecordForm,
  ): Promise<InventoryRecord> {
    const validForm = this.validate(form);
    const { gearId, storage } = identifier;

    const gearRecords = await this.records.findByGearId(gearId);
    const currentRecord = gearRecords.find(
      (record) => record.storage === storage,
    );
    if (!currentRecord) throw new InventoryRecordNotFound(gearId, storage);

    if (validForm.storage !== storage) {
      const otherRecords = gearRecords.filter(
        (record) => record !== currentRecord,
      );
      this.checkStorageIsAvailable(validForm.storage, otherRecords);
    }

    const { gear } = currentRecord;
    return this.records.update(identifier, {
      ...validForm,
      gear,
      updatedAt: new Date(),
    });
  }

  remove(identifier: InventoryRecordIdentifier): Promise<void> {
    return this.records.remove(identifier);
  }

  async search(
    options: InventoryRecordSearchOptions = {},
  ): Promise<InventoryGroupedRecord[]> {
    const records = await this.records.findAll();
    return groupInventoryRecords(records, options);
  }

  getDetails(gearId: number): Promise<InventoryRecord[]> {
    return this.records.findByGearId(gearId);
  }

  getStoragesHavingGear(): Promise<string[]> {
    return this.records.getStorages();
  }

  private validate({
    quantity,
    storage,
    comment,
  }: InventoryRecordForm): InventoryRecordForm {
    if (quantity < 1) throw new NotEnoughQuantity();

    const trimmedStorage = storage.trim();
    if (!trimmedStorage) throw new StorageRequired();

    return { quantity, storage: trimmedStorage, comment };
  }

  private checkStorageIsAvailable(
    storage: string,
    gearRecords: InventoryRecord[],
  ): void {
    const storageSlug = SlugifyService.apply(storage);
    const similarRecord = gearRecords.find(
      (record) => SlugifyService.apply(record.storage) === storageSlug,
    );
    if (!similarRecord) return;
    throw new GearAlreadyStored(similarRecord.gear.name, similarRecord.storage);
  }
}
