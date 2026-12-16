import { describe, expect, it } from "vitest";
import { festivalYearOf } from "./festival-year.js";

describe("Festival year of an edition", () => {
  it("should take the year of its festival dates", () => {
    const eventStart = new Date("2027-05-21T08:00Z");
    expect(festivalYearOf({ id: 52, eventStart })).toBe(2027);
  });
  it("should deduce it from the edition number without dates", () => {
    expect(festivalYearOf({ id: 49, eventStart: null })).toBe(2024);
  });
});
