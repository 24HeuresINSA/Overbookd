import type {
  InventoryGroupedRecord,
  InventoryRecord,
  InventoryRecordForm,
  InventoryRecordIdentifier,
  InventoryRecordSearchOptions,
  InventoryStorage,
  InventoryStorageForm,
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

export class InventoryStorageRepository {
  private static readonly basePath = "logistic/storages";

  static getStorages() {
    return HttpClient.get<InventoryStorage[]>(this.basePath);
  }

  static addStorage(form: InventoryStorageForm) {
    return HttpClient.post<InventoryStorage>(this.basePath, form);
  }

  static updateStorage(
    slug: InventoryStorage["slug"],
    form: InventoryStorageForm,
  ) {
    return HttpClient.put<InventoryStorage>(
      `${this.basePath}/${encodeURIComponent(slug)}`,
      form,
    );
  }

  static removeStorage(slug: InventoryStorage["slug"]) {
    return HttpClient.delete(`${this.basePath}/${encodeURIComponent(slug)}`);
  }
}
