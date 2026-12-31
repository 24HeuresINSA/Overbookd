import {
  InventoryStorage,
  InventoryStorageForm,
  InventoryStorageManager,
} from "@overbookd/logistic";

export class InventoryStorageService {
  constructor(private readonly storages: InventoryStorageManager) {}

  getAll(): Promise<InventoryStorage[]> {
    return this.storages.getAll();
  }

  add(form: InventoryStorageForm): Promise<InventoryStorage> {
    return this.storages.add(form);
  }

  update(
    slug: InventoryStorage["slug"],
    form: InventoryStorageForm,
  ): Promise<InventoryStorage> {
    return this.storages.update(slug, form);
  }

  remove(slug: InventoryStorage["slug"]): Promise<void> {
    return this.storages.remove(slug);
  }
}
