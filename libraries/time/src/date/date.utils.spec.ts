import { describe, expect, it } from "vitest";
import { OverDate } from "./date.js";
import { today } from "./date.utils.js";

describe("today", () => {
  it("should return the current day at midnight in Paris timezone", () => {
    const result = today();
    const asOverDate = OverDate.from(result);

    expect(asOverDate.hour).toBe(0);
    expect(asOverDate.minute).toBe(0);
    expect(asOverDate.dateString).toBe(OverDate.from(new Date()).dateString);
  });
});
