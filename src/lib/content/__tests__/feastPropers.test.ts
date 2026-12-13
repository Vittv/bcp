import { describe, expect, it } from "bun:test";
import { allFeasts } from "../../calendar/feastsByTradition";
import { flattenPsalms, flattenReadings } from "../feast";
import { feastDayFor } from "../feastPropers";

const andrew = (tradition: "tec" | "coe" | "acc") => {
  const feast = allFeasts(tradition).find(
    (f) => f.canonical === "st-andrew" && f.month === 11 && f.day === 30,
  );
  if (!feast) throw new Error(`missing Saint Andrew for ${tradition}`);
  return feast;
};

describe("single-feast liturgy by church", () => {
  it("gives each church its own collect for a shared feast", () => {
    const tec = feastDayFor(andrew("tec"), "1979");
    const coe = feastDayFor(andrew("coe"), "1662");
    const acc = feastDayFor(andrew("acc"), "1962");
    expect(tec.collect?.title).toBe("Saint Andrew");
    expect(coe.collect?.title).toBe("St. Andrew");
    expect(acc.collect?.title).toContain("SAINT ANDREW");
    expect(
      new Set([tec.collect?.text, coe.collect?.text, acc.collect?.text]).size,
    ).toBe(3);
  });

  it("uses each church's own psalms and lessons", () => {
    expect(flattenPsalms(feastDayFor(andrew("tec"), "1979"))).toEqual([
      "34",
      "96",
      "100",
    ]);
    expect(flattenReadings(feastDayFor(andrew("tec"), "1979"))).toHaveLength(4);
    expect(
      flattenReadings(feastDayFor(andrew("coe"), "1662")).length,
    ).toBeGreaterThan(0);
    expect(flattenPsalms(feastDayFor(andrew("acc"), "1962"))).toHaveLength(2);
  });

  it("keeps the 1979 psalms in their morning and evening slots", () => {
    const day = feastDayFor(andrew("tec"), "1979");
    expect(day.psalms.morning.length).toBeGreaterThan(0);
    expect(day.psalms.evening.length).toBeGreaterThan(0);
  });

  it("gives lesser feasts no liturgy sections", () => {
    const lesser = allFeasts("tec").find((f) => f.rank === "lesser");
    if (!lesser) throw new Error("missing lesser feast");
    const day = feastDayFor(lesser, "1979");
    expect(flattenPsalms(day)).toEqual([]);
    expect(flattenReadings(day)).toEqual([]);
    expect(day.collect).toBeUndefined();
  });

  it("falls back to 1662 liturgy when 1962 has no proper", () => {
    const feast = allFeasts("acc").find(
      (f) =>
        f.canonical === "conception-of-mary" && f.month === 12 && f.day === 8,
    );
    if (!feast) throw new Error("missing 1962 Conception of BVM");
    const day = feastDayFor(feast, "1962");
    expect(flattenPsalms(day).length).toBeGreaterThan(0);
    expect(flattenReadings(day).length).toBeGreaterThan(0);
  });
});
