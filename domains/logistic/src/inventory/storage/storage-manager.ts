import { SlugifyService } from "@overbookd/slugify";
import type { InventoryStorage, InventoryStorageForm } from "./storage";
import {
  StorageAlreadyExists,
  StorageNameRequired,
  StorageNotEmpty,
  StorageNotFound,
} from "./storage.error";

export type InventoryStorages = {
  findAll(): Promise<InventoryStorage[]>;
  find(slug: InventoryStorage["slug"]): Promise<InventoryStorage | undefined>;
  hasGear(slug: InventoryStorage["slug"]): Promise<boolean>;
  add(storage: InventoryStorage): Promise<InventoryStorage>;
  update(
    slug: InventoryStorage["slug"],
    storage: InventoryStorage,
  ): Promise<InventoryStorage>;
  remove(slug: InventoryStorage["slug"]): Promise<void>;
};

export class InventoryStorageManager {
  constructor(private readonly storages: InventoryStorages) {}

  getAll(): Promise<InventoryStorage[]> {
    return this.storages.findAll();
  }

  async add(form: InventoryStorageForm): Promise<InventoryStorage> {
    const storage = this.buildStorage(form);
    await this.checkIsAvailable(storage.slug);

    return this.storages.add(storage);
  }

  async update(
    slug: InventoryStorage["slug"],
    form: InventoryStorageForm,
  ): Promise<InventoryStorage> {
    const updatedStorage = this.buildStorage(form);

    const currentStorage = await this.storages.find(slug);
    if (!currentStorage) throw new StorageNotFound(slug);

    if (updatedStorage.slug !== slug) {
      await this.checkIsAvailable(updatedStorage.slug);
    }

    return this.storages.update(slug, updatedStorage);
  }

  async remove(slug: InventoryStorage["slug"]): Promise<void> {
    const storage = await this.storages.find(slug);
    if (!storage) return;

    const hasGear = await this.storages.hasGear(slug);
    if (hasGear) throw new StorageNotEmpty(storage.name);

    await this.storages.remove(slug);
  }

  private buildStorage(form: InventoryStorageForm): InventoryStorage {
    const name = form.name.trim();
    const slug = SlugifyService.apply(name);
    if (!slug) throw new StorageNameRequired();

    return { slug, name };
  }

  private async checkIsAvailable(
    slug: InventoryStorage["slug"],
  ): Promise<void> {
    const existingStorage = await this.storages.find(slug);
    if (existingStorage) throw new StorageAlreadyExists(existingStorage.name);
  }
}
