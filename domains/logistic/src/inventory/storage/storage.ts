export type InventoryStorage = {
  slug: string;
  name: string;
};

export type InventoryStorageForm = Pick<InventoryStorage, "name">;
