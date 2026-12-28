import { Injectable } from "@nestjs/common";
import { AddInventoryRecordForm } from "@overbookd/http";
import {
  InventoryGroupedRecord,
  InventoryManager,
  InventoryRecord,
  InventoryRecordForm,
  InventoryRecordIdentifier,
  InventoryRecordSearchOptions,
} from "@overbookd/logistic";

@Injectable()
export class InventoryService {
  constructor(private readonly inventory: InventoryManager) {}

  add({ gearId, ...form }: AddInventoryRecordForm): Promise<InventoryRecord> {
    return this.inventory.add(gearId, form);
  }

  update(
    identifier: InventoryRecordIdentifier,
    form: InventoryRecordForm,
  ): Promise<InventoryRecord> {
    return this.inventory.update(identifier, form);
  }

  remove(identifier: InventoryRecordIdentifier): Promise<void> {
    return this.inventory.remove(identifier);
  }

  search(
    searchOptions: InventoryRecordSearchOptions,
  ): Promise<InventoryGroupedRecord[]> {
    return this.inventory.search(searchOptions);
  }

  getDetails(gearId: number): Promise<InventoryRecord[]> {
    return this.inventory.getDetails(gearId);
  }

  getStoragesHavingGear(): Promise<string[]> {
    return this.inventory.getStoragesHavingGear();
  }
}
