import type { InventoryStorage } from "./storage";
import type { InventoryStorages } from "./storage-manager";

export class InMemoryInventoryStorages implements InventoryStorages {
  constructor(
    private storages: InventoryStorage[] = [],
    private readonly slugsWithGear: InventoryStorage["slug"][] = [],
  ) {}

  findAll(): Promise<InventoryStorage[]> {
    return Promise.resolve(this.storages);
  }

  find(slug: InventoryStorage["slug"]): Promise<InventoryStorage | undefined> {
    return Promise.resolve(
      this.storages.find((storage) => storage.slug === slug),
    );
  }

  hasGear(slug: InventoryStorage["slug"]): Promise<boolean> {
    return Promise.resolve(this.slugsWithGear.includes(slug));
  }

  add(storage: InventoryStorage): Promise<InventoryStorage> {
    this.storages = [...this.storages, storage];
    return Promise.resolve(storage);
  }

  update(
    slug: InventoryStorage["slug"],
    updatedStorage: InventoryStorage,
  ): Promise<InventoryStorage> {
    this.storages = this.storages.map((storage) =>
      storage.slug === slug ? updatedStorage : storage,
    );
    return Promise.resolve(updatedStorage);
  }

  remove(slug: InventoryStorage["slug"]): Promise<void> {
    this.storages = this.storages.filter((storage) => storage.slug !== slug);
    return Promise.resolve();
  }

  get savedStorages(): InventoryStorage[] {
    return this.storages;
  }
}
