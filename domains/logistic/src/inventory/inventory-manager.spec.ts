import { beforeEach, describe, expect, it } from "vitest";
import { CatalogCategory } from "../catalog/category/category";
import { CatalogGear } from "../catalog/gear/gear";
import { InMemoryCatalogGears } from "../catalog/gear/gears.inmemory";
import { GearNotFound, NotEnoughQuantity } from "../logistic.error";
import { InventoryRecord, toLiteRecord } from "./inventory";
import { InventoryManager } from "./inventory-manager";
import { InMemoryInventoryRecords } from "./inventory-records.inmemory";
import {
  GearAlreadyStored,
  InventoryRecordNotFound,
  StorageRequired,
} from "./inventory.error";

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

const LAST_YEAR = new Date("2025-05-12");
const THIS_YEAR = new Date("2026-04-20");

const TABLES_IN_LOCAL: InventoryRecord = {
  quantity: 3,
  gear: TABLE,
  storage: "Local",
  comment: "Très usées",
  updatedAt: LAST_YEAR,
};

const TABLES_IN_CAVE: InventoryRecord = {
  quantity: 20,
  gear: TABLE,
  storage: "Cave du E",
  updatedAt: THIS_YEAR,
};

const MARTEAUX_IN_LOCAL: InventoryRecord = {
  quantity: 5,
  gear: MARTEAU,
  storage: "Local",
  updatedAt: LAST_YEAR,
};

const gears = new InMemoryCatalogGears([TABLE, MARTEAU, PONCEUSE]);

