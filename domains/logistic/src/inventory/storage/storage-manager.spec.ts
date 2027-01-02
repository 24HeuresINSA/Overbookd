import { beforeEach, describe, expect, it } from "vitest";
import type { InventoryStorage } from "./storage";
import { InventoryStorageManager } from "./storage-manager";
import {
  StorageAlreadyExists,
  StorageNameRequired,
  StorageNotEmpty,
  StorageNotFound,
} from "./storage.error";
import { InMemoryInventoryStorages } from "./storages.inmemory";

const LOCAL: InventoryStorage = { slug: "local", name: "Local" };
const CAVE: InventoryStorage = { slug: "cave-du-e", name: "Cave du E" };

describe("Inventory storage manager", () => {
  let storages: InMemoryInventoryStorages;
  let manager: InventoryStorageManager;
  beforeEach(() => {
    storages = new InMemoryInventoryStorages([LOCAL, CAVE], [LOCAL.slug]);
    manager = new InventoryStorageManager(storages);
  });

  describe("Retrieve storages", () => {
    it("should list storages with or without gear", async () => {
      expect(await manager.getAll()).toEqual([LOCAL, CAVE]);
    });
  });

  describe("Add a storage", () => {
    describe.each`
      situation                             | name                  | expected
      ${"a new name"}                       | ${"Étagère Nord"}     | ${{ slug: "etagere-nord", name: "Étagère Nord" }}
      ${"a name surrounded by spaces"}      | ${"  Étagère Nord "}  | ${{ slug: "etagere-nord", name: "Étagère Nord" }}
      ${"a name starting like another one"} | ${"Local de secours"} | ${{ slug: "local-de-secours", name: "Local de secours" }}
    `("when adding $situation", ({ name, expected }) => {
      it("should save it with a slug built from its name", async () => {
        expect(await manager.add({ name })).toEqual(expected);
        expect(storages.savedStorages).toEqual([LOCAL, CAVE, expected]);
      });
    });

    describe.each`
      reason                      | name           | error
      ${"name is blank"}          | ${"  "}        | ${StorageNameRequired}
      ${"name has only a symbol"} | ${"?"}         | ${StorageNameRequired}
      ${"name is already used"}   | ${"Local"}     | ${StorageAlreadyExists}
      ${"a similar name is used"} | ${"câve DU e"} | ${StorageAlreadyExists}
    `("when $reason", ({ name, error }) => {
      it("should reject it and keep storages as is", async () => {
        await expect(async () => await manager.add({ name })).rejects.toThrow(
          error,
        );
        expect(storages.savedStorages).toEqual([LOCAL, CAVE]);
      });
    });
  });

  describe("Update a storage", () => {
    describe.each`
      change               | name         | expected
      ${"the name"}        | ${"Grenier"} | ${{ slug: "grenier", name: "Grenier" }}
      ${"only the casing"} | ${"LOCAL"}   | ${{ slug: "local", name: "LOCAL" }}
    `("when changing $change", ({ name, expected }) => {
      it("should replace only this storage", async () => {
        expect(await manager.update(LOCAL.slug, { name })).toEqual(expected);
        expect(storages.savedStorages).toEqual([expected, CAVE]);
      });
    });

    describe.each`
      reason                             | slug          | name           | error
      ${"storage doesn't exist"}         | ${"inconnu"}  | ${"Grenier"}   | ${StorageNotFound}
      ${"name is blank"}                 | ${LOCAL.slug} | ${" "}         | ${StorageNameRequired}
      ${"another storage has this name"} | ${LOCAL.slug} | ${"cave du e"} | ${StorageAlreadyExists}
    `("when $reason", ({ slug, name, error }) => {
      it("should reject the update and keep storages as is", async () => {
        await expect(
          async () => await manager.update(slug, { name }),
        ).rejects.toThrow(error);
        expect(storages.savedStorages).toEqual([LOCAL, CAVE]);
      });
    });
  });

  describe("Remove a storage", () => {
    describe("when it is empty", () => {
      it("should remove only this storage", async () => {
        await manager.remove(CAVE.slug);
        expect(storages.savedStorages).toEqual([LOCAL]);
      });
    });

    describe("when it still has gear", () => {
      it("should reject the removal and keep storages as is", async () => {
        await expect(
          async () => await manager.remove(LOCAL.slug),
        ).rejects.toThrow(StorageNotEmpty);
        expect(storages.savedStorages).toEqual([LOCAL, CAVE]);
      });
    });

    describe("when it doesn't exist", () => {
      it("should keep storages as is", async () => {
        await manager.remove("inconnu");
        expect(storages.savedStorages).toEqual([LOCAL, CAVE]);
      });
    });
  });
});
