import { InventoryRecord, InventoryRecordIdentifier } from "./inventory";
import { InventoryRecords } from "./inventory-manager";

export class InMemoryInventoryRecords implements InventoryRecords {
  constructor(private records: InventoryRecord[] = []) {}

  findAll(): Promise<InventoryRecord[]> {
    return Promise.resolve(this.records);
  }

  findByGearId(gearId: number): Promise<InventoryRecord[]> {
    return Promise.resolve(
      this.records.filter((record) => record.gear.id === gearId),
    );
  }

  add(record: InventoryRecord): Promise<InventoryRecord> {
    this.records = [...this.records, record];
    return Promise.resolve(record);
  }

  update(
    identifier: InventoryRecordIdentifier,
    updatedRecord: InventoryRecord,
  ): Promise<InventoryRecord> {
    this.records = this.records.map((record) =>
      this.isIdentifiedBy(identifier, record) ? updatedRecord : record,
    );
    return Promise.resolve(updatedRecord);
  }

  remove(identifier: InventoryRecordIdentifier): Promise<void> {
    this.records = this.records.filter(
      (record) => !this.isIdentifiedBy(identifier, record),
    );
    return Promise.resolve();
  }

  getStorages(): Promise<string[]> {
    return Promise.resolve([
      ...new Set(this.records.map((record) => record.storage)),
    ]);
  }

  private isIdentifiedBy(
    { gearId, storage }: InventoryRecordIdentifier,
    record: InventoryRecord,
  ): boolean {
    return record.gear.id === gearId && record.storage === storage;
  }

  get savedRecords(): InventoryRecord[] {
    return this.records;
  }
}
