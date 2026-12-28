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

const gears = new InMemoryCatalogGears([PONCEUSE, MARTEAU, TABLE]);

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

  describe("Last update of a gear inventory", () => {
    describe.each`
      position   | records
      ${"first"} | ${[TABLES_IN_CAVE, TABLES_IN_LOCAL]}
      ${"last"}  | ${[TABLES_IN_LOCAL, TABLES_IN_CAVE]}
    `(
      "when the most recently updated record comes $position",
      ({ records }) => {
        it("should be the date of this record", async () => {
          const inventoryRepository = new InMemoryInventoryRecords(records);
          const inventoryManager = new InventoryManager(
            inventoryRepository,
            gears,
          );
          const [tables] = await inventoryManager.search();
          expect(tables.updatedAt).toEqual(TABLES_IN_CAVE.updatedAt);
        });
      },
    );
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
          gear: TABLE,
          records: tableRecords.map(toLiteRecord),
          updatedAt: LAST_YEAR,
        });
        expect(records).toContainEqual({
          quantity: 3,
          gear: PONCEUSE,
          records: ponceuseRecords.map(toLiteRecord),
          updatedAt: LAST_YEAR,
        });
        expect(records).toContainEqual({
          quantity: 20,
          gear: MARTEAU,
          records: marteauRecords.map(toLiteRecord),
          updatedAt: LAST_YEAR,
        });
      });
    });
    describe.each`
      search        | searchCategory | searchOwner  | searchPonctualUsage | searchStorage | expectedGroupedRecords
      ${TABLE.name} | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}  | ${[{ quantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord), updatedAt: LAST_YEAR }]}
      ${"A"}        | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}  | ${[{ quantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord), updatedAt: LAST_YEAR }, { quantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord), updatedAt: LAST_YEAR }]}
      ${"Unknown"}  | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}  | ${[]}
      ${"Br"}       | ${undefined}   | ${undefined} | ${undefined}        | ${undefined}  | ${[{ quantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord), updatedAt: LAST_YEAR }, { quantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord), updatedAt: LAST_YEAR }]}
      ${undefined}  | ${"MobIli"}    | ${undefined} | ${undefined}        | ${undefined}  | ${[{ quantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord), updatedAt: LAST_YEAR }]}
      ${"A"}        | ${"BricO"}     | ${undefined} | ${undefined}        | ${undefined}  | ${[{ quantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord), updatedAt: LAST_YEAR }]}
      ${undefined}  | ${undefined}   | ${"mAt"}     | ${undefined}        | ${undefined}  | ${[{ quantity: 30, gear: TABLE, records: tableRecords.map(toLiteRecord), updatedAt: LAST_YEAR }, { quantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord), updatedAt: LAST_YEAR }, { quantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord), updatedAt: LAST_YEAR }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${true}             | ${undefined}  | ${[{ quantity: 20, gear: MARTEAU, records: marteauRecords.map(toLiteRecord), updatedAt: LAST_YEAR }, { quantity: 3, gear: PONCEUSE, records: ponceuseRecords.map(toLiteRecord), updatedAt: LAST_YEAR }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${undefined}        | ${"LocAl"}    | ${[{ quantity: 3, gear: TABLE, records: [toLiteRecord(tableRecords[0])], updatedAt: LAST_YEAR }, { quantity: 5, gear: MARTEAU, records: [toLiteRecord(marteauRecords[0])], updatedAt: LAST_YEAR }, { quantity: 3, gear: PONCEUSE, records: [toLiteRecord(ponceuseRecords[0])], updatedAt: LAST_YEAR }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${true}             | ${"tenEur"}   | ${[{ quantity: 15, gear: MARTEAU, records: [toLiteRecord(marteauRecords[1])], updatedAt: LAST_YEAR }]}
      ${undefined}  | ${undefined}   | ${undefined} | ${undefined}        | ${"h"}        | ${[{ quantity: 7, gear: TABLE, records: [toLiteRecord(tableRecords[2])], updatedAt: LAST_YEAR }, { quantity: 15, gear: MARTEAU, records: [toLiteRecord(marteauRecords[1])], updatedAt: LAST_YEAR }]}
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
  describe("Retrieve inventory records for a dedicated gear", () => {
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
    describe.each`
      gear                          | expectedRecords
      ${MARTEAU}                    | ${[{ quantity: 5, gear: MARTEAU, storage: "Local", updatedAt: LAST_YEAR }, { quantity: 15, gear: MARTEAU, storage: "Conteneur H", updatedAt: LAST_YEAR }]}
      ${TABLE}                      | ${[{ quantity: 3, gear: TABLE, storage: "Local", updatedAt: LAST_YEAR }, { quantity: 20, gear: TABLE, storage: "Cave du E", updatedAt: LAST_YEAR }, { quantity: 7, gear: TABLE, storage: "Conteneur H", updatedAt: LAST_YEAR }]}
      ${{ name: "Unkownn", id: 0 }} | ${[]}
    `(
      "When looking for $gear.name inventory records",
      ({ gear, expectedRecords }) => {
        it(`should return all ${expectedRecords.length} records matching it`, async () => {
          const res = await inventoryManager.getDetails(gear.id);
          expect(res).toHaveLength(expectedRecords.length);
        });
      },
    );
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
