import type {
  InventoryGroupedRecord,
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
}
