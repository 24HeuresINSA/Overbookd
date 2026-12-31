import type { HttpStringified } from "@overbookd/http";
import type {
  InventoryGroupedRecord,
  InventoryRecordForm,
  InventoryRecordIdentifier,
  InventoryRecordSearchOptions,
  InventoryStorage,
  InventoryStorageForm,
} from "@overbookd/logistic";
import {
  InventoryRepository,
  InventoryStorageRepository,
} from "~/repositories/logistic/inventory.repository";
import { isHttpError } from "~/utils/http/http-error.utils";

type State = {
  groupedRecords: InventoryGroupedRecord[];
  storages: InventoryStorage[];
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
      const res = await InventoryStorageRepository.getStorages();
      if (isHttpError(res)) return;
      this.storages = res;
    },

    async addStorage(form: InventoryStorageForm): Promise<boolean> {
      const res = await InventoryStorageRepository.addStorage(form);
      if (isHttpError(res)) return false;
      sendSuccessNotification(`Le lieu de stockage ${res.name} a été ajouté`);
      await this.fetchStorages();
      return true;
    },

    async updateStorage(
      slug: InventoryStorage["slug"],
      form: InventoryStorageForm,
    ): Promise<boolean> {
      const res = await InventoryStorageRepository.updateStorage(slug, form);
      if (isHttpError(res)) return false;
      sendSuccessNotification(
        `Le lieu de stockage ${res.name} a été mis à jour`,
      );
      await this.fetchStorages();
      return true;
    },

    async removeStorage({ slug, name }: InventoryStorage): Promise<boolean> {
      const res = await InventoryStorageRepository.removeStorage(slug);
      if (isHttpError(res)) return false;
      sendSuccessNotification(`Le lieu de stockage ${name} a été supprimé`);
      await this.fetchStorages();
      return true;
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
