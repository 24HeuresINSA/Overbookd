import type {
  InventoryGroupedRecord,
  InventoryRecord,
  InventoryRecordForm,
  InventoryRecordIdentifier,
  InventoryRecordSearchOptions,
} from "@overbookd/logistic";
import { HttpClient } from "~/utils/http/http-client";

export class InventoryRepository {
  private static readonly basePath = "logistic/inventory";

  static getGroupedRecords(searchOptions: InventoryRecordSearchOptions) {
    return HttpClient.get<InventoryGroupedRecord[]>({
      path: this.basePath,
      params: searchOptions,
    });
  }

  static getStorages() {
    return HttpClient.get<string[]>(`${this.basePath}/storages`);
  }

  static addRecord(gearId: number, form: InventoryRecordForm) {
    return HttpClient.post<InventoryRecord>(`${this.basePath}/${gearId}`, form);
  }

  static updateRecord(
    { gearId, storage }: InventoryRecordIdentifier,
    form: InventoryRecordForm,
  ) {
    return HttpClient.put<InventoryRecord>(
      { path: `${this.basePath}/${gearId}`, params: { storage } },
      form,
    );
  }

  static removeRecord({ gearId, storage }: InventoryRecordIdentifier) {
    return HttpClient.delete({
      path: `${this.basePath}/${gearId}`,
      params: { storage },
    });
  }
}
