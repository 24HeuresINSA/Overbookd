import { beforeEach, describe, expect, it } from "vitest";
import { CatalogCategory } from "../catalog/category/category";
import { CatalogGear } from "../catalog/gear/gear";
import { InMemoryCatalogGears } from "../catalog/gear/gears.inmemory";
import { GearNotFound, NotEnoughQuantity } from "../logistic.error";
import { InventoryRecord, toLiteRecord } from "./inventory";
import { InventoryManager } from "./inventory-manager";
import { InMemoryInventoryRecords } from "./inventory-records.inmemory";
import { GearAlreadyStored, InventoryRecordNotFound } from "./inventory.error";
import { InventoryStorage } from "./storage/storage";
import { StorageNotFound } from "./storage/storage.error";
import { InMemoryInventoryStorages } from "./storage/storages.inmemory";

const teamMatos = { name: "Orga Logistique Matos", code: "matos" };

const OUTILS: CatalogCategory = {
  id: 2,
  name: "Outils",
  path: "bricollage->outils",
  owner: teamMatos,
  parent: 1,
};

const MOBILIER: CatalogCategory = {
  id: 3,
  name: "Mobilier",
  path: "mobilier",
  owner: teamMatos,
};

const PONCEUSE: CatalogGear = {
  id: 5,
  name: "Ponçeuse",
  slug: "ponceuse",
  category: {
    id: OUTILS.id,
    path: OUTILS.path,
    name: OUTILS.name,
  },
  owner: teamMatos,
  code: "BR_OU_005",
  isPonctualUsage: true,
  isConsumable: false,
};

const MARTEAU: CatalogGear = {
  id: 1,
  name: "Marteau",
  slug: "marteau",
  category: {
    id: OUTILS.id,
    path: OUTILS.path,
    name: OUTILS.name,
  },
  owner: teamMatos,
  code: "BR_OU_001",
  isPonctualUsage: true,
  isConsumable: false,
};

const TABLE: CatalogGear = {
  id: 6,
  name: "Table",
  slug: "table",
  category: {
    id: MOBILIER.id,
    path: MOBILIER.path,
    name: MOBILIER.name,
  },
  owner: teamMatos,
  code: "MO_006",
  isPonctualUsage: false,
  isConsumable: false,
};

const SCIE: CatalogGear = {
  id: 7,
  name: "Scie",
  slug: "scie",
  category: {
    id: OUTILS.id,
    path: OUTILS.path,
    name: OUTILS.name,
  },
  owner: teamMatos,
  code: "BR_OU_007",
  isPonctualUsage: true,
  isConsumable: false,
};

const LOCAL: InventoryStorage = { slug: "local", name: "Local" };
const CAVE: InventoryStorage = { slug: "cave-du-e", name: "Cave du E" };
const CONTENEUR: InventoryStorage = {
  slug: "conteneur-h",
  name: "Conteneur H",
};

const LAST_YEAR = new Date("2025-05-12");
const THIS_YEAR = new Date("2026-04-20");

const TABLES_IN_LOCAL: InventoryRecord = {
  quantity: 3,
  gear: TABLE,
  storage: LOCAL,
  comment: "Très usées",
  updatedAt: LAST_YEAR,
};

const TABLES_IN_CAVE: InventoryRecord = {
  quantity: 20,
  gear: TABLE,
  storage: CAVE,
  updatedAt: THIS_YEAR,
};

const MARTEAUX_IN_LOCAL: InventoryRecord = {
  quantity: 5,
  gear: MARTEAU,
  storage: LOCAL,
  updatedAt: LAST_YEAR,
};

const gears = new InMemoryCatalogGears([TABLE, MARTEAU, PONCEUSE]);
const storages = new InMemoryInventoryStorages([LOCAL, CAVE, CONTENEUR]);

