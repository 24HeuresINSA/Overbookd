import { beforeEach, describe, expect, it } from "vitest";
import {
  ADMIN,
  CAMION,
  CONDUCTEUR,
  CONDUCTEUR_FEN,
  FEN,
  HARD,
  PERSONNE,
  SOFT,
  VIEUX,
  VOITURE,
} from "@overbookd/team-code";
import { Edition, ManageEditions } from "./edition.js";
import { InMemoryEditions } from "./editions.inmemory.js";
import {
  EditionNameTooLong,
  CurrentEditionAlwaysVisible,
  CurrentEditionAlwaysWritable,
  EditionNotFound,
  OrgaWeekAfterEvent,
} from "./edition.error.js";

const fiftyFirst: Edition = {
  id: 51,
  name: null,
  isReadOnly: true,
  isHidden: false,
  eventStart: new Date("2025-05-23T08:00Z"),
  orgaWeekStart: new Date("2025-05-12T08:00Z"),
};
const fiftySecond: Edition = {
  id: 52,
  name: null,
  isReadOnly: false,
  isHidden: false,
  eventStart: new Date("2026-05-22T08:00Z"),
  orgaWeekStart: new Date("2026-05-11T08:00Z"),
};
const fiftyThirdDates = {
  eventStart: new Date("2027-05-21T08:00Z"),
  orgaWeekStart: new Date("2027-05-10T08:00Z"),
};

describe("Manage editions", () => {
  let editions: InMemoryEditions;
  let manageEditions: ManageEditions;

  beforeEach(() => {
    editions = new InMemoryEditions([fiftyFirst, fiftySecond]);
    manageEditions = new ManageEditions(editions);
  });

  describe("when starting the 53rd edition", () => {
    it("should start the 53rd edition with its dates", async () => {
      const started = await manageEditions.startNext(fiftyThirdDates);

      expect(started).toEqual({
        id: 53,
        name: null,
        isReadOnly: false,
        isHidden: false,
        ...fiftyThirdDates,
      });
    });
    it("should make the 53rd edition the current one", async () => {
      await manageEditions.startNext(fiftyThirdDates);

      expect((await editions.latest()).id).toBe(53);
    });
    it("should put the 52nd edition in read only", async () => {
      await manageEditions.startNext(fiftyThirdDates);

      expect(await editions.find(52)).toHaveProperty("isReadOnly", true);
    });
    it("should keep admins as admins and make hards and vieux vieux", async () => {
      await manageEditions.startNext(fiftyThirdDates);

      expect(editions.startedWith).toContainEqual({ from: [ADMIN], to: ADMIN });
      expect(editions.startedWith).toContainEqual({
        from: [HARD, VIEUX],
        to: VIEUX,
      });
    });
    it("should keep hards and vieux in personne to be assigned", async () => {
      await manageEditions.startNext(fiftyThirdDates);

      expect(editions.startedWith).toContainEqual({
        from: [HARD, VIEUX],
        to: PERSONNE,
      });
    });
    it.each([CONDUCTEUR, CONDUCTEUR_FEN, VOITURE, CAMION, FEN])(
      "should keep %s members in their team",
      async (team) => {
        await manageEditions.startNext(fiftyThirdDates);

        expect(editions.startedWith).toContainEqual({ from: [team], to: team });
      },
    );
    it("should not carry over soft volunteers", async () => {
      await manageEditions.startNext(fiftyThirdDates);

      const carriedTeams = editions.startedWith.flatMap(({ from }) => from);
      expect(carriedTeams).not.toContain(SOFT);
    });
  });

  describe("when orga week starts after the event", () => {
    const wrongDates = {
      eventStart: fiftyThirdDates.orgaWeekStart,
      orgaWeekStart: fiftyThirdDates.eventStart,
    };
    it("should prevent starting the edition", async () => {
      await expect(manageEditions.startNext(wrongDates)).rejects.toThrow(
        OrgaWeekAfterEvent,
      );
    });
    it("should prevent rescheduling the current edition", async () => {
      await expect(manageEditions.reschedule(wrongDates)).rejects.toThrow(
        OrgaWeekAfterEvent,
      );
    });
  });

  describe("when rescheduling the current edition", () => {
    it("should change the dates of the 52nd edition", async () => {
      const newDates = {
        eventStart: new Date("2026-05-29T08:00Z"),
        orgaWeekStart: new Date("2026-05-18T08:00Z"),
      };
      await manageEditions.reschedule(newDates);

      expect(await editions.find(52)).toEqual({ ...fiftySecond, ...newDates });
    });
  });

  describe("when an admin wants to fix the 51st edition", () => {
    it("should disable its read only", async () => {
      const edition = await manageEditions.setReadOnly(51, false);

      expect(edition.isReadOnly).toBe(false);
    });
    it("should enable its read only again", async () => {
      await manageEditions.setReadOnly(51, false);
      const edition = await manageEditions.setReadOnly(51, true);

      expect(edition.isReadOnly).toBe(true);
    });
  });

  describe("when an admin wants to lock the current edition", () => {
    it("should prevent it", async () => {
      await expect(manageEditions.setReadOnly(52, true)).rejects.toThrow(
        CurrentEditionAlwaysWritable,
      );
    });
  });

  describe("when an admin wants to hide the 51st edition", () => {
    it("should hide it", async () => {
      const edition = await manageEditions.setHidden(51, true);

      expect(edition.isHidden).toBe(true);
    });
    it("should show it again", async () => {
      await manageEditions.setHidden(51, true);
      const edition = await manageEditions.setHidden(51, false);

      expect(edition.isHidden).toBe(false);
    });
  });

  describe("when an admin wants to hide the current edition", () => {
    it("should prevent it", async () => {
      await expect(manageEditions.setHidden(52, true)).rejects.toThrow(
        CurrentEditionAlwaysVisible,
      );
    });
  });

  describe("when an admin names an edition", () => {
    it("should give the 51st edition a custom name", async () => {
      const edition = await manageEditions.rename(51, "  46 bis ");

      expect(edition.name).toBe("46 bis");
    });
    it("should allow naming the current edition", async () => {
      const edition = await manageEditions.rename(52, "La 52");

      expect(edition.name).toBe("La 52");
    });
    it.each([null, "", "   "])(
      "should remove the custom name with %j",
      async (name) => {
        await manageEditions.rename(51, "46 bis");
        const edition = await manageEditions.rename(51, name);

        expect(edition.name).toBeNull();
      },
    );
    it("should refuse a name longer than 30 characters", async () => {
      await expect(manageEditions.rename(51, "a".repeat(31))).rejects.toThrow(
        EditionNameTooLong,
      );
    });
  });

  describe("when an admin targets an unknown edition", () => {
    it("should indicate the edition does not exist", async () => {
      await expect(manageEditions.setReadOnly(12, false)).rejects.toThrow(
        EditionNotFound,
      );
    });
    it("should not hide it", async () => {
      await expect(manageEditions.setHidden(12, true)).rejects.toThrow(
        EditionNotFound,
      );
    });
  });
});
