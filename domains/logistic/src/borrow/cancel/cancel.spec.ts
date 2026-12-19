import { describe, expect, it } from "vitest";
import { karnaBorrow } from "../borrow.fake";
import { InMemoryBorrows } from "./borrow.inmemory";
import { CancelBorrow } from "./cancel";

describe("Cancel borrow", () => {
  describe("when cancelling borrow from KARNA", async () => {
    const borrows = new InMemoryBorrows([karnaBorrow]);
    const cancel = new CancelBorrow(borrows);
    await cancel.apply(karnaBorrow.id);

    it("should remove it from the repository", () => {
      expect(borrows.all).not.toContainEqual(karnaBorrow);
    });
  });
});
