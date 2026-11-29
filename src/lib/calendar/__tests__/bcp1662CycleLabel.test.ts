import { describe, expect, it } from "bun:test";
import { bcp1662CycleLabel, bcp1662ShortCycleLabel } from "../bcp1662";

describe("bcp1662ShortCycleLabel", () => {
  it("shortens the named Sunday without a year count", () => {
    expect(bcp1662ShortCycleLabel({ year: 2026, month: 11, day: 29 })).toBe(
      "Ad 1",
    );
    expect(bcp1662ShortCycleLabel({ year: 2026, month: 11, day: 17 })).toBe(
      "Tr 24",
    );
  });
});

describe("bcp1662CycleLabel", () => {
  it("names Sundays in Advent and through the year", () => {
    expect(bcp1662CycleLabel({ year: 2026, month: 11, day: 29 })).toBe(
      "First Sunday in Advent",
    );
    expect(bcp1662CycleLabel({ year: 2026, month: 11, day: 17 })).toBe(
      "Twenty-fourth Sunday after Trinity",
    );
    expect(bcp1662CycleLabel({ year: 2026, month: 11, day: 15 })).toBe(
      "Twenty-fourth Sunday after Trinity",
    );
  });

  it("names Trinity Sunday itself", () => {
    expect(bcp1662CycleLabel({ year: 2026, month: 5, day: 31 })).toBe(
      "Trinity Sunday",
    );
  });

  it("prints no Year I or II count", () => {
    for (const date of [
      { year: 2026, month: 11, day: 29 },
      { year: 2026, month: 11, day: 17 },
      { year: 2026, month: 12, day: 25 },
      { year: 2027, month: 1, day: 17 },
    ]) {
      expect(bcp1662CycleLabel(date)).not.toMatch(/Year/);
      expect(bcp1662ShortCycleLabel(date)).not.toMatch(/Y\d/);
    }
  });
});
