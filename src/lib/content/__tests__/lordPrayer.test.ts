import { describe, expect, it } from "bun:test";
import { lordsPrayerLines } from "../lordPrayer";
import { BCP1662_OFFICE_TEXT } from "../vendor/bcp1662";
import { BCP1662IE_OFFICES } from "../vendor/bcp1662ie";
import { BCP1962_OFFICE_TEXT } from "../vendor/bcp1962";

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
});
