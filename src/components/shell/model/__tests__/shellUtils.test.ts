import { describe, expect, test } from "bun:test";
import {
  nextOfficeChange,
  officeForHour1662,
  officeForHour1962,
  officeForHourByEdition,
} from "../officeForHour";
import { is1662ieOfficeTab, OFFICE_LABEL_1662IE } from "../officeTabUtils";

describe("office dayparts", () => {
  test("maps each edition to its office of the hour", () => {
    expect(officeForHourByEdition("1979", 13)).toBe("noonday");
    expect(officeForHourByEdition("1662", 13)).toBe("evening");
    expect(officeForHourByEdition("1662ie", 8)).toBe("morning");
    expect(officeForHourByEdition("1962", 22)).toBe("compline");
    expect(officeForHourByEdition("1962", 22, true)).toBe("evening");
  });

  test("counts the minutes to the next change", () => {
    expect(
      nextOfficeChange(new Date(2026, 0, 1, 11, 30), "1979"),
    ).toMatchObject({
      hour: 12,
      minutes: 30,
    });
    expect(
      nextOfficeChange(new Date(2026, 0, 1, 20, 45), "1979"),
    ).toMatchObject({
      hour: 21,
      minutes: 15,
    });
    // a fresh boundary already passed: measure from the next one
    expect(nextOfficeChange(new Date(2026, 0, 1, 12, 0), "1979")).toMatchObject(
      {
        hour: 17,
        minutes: 300,
      },
    );
    // midnight wraps back to morning
    expect(
      nextOfficeChange(new Date(2026, 0, 1, 23, 50), "1979"),
    ).toMatchObject({
      hour: 0,
      minutes: 10,
    });
    // devotions mode keeps only the morning and evening changes
    expect(
      nextOfficeChange(new Date(2026, 0, 1, 13, 0), "1962", true),
    ).toMatchObject({
      hour: 0,
      minutes: 660,
    });
  });
});

describe("IE office tabs", () => {
  test("offers Morning and Evening Prayer and the Litany", () => {
    expect(is1662ieOfficeTab("morning")).toBe(true);
    expect(is1662ieOfficeTab("evening")).toBe(true);
    expect(is1662ieOfficeTab("noonday")).toBe(false);
    expect(is1662ieOfficeTab("compline")).toBe(false);
    expect(is1662ieOfficeTab("litany")).toBe(true);
    expect(OFFICE_LABEL_1662IE).toEqual({
      morning: "Morning",
      evening: "Evening",
      litany: "The Litany",
    });
  });

  test("uses the two-office hour mapping", () => {
    expect(officeForHour1662(13)).toBe("evening");
    expect(officeForHour1662(22)).toBe("evening");
  });
});

describe("officeForHour1962", () => {
  test("uses the full dayparts like the 1979 book", () => {
    expect(officeForHour1962(8)).toBe("morning");
    expect(officeForHour1962(12)).toBe("noonday");
    expect(officeForHour1962(13)).toBe("noonday");
    expect(officeForHour1962(17)).toBe("evening");
    expect(officeForHour1962(21)).toBe("compline");
  });

  test("keeps only morning and evening in devotions mode", () => {
    expect(officeForHour1962(8, true)).toBe("morning");
    expect(officeForHour1962(13, true)).toBe("evening");
    expect(officeForHour1962(22, true)).toBe("evening");
  });
});
