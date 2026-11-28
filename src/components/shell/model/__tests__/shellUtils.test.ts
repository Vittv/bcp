import { describe, expect, test } from "bun:test";
import { officeForHour1662, officeForHour1962 } from "../officeForHour";
import { is1662ieOfficeTab, OFFICE_LABEL_1662IE } from "../officeTabUtils";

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