describe("Inventory Manager", () => {
  describe("Add a record", () => {
    let inventoryRepository: InMemoryInventoryRecords;
    let inventoryManager: InventoryManager;
    beforeEach(() => {
      inventoryRepository = new InMemoryInventoryRecords([TABLES_IN_LOCAL]);
      inventoryManager = new InventoryManager(
        inventoryRepository,
        gears,
        storages,
      );
    });

    describe.each`
      situation                                  | gear       | storage
      ${"a gear missing from the inventory"}     | ${MARTEAU} | ${LOCAL}
      ${"an inventoried gear in a new location"} | ${TABLE}   | ${CAVE}
    `("when adding $situation", ({ gear, storage }) => {
      const details = { quantity: 5, comment: "Pool des assos" };
      let addedRecord: InventoryRecord;
      beforeEach(async () => {
        addedRecord = await inventoryManager.add(gear.id, {
          ...details,
          storage: storage.slug,
        });
      });
      it("should link the record to the gear and its storage", () => {
        expect(addedRecord).toMatchObject({ ...details, gear, storage });
      });
      it("should date the record", () => {
        expect(addedRecord.updatedAt).toStrictEqual(expect.any(Date));
      });
      it("should save it next to the existing ones", () => {
        expect(inventoryRepository.savedRecords).toEqual([
          TABLES_IN_LOCAL,
          addedRecord,
        ]);
      });
    });

    describe("when the gear doesn't exist in the catalog", () => {
      it("should indicate that the gear doesn't exist and keep the inventory as is", async () => {
        const form = { quantity: 5, storage: LOCAL.slug };
        await expect(
          async () => await inventoryManager.add(404, form),
        ).rejects.toThrow(GearNotFound);
        expect(inventoryRepository.savedRecords).toEqual([TABLES_IN_LOCAL]);
      });
    });

    describe.each`
      reason                            | quantity | storage       | error
      ${"quantity is zero"}             | ${0}     | ${CAVE.slug}  | ${NotEnoughQuantity}
      ${"quantity is negative"}         | ${-1}    | ${CAVE.slug}  | ${NotEnoughQuantity}
      ${"storage doesn't exist"}        | ${5}     | ${"inconnu"}  | ${StorageNotFound}
      ${"gear is already stored there"} | ${5}     | ${LOCAL.slug} | ${GearAlreadyStored}
    `("when $reason", ({ quantity, storage, error }) => {
      it("should reject the record and keep the inventory as is", async () => {
        await expect(
          async () =>
            await inventoryManager.add(TABLE.id, { quantity, storage }),
        ).rejects.toThrow(error);
        expect(inventoryRepository.savedRecords).toEqual([TABLES_IN_LOCAL]);
      });
    });
  });

  describe("Update a record", () => {
    const records = [TABLES_IN_LOCAL, TABLES_IN_CAVE, MARTEAUX_IN_LOCAL];
    const tablesInLocal = { gearId: TABLE.id, storage: LOCAL.slug };
    let inventoryRepository: InMemoryInventoryRecords;
    let inventoryManager: InventoryManager;
    beforeEach(() => {
      inventoryRepository = new InMemoryInventoryRecords(records);
      inventoryManager = new InventoryManager(
        inventoryRepository,
        gears,
        storages,
      );
    });

    describe.each`
      change            | form                                                               | expectedStorage
      ${"the quantity"} | ${{ quantity: 12, storage: LOCAL.slug, comment: "Très usées" }}    | ${LOCAL}
      ${"the comment"}  | ${{ quantity: 3, storage: LOCAL.slug, comment: "Réparées" }}       | ${LOCAL}
      ${"the storage"}  | ${{ quantity: 3, storage: CONTENEUR.slug, comment: "Très usées" }} | ${CONTENEUR}
    `("when changing $change", ({ form, expectedStorage }) => {
      let updatedRecord: InventoryRecord;
      beforeEach(async () => {
        updatedRecord = await inventoryManager.update(tablesInLocal, form);
      });
      it("should apply the change on the same gear", () => {
        expect(updatedRecord).toMatchObject({
          ...form,
          storage: expectedStorage,
          gear: TABLE,
        });
      });
      it("should refresh the last update date", () => {
        expect(updatedRecord.updatedAt.getTime()).toBeGreaterThan(
          TABLES_IN_LOCAL.updatedAt.getTime(),
        );
      });
      it("should replace only this record", () => {
        expect(inventoryRepository.savedRecords).toEqual([
          updatedRecord,
          TABLES_IN_CAVE,
          MARTEAUX_IN_LOCAL,
        ]);
      });
    });

    describe("when the comment is left out", () => {
      it("should remove the existing comment", async () => {
        const form = { quantity: 3, storage: LOCAL.slug };
        const { comment } = await inventoryManager.update(tablesInLocal, form);
        expect(comment).toBeUndefined();
      });
    });

    describe.each`
      reason                                  | identifier                                  | form                                    | error
      ${"gear isn't stored there"}            | ${{ gearId: TABLE.id, storage: "inconnu" }} | ${{ quantity: 5, storage: LOCAL.slug }} | ${InventoryRecordNotFound}
      ${"quantity is zero"}                   | ${tablesInLocal}                            | ${{ quantity: 0, storage: LOCAL.slug }} | ${NotEnoughQuantity}
      ${"new storage doesn't exist"}          | ${tablesInLocal}                            | ${{ quantity: 5, storage: "inconnu" }}  | ${StorageNotFound}
      ${"gear is already in the new storage"} | ${tablesInLocal}                            | ${{ quantity: 5, storage: CAVE.slug }}  | ${GearAlreadyStored}
    `("when $reason", ({ identifier, form, error }) => {
      it("should reject the update and keep the inventory as is", async () => {
        await expect(
          async () => await inventoryManager.update(identifier, form),
        ).rejects.toThrow(error);
        expect(inventoryRepository.savedRecords).toEqual(records);
      });
    });
  });

  describe("Remove a record", () => {
    describe("when the gear is stored in several locations", () => {
      it("should remove only the record of the given location", async () => {
        const inventoryRepository = new InMemoryInventoryRecords([
          TABLES_IN_LOCAL,
          TABLES_IN_CAVE,
          MARTEAUX_IN_LOCAL,
        ]);
        const inventoryManager = new InventoryManager(
          inventoryRepository,
          gears,
          storages,
        );
        await inventoryManager.remove({
          gearId: TABLE.id,
          storage: LOCAL.slug,
        });
        expect(inventoryRepository.savedRecords).toEqual([
          TABLES_IN_CAVE,
          MARTEAUX_IN_LOCAL,
        ]);
      });
    });
  });

  describe("Retrieve inventory grouped records", () => {
    const tableRecords = [
      { quantity: 3, gear: TABLE, storage: LOCAL, updatedAt: LAST_YEAR },
      { quantity: 20, gear: TABLE, storage: CAVE, updatedAt: LAST_YEAR },
      {
        quantity: 7,
        gear: TABLE,
        storage: CONTENEUR,
        updatedAt: LAST_YEAR,
      },
    ];
    const ponceuseRecords = [
      {
        quantity: 3,
        gear: PONCEUSE,
        storage: LOCAL,
        updatedAt: LAST_YEAR,
      },
    ];
    const marteauRecords = [
      {
        quantity: 5,
        gear: MARTEAU,
        storage: LOCAL,
        updatedAt: LAST_YEAR,
      },
      {
        quantity: 15,
        gear: MARTEAU,
        storage: CONTENEUR,
        updatedAt: LAST_YEAR,
      },
    ];
    const records = [...tableRecords, ...marteauRecords, ...ponceuseRecords];
    const inventoryRepository = new InMemoryInventoryRecords(records);
    const inventoryManager = new InventoryManager(
      inventoryRepository,
      gears,
      storages,
    );
    describe("When searching all grouped records", () => {
      it("should return all grouped records with the sum of quantities", async () => {
        const records = await inventoryManager.search({});
        expect(records).toHaveLength(3);
        expect(records).toContainEqual({
          quantity: 30,
          totalQuantity: 30,
          gear: TABLE,
          records: tableRecords.map(toLiteRecord),
        });
        expect(records).toContainEqual({
          quantity: 3,
          totalQuantity: 3,
          gear: PONCEUSE,
          records: ponceuseRecords.map(toLiteRecord),
        });
        expect(records).toContainEqual({
          quantity: 20,
          totalQuantity: 20,
          gear: MARTEAU,
          records: marteauRecords.map(toLiteRecord),
        });
      });
    });
    describe.each`
      search        | searchCategory | searchOwner  | searchPonctualUsage | searchStorage     | expectedGroupedRecords
      ${TABLE.name} | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}      | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }]}
      ${"A"}        | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}      | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }, { quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }]}
      ${"Unknown"}  | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}      | ${[]}
      ${"Br"}       | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}      | ${[{ quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord) }]}
      ${undefined}  | ${"MobIli"}    | ${undefined} | ${undefined}        | ${undefined}      | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }]}
      ${"A"}        | ${"BricO"}     | ${undefined} | ${undefined}        | ${undefined}      | ${[{ quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }]}
      ${undefined}  | ${undefined}   | ${"mAt"}     | ${undefined}        | ${undefined}      | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }, { quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord) }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${true}             | ${undefined}      | ${[{ quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord) }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${undefined}        | ${LOCAL.slug}     | ${[{ quantity: 3, totalQuantity: 30, gear: TABLE, records: [toLiteRecord(tableRecords[0])] }, { quantity: 5, totalQuantity: 20, gear: MARTEAU, records: [toLiteRecord(marteauRecords[0])] }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: [toLiteRecord(ponceuseRecords[0])] }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${true}             | ${CONTENEUR.slug} | ${[{ quantity: 15, totalQuantity: 20, gear: MARTEAU, records: [toLiteRecord(marteauRecords[1])] }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${undefined}        | ${CONTENEUR.slug} | ${[{ quantity: 7, totalQuantity: 30, gear: TABLE, records: [toLiteRecord(tableRecords[2])] }, { quantity: 15, totalQuantity: 20, gear: MARTEAU, records: [toLiteRecord(marteauRecords[1])] }]}
    `(
      'When looking for "$search" in $searchCategory category with $searchOwner owner with ponctual usage: $searchPonctualUsage and storage location: $searchStorage',
      ({
        search,
        searchCategory,
        searchOwner,
        searchPonctualUsage,
        searchStorage,
        expectedGroupedRecords,
      }) => {
        it("should return all grouped records matching the gear", async () => {
          const records = await inventoryManager.search({
            search,
            category: searchCategory,
            owner: searchOwner,
            ponctualUsage: searchPonctualUsage,
            storage: searchStorage,
          });
          expect(records).toHaveLength(expectedGroupedRecords.length);
          expect(records).toEqual(expectedGroupedRecords);
        });
      },
    );
  });
  describe("Search a catalog gear missing from the inventory", () => {
    const inventoryManager = new InventoryManager(
      new InMemoryInventoryRecords([TABLES_IN_LOCAL]),
      new InMemoryCatalogGears([TABLE, SCIE]),
      storages,
    );
    const scieWithoutStock = {
      gear: SCIE,
      quantity: 0,
      totalQuantity: 0,
      records: [],
    };

    describe("when searching without any filter", () => {
      it("should list it without stock", async () => {
        const groupedRecords = await inventoryManager.search();
        expect(groupedRecords).toHaveLength(2);
        expect(groupedRecords).toContainEqual(scieWithoutStock);
      });
    });

    describe("when searching with a filter matching the gear", () => {
      it("should list it without stock", async () => {
        const groupedRecords = await inventoryManager.search({
          search: "Scie",
        });
        expect(groupedRecords).toEqual([scieWithoutStock]);
      });
    });

    describe("when searching the gears of a storage location", () => {
      it("should not list it", async () => {
        const groupedRecords = await inventoryManager.search({
          storage: LOCAL.slug,
        });
        expect(groupedRecords.map(({ gear }) => gear)).toEqual([TABLE]);
      });
    });
  });

  describe("Retrieve quantities of a gear stored in several locations", () => {
    const inventoryManager = new InventoryManager(
      new InMemoryInventoryRecords([TABLES_IN_LOCAL, TABLES_IN_CAVE]),
      gears,
      storages,
    );
    describe("When searching by storage location", () => {
      it("should distinguish the quantity stored there from the total one", async () => {
        const [tables] = await inventoryManager.search({ storage: LOCAL.slug });
        expect(tables.quantity).toBe(3);
        expect(tables.totalQuantity).toBe(23);
      });
    });
  });
});
