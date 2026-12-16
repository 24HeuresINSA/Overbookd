import { describe, expect, it } from "vitest";
import {
  checkEditionAccess,
  type EditionIntent,
  type EditionVisitor,
  type RequestedEdition,
} from "./edition-access.js";
import { EditionAccessDenied } from "./edition.error.js";

const nobody = {
  canBrowsePastEditions: false,
  canSeeHiddenEditions: false,
  canCorrect: false,
};
const volunteer: EditionVisitor = nobody;
const vieux: EditionVisitor = { ...nobody, canBrowsePastEditions: true };
const hard: EditionVisitor = { ...vieux, canCorrect: true };
const editionsManager: EditionVisitor = {
  ...vieux,
  canSeeHiddenEditions: true,
};
const admin: EditionVisitor = {
  canBrowsePastEditions: true,
  canSeeHiddenEditions: true,
  canCorrect: true,
};

const current = { id: 53, isReadOnly: false, isHidden: false, isCurrent: true };
const readOnly = {
  id: 52,
  isReadOnly: true,
  isHidden: false,
  isCurrent: false,
};
const unlocked = { ...readOnly, isReadOnly: false };
const hidden = { id: 51, isReadOnly: true, isHidden: true, isCurrent: false };

function access(
  edition: RequestedEdition,
  intent: EditionIntent,
  visitor?: EditionVisitor,
) {
  return () => checkEditionAccess(edition, visitor, intent);
}

describe("Edition access", () => {
  describe("on the current edition", () => {
    it.each([
      ["a visitor", undefined],
      ["a volunteer", volunteer],
    ])("should let %s write", (_, visitor) => {
      expect(access(current, "write", visitor)).not.toThrow();
    });
  });

  describe("on a past edition in read only", () => {
    it.each([
      ["a visitor", undefined],
      ["a vieux", vieux],
      ["a hard", hard],
      ["an admin", admin],
    ])("should let %s read", (_, visitor) => {
      expect(access(readOnly, "read", visitor)).not.toThrow();
    });
    it("should forbid a volunteer to read", () => {
      expect(access(readOnly, "read", volunteer)).toThrow(
        "Tu n'as pas accès aux éditions passées",
      );
    });
    it.each([
      ["a visitor", undefined],
      ["a hard", hard],
      ["an admin", admin],
    ])("should forbid %s to write", (_, visitor) => {
      expect(access(readOnly, "write", visitor)).toThrow(EditionAccessDenied);
    });
  });

  describe("on a past edition unlocked for corrections", () => {
    it.each([
      ["a hard of this edition", hard],
      ["an admin", admin],
    ])("should let %s write", (_, visitor) => {
      expect(access(unlocked, "write", visitor)).not.toThrow();
    });
    it("should forbid a vieux who was not hard that year to write", () => {
      expect(access(unlocked, "write", vieux)).toThrow(
        "Seul·es les admins et les hards de la 52e édition peuvent la corriger",
      );
    });
  });

  describe("on a hidden past edition", () => {
    it.each([
      ["a visitor", undefined],
      ["a vieux", vieux],
    ])("should forbid %s to read", (_, visitor) => {
      expect(access(hidden, "read", visitor)).toThrow(EditionAccessDenied);
    });
    it.each([
      ["an editions manager", editionsManager],
      ["an admin", admin],
    ])("should let %s read", (_, visitor) => {
      expect(access(hidden, "read", visitor)).not.toThrow();
    });
  });
});
