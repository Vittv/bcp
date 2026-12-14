import { describe, expect, test } from "bun:test";
import { rollOfficeDate, sameCalendarDay } from "../officeDate";

const dec13 = { year: 2026, month: 12, day: 13 };
const dec14 = { year: 2026, month: 12, day: 14 };

describe("office date", () => {
  test("rolls to the new day when the shown date was the old one", () => {
    expect(rollOfficeDate(dec13, dec13, dec14)).toEqual(dec14);
  });

  test("keeps a date the reader picked", () => {
    const dec12 = { year: 2026, month: 12, day: 12 };
    expect(rollOfficeDate(dec12, dec13, dec14)).toEqual(dec12);
  });

  test("compares calendar days", () => {
    expect(sameCalendarDay(dec13, { ...dec13 })).toBe(true);
    expect(sameCalendarDay(dec13, dec14)).toBe(false);
  });
});