describe("Inventory Manager", () => {
  describe("Add a record", () => {
    let inventoryRepository: InMemoryInventoryRecords;
    let inventoryManager: InventoryManager;
    beforeEach(() => {
      inventoryRepository = new InMemoryInventoryRecords([TABLES_IN_LOCAL]);
      inventoryManager = new InventoryManager(inventoryRepository, gears);
    });

    describe.each`
      situation                                  | gear       | storage
      ${"a gear missing from the inventory"}     | ${MARTEAU} | ${"Local"}
      ${"an inventoried gear in a new location"} | ${TABLE}   | ${"Cave du E"}
    `("when adding $situation", ({ gear, storage }) => {
      const form = { quantity: 5, storage, comment: "Pool des assos" };
      let addedRecord: InventoryRecord;
      beforeEach(async () => {
        addedRecord = await inventoryManager.add(gear.id, form);
      });
      it("should link the record to the gear", () => {
        expect(addedRecord).toMatchObject({ ...form, gear });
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

    describe("when storage is surrounded by spaces", () => {
      it("should save the storage without them", async () => {
        const form = { quantity: 5, storage: "  Cave du E " };
        const { storage } = await inventoryManager.add(TABLE.id, form);
        expect(storage).toBe("Cave du E");
      });
    });

    describe("when the gear doesn't exist in the catalog", () => {
      it("should indicate that the gear doesn't exist and keep the inventory as is", async () => {
        const form = { quantity: 5, storage: "Local" };
        await expect(
          async () => await inventoryManager.add(404, form),
        ).rejects.toThrow(GearNotFound);
        expect(inventoryRepository.savedRecords).toEqual([TABLES_IN_LOCAL]);
      });
    });

    describe.each`
      reason                                            | quantity | storage        | error
      ${"quantity is zero"}                             | ${0}     | ${"Cave du E"} | ${NotEnoughQuantity}
      ${"quantity is negative"}                         | ${-1}    | ${"Cave du E"} | ${NotEnoughQuantity}
      ${"storage is blank"}                             | ${5}     | ${"  "}        | ${StorageRequired}
      ${"gear is already stored there"}                 | ${5}     | ${"Local"}     | ${GearAlreadyStored}
      ${"gear is already stored in a similar location"} | ${5}     | ${"lOcal "}    | ${GearAlreadyStored}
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
    const tablesInLocal = { gearId: TABLE.id, storage: "Local" };
    let inventoryRepository: InMemoryInventoryRecords;
    let inventoryManager: InventoryManager;
    beforeEach(() => {
      inventoryRepository = new InMemoryInventoryRecords(records);
      inventoryManager = new InventoryManager(inventoryRepository, gears);
    });

    describe.each`
      change                       | form
      ${"the quantity"}            | ${{ quantity: 12, storage: "Local", comment: "Très usées" }}
      ${"the comment"}             | ${{ quantity: 3, storage: "Local", comment: "Réparées" }}
      ${"the storage"}             | ${{ quantity: 3, storage: "Conteneur H", comment: "Très usées" }}
      ${"only the storage casing"} | ${{ quantity: 3, storage: "LOCAL", comment: "Très usées" }}
    `("when changing $change", ({ form }) => {
      let updatedRecord: InventoryRecord;
      beforeEach(async () => {
        updatedRecord = await inventoryManager.update(tablesInLocal, form);
      });
      it("should apply the change on the same gear", () => {
        expect(updatedRecord).toMatchObject({ ...form, gear: TABLE });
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
        const form = { quantity: 3, storage: "Local" };
        const { comment } = await inventoryManager.update(tablesInLocal, form);
        expect(comment).toBeUndefined();
      });
    });

    describe.each`
      reason                                  | identifier                                  | form                                     | error
      ${"gear isn't stored there"}            | ${{ gearId: TABLE.id, storage: "Inconnu" }} | ${{ quantity: 5, storage: "Local" }}     | ${InventoryRecordNotFound}
      ${"quantity is zero"}                   | ${tablesInLocal}                            | ${{ quantity: 0, storage: "Local" }}     | ${NotEnoughQuantity}
      ${"storage is blank"}                   | ${tablesInLocal}                            | ${{ quantity: 5, storage: " " }}         | ${StorageRequired}
      ${"gear is already in the new storage"} | ${tablesInLocal}                            | ${{ quantity: 5, storage: "cave du e" }} | ${GearAlreadyStored}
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
        );
        await inventoryManager.remove({ gearId: TABLE.id, storage: "Local" });
        expect(inventoryRepository.savedRecords).toEqual([
          TABLES_IN_CAVE,
          MARTEAUX_IN_LOCAL,
        ]);
      });
    });
  });

  describe("Retrieve inventory grouped records", () => {
    const tableRecords = [
      { quantity: 3, gear: TABLE, storage: "Local", updatedAt: LAST_YEAR },
      { quantity: 20, gear: TABLE, storage: "Cave du E", updatedAt: LAST_YEAR },
      {
        quantity: 7,
        gear: TABLE,
        storage: "Conteneur H",
        updatedAt: LAST_YEAR,
      },
    ];
    const ponceuseRecords = [
      {
        quantity: 3,
        gear: PONCEUSE,
        storage: "Local",
        updatedAt: LAST_YEAR,
      },
    ];
    const marteauRecords = [
      {
        quantity: 5,
        gear: MARTEAU,
        storage: "Local",
        updatedAt: LAST_YEAR,
      },
      {
        quantity: 15,
        gear: MARTEAU,
        storage: "Conteneur H",
        updatedAt: LAST_YEAR,
      },
    ];
    const records = [...tableRecords, ...marteauRecords, ...ponceuseRecords];
    const inventoryRepository = new InMemoryInventoryRecords(records);
    const inventoryManager = new InventoryManager(inventoryRepository, gears);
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
      search        | searchCategory | searchOwner  | searchPonctualUsage | searchStorage    | expectedGroupedRecords
      ${TABLE.name} | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}     | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }]}
      ${"A"}        | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}     | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }, { quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }]}
      ${"Unknown"}  | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}     | ${[]}
      ${"Br"}       | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}     | ${[{ quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord) }]}
      ${undefined}  | ${"MobIli"}    | ${undefined} | ${undefined}        | ${undefined}     | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }]}
      ${"A"}        | ${"BricO"}     | ${undefined} | ${undefined}        | ${undefined}     | ${[{ quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }]}
      ${undefined}  | ${undefined}   | ${"mAt"}     | ${undefined}        | ${undefined}     | ${[{ quantity: 30, totalQuantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord) }, { quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord) }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${true}             | ${undefined}     | ${[{ quantity: 20, totalQuantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord) }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord) }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${undefined}        | ${"LocAl"}       | ${[{ quantity: 3, totalQuantity: 30, gear: TABLE, records: [toLiteRecord(tableRecords[0])] }, { quantity: 5, totalQuantity: 20, gear: MARTEAU, records: [toLiteRecord(marteauRecords[0])] }, { quantity: 3, totalQuantity: 3, gear: PONCEUSE, records: [toLiteRecord(ponceuseRecords[0])] }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${true}             | ${"conteneur h"} | ${[{ quantity: 15, totalQuantity: 20, gear: MARTEAU, records: [toLiteRecord(marteauRecords[1])] }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${undefined}        | ${"Conteneur H"} | ${[{ quantity: 7, totalQuantity: 30, gear: TABLE, records: [toLiteRecord(tableRecords[2])] }, { quantity: 15, totalQuantity: 20, gear: MARTEAU, records: [toLiteRecord(marteauRecords[1])] }]}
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
          storage: "Local",
        });
        expect(groupedRecords.map(({ gear }) => gear)).toEqual([TABLE]);
      });
    });
  });

  describe("Retrieve quantities of a gear stored in several locations", () => {
    const inventoryManager = new InventoryManager(
      new InMemoryInventoryRecords([TABLES_IN_LOCAL, TABLES_IN_CAVE]),
      gears,
    );
    describe("When searching by storage location", () => {
      it("should distinguish the quantity stored there from the total one", async () => {
        const [tables] = await inventoryManager.search({ storage: "Local" });
        expect(tables.quantity).toBe(3);
        expect(tables.totalQuantity).toBe(23);
      });
    });
  });
  describe("Retrieve inventory records storages", () => {
    const records = [
      { quantity: 3, gear: TABLE, storage: "Local", updatedAt: LAST_YEAR },
      { quantity: 20, gear: TABLE, storage: "Cave du E", updatedAt: LAST_YEAR },
      {
        quantity: 7,
        gear: TABLE,
        storage: "Conteneur H",
        updatedAt: LAST_YEAR,
      },
      {
        quantity: 3,
        gear: PONCEUSE,
        storage: "Local",
        updatedAt: LAST_YEAR,
      },
      {
        quantity: 5,
        gear: MARTEAU,
        storage: "Local",
        updatedAt: LAST_YEAR,
      },
      {
        quantity: 15,
        gear: MARTEAU,
        storage: "Conteneur H",
        updatedAt: LAST_YEAR,
      },
    ];
    const inventoryRepository = new InMemoryInventoryRecords(records);
    const inventoryManager = new InventoryManager(inventoryRepository, gears);
    describe("When searching storage locations", () => {
      it("should return all storages", async () => {
        const res = await inventoryManager.getStoragesHavingGear();
        expect(res).toHaveLength(3);
        expect(res).toEqual(["Local", "Cave du E", "Conteneur H"]);
      });
    });
  });
});
