import type { HttpStringified } from "@overbookd/http";
import type {
  InventoryGroupedRecord,
  InventoryRecordSearchOptions,
} from "@overbookd/logistic";
import { InventoryRepository } from "~/repositories/logistic/inventory.repository";
import { isHttpError } from "~/utils/http/http-error.utils";

type State = {
  groupedRecords: InventoryGroupedRecord[];
  storages: string[];
};

export const useInventoryStore = defineStore("inventory", {
  state: (): State => ({
    groupedRecords: [],
    storages: [],
  }),
  actions: {
    async fetchGroupedRecords(
      inventoryRecordSearchOptions: InventoryRecordSearchOptions,
    ) {
      const res = await InventoryRepository.getGroupedRecords(
        inventoryRecordSearchOptions,
      );
      if (isHttpError(res)) return;
      this.groupedRecords = res.map(castWithDate);
    },

    async fetchStorages(): Promise<void> {
      const res = await InventoryRepository.getStorages();
      if (isHttpError(res)) return;
      this.storages = res;
    },
  },
});

function castWithDate(
  groupedRecord: HttpStringified<InventoryGroupedRecord>,
): InventoryGroupedRecord {
  return {
    ...groupedRecord,
    updatedAt: new Date(groupedRecord.updatedAt),
    records: groupedRecord.records.map((record) => ({
      ...record,
      updatedAt: new Date(record.updatedAt),
    })),
  };
}
