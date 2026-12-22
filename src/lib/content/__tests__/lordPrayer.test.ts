import { describe, expect, it } from "bun:test";
import { lordsPrayerLines } from "../lordPrayer";
import { BCP1662_OFFICE_TEXT } from "../vendor/bcp1662";
import { BCP1662IE_OFFICES } from "../vendor/bcp1662ie";
import { BCP1962_OFFICE_TEXT } from "../vendor/bcp1962";
import BCP1979_OFFICES from "../vendor/bcp1979/offices.min.json";

describe("office Lord's Prayer lines", () => {
  it("returns the Lord's Prayer as one inline block", () => {
    const text =
      "Our Father, who art in heaven. Give us this day our daily bread. And lead us not into temptation. For thine is the kingdom. Amen.";
    expect(lordsPrayerLines(text)).toEqual([text]);
  });

  it("keeps every word of each book's text", () => {
    for (const text of [
      BCP1662_OFFICE_TEXT.common.lords_prayer,
      BCP1662IE_OFFICES.common.lords_prayer,
      BCP1962_OFFICE_TEXT.common.lords_prayer,
    ]) {
      if (!text) continue;
      expect(lordsPrayerLines(text).join(" ")).toBe(text);
    }
  });

  it("uses contemporary Lord's Prayer in 1979 contemporary offices only", () => {
    const contemporary = [
      JSON.stringify(BCP1979_OFFICES["morning-rite-two"]),
      JSON.stringify(BCP1979_OFFICES["evening-rite-two"]),
      JSON.stringify(BCP1979_OFFICES.noonday),
      JSON.stringify(BCP1979_OFFICES.compline),
    ];
    const traditional = [
      JSON.stringify(BCP1979_OFFICES["morning-rite-one"]),
      JSON.stringify(BCP1979_OFFICES["evening-rite-one"]),
    ];
    for (const text of contemporary) {
      expect(text).toContain("Our Father in heaven,");
      expect(text).toContain("Save us from the time of trial,");
      expect(text).not.toContain("who art in heaven");
    }
    for (const text of traditional) {
      expect(text).toContain("Our Father, who art in heaven,");
      expect(text).not.toContain("Our Father in heaven,");
    }
  });
});
