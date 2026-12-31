import type { HttpStringified } from "@overbookd/http";
import type {
  InventoryGroupedRecord,
  InventoryRecordForm,
  InventoryRecordIdentifier,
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
      this.groupedRecords = res.map(castGroupedRecordWithDate);
    },

    async fetchStorages(): Promise<void> {
      const res = await InventoryRepository.getStorages();
      if (isHttpError(res)) return;
      this.storages = res;
    },

    async addRecord(
      gearId: number,
      form: InventoryRecordForm,
    ): Promise<boolean> {
      const res = await InventoryRepository.addRecord(gearId, form);
      if (isHttpError(res)) return false;
      sendSuccessNotification("Le stock a été ajouté");
      return true;
    },

    async updateRecord(
      identifier: InventoryRecordIdentifier,
      form: InventoryRecordForm,
    ): Promise<boolean> {
      const res = await InventoryRepository.updateRecord(identifier, form);
      if (isHttpError(res)) return false;
      sendSuccessNotification("Le stock a été mis à jour");
      return true;
    },

    async removeRecord(
      identifier: InventoryRecordIdentifier,
    ): Promise<boolean> {
      const res = await InventoryRepository.removeRecord(identifier);
      if (isHttpError(res)) return false;
      sendSuccessNotification("Le stock a été supprimé");
      return true;
    },
  },
});

function castGroupedRecordWithDate(
  groupedRecord: HttpStringified<InventoryGroupedRecord>,
): InventoryGroupedRecord {
  return {
    ...groupedRecord,
    records: groupedRecord.records.map((record) => ({
      ...record,
      updatedAt: new Date(record.updatedAt),
    })),
  };
}
