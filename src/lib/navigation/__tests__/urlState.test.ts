import { describe, expect, test } from "bun:test";

import {
  buildPathForState,
  parseBibleRefTail,
  parsePathUrl,
} from "../urlState";

describe("parsePathUrl", () => {
  test("parses daily office tab and date", () => {
    expect(parsePathUrl("/daily-office/evening", "?date=2026-03-25")).toEqual({
      page: "today",
      tab: "evening",
      date: { year: 2026, month: 3, day: 25 },
    });
  });

  test("parses lectionary date from path", () => {
    expect(parsePathUrl("/lectionary/2026-12-25")).toEqual({
      page: "lectionary",
      lectionaryDate: { year: 2026, month: 12, day: 25 },
    });
  });

  test("parses calendar date from path", () => {
    expect(parsePathUrl("/calendar/2026-05-01")).toEqual({
      page: "calendar",
      calendarDate: { year: 2026, month: 5, day: 1 },
    });
  });

  test("parses psalm number", () => {
    expect(parsePathUrl("/psalms/23")).toEqual({ page: "psalms", psalm: 23 });
  });

  test("parses psalter day", () => {
    expect(parsePathUrl("/psalter/12")).toEqual({
      page: "psalter",
      psalterDay: 12,
    });
  });

  test("parses proverb chapter", () => {
    expect(parsePathUrl("/proverbs/5")).toEqual({
      page: "proverbs",
      proverb: 5,
    });
  });

  test("parses holy day slug", () => {
    expect(parsePathUrl("/holy-days/saint-luke")).toEqual({
      page: "saints",
      saint: "saint-luke",
    });
  });

  test("parses lesser feast slug", () => {
    expect(parsePathUrl("/lesser-feasts/aidan")).toEqual({
      page: "lesser-feasts",
      lesserFeast: "aidan",
    });
  });

  test("parses bible chapter ref", () => {
    expect(parsePathUrl("/old-testament/gen1")).toEqual({
      page: "old-testament",
      bible: { abbrev: "gen", chapter: 1 },
    });
    expect(parsePathUrl("/new-testament/1cor13")).toEqual({
      page: "new-testament",
      bible: { abbrev: "1cor", chapter: 13 },
    });
  });
});

describe("buildPathForState", () => {
  test("builds daily office path", () => {
    expect(buildPathForState({ page: "today", tab: "morning" })).toEqual({
      pathname: "/daily-office/morning",
      search: "",
    });
  });

  test("builds lectionary path from lectionaryDate", () => {
    expect(
      buildPathForState({
        page: "lectionary",
        lectionaryDate: { year: 2026, month: 3, day: 25 },
      }),
    ).toEqual({ pathname: "/lectionary/2026-03-25", search: "" });
  });

  test("builds calendar path from calendarDate", () => {
    expect(
      buildPathForState({
        page: "calendar",
        calendarDate: { year: 2026, month: 5, day: 1 },
      }),
    ).toEqual({ pathname: "/calendar/2026-05-01", search: "" });
  });

  test("builds psalm path", () => {
    expect(buildPathForState({ page: "psalms", psalm: 23 })).toEqual({
      pathname: "/psalms/23",
      search: "",
    });
  });

  test("builds bible path", () => {
    expect(
      buildPathForState({
        page: "new-testament",
        bible: { abbrev: "1 Cor", chapter: 13 },
      }),
    ).toEqual({ pathname: "/new-testament/1cor13", search: "" });
  });

  test("does not leak office tab into non-office pages", () => {
    expect(
      buildPathForState({ page: "psalms", psalm: 23, tab: "noonday" }),
    ).toEqual({
      pathname: "/psalms/23",
      search: "",
    });
    expect(buildPathForState({ page: "settings", tab: "evening" })).toEqual({
      pathname: "/settings",
      search: "",
    });
  });
});

describe("parseBibleRefTail", () => {
  test("parses numbered books", () => {
    expect(parseBibleRefTail("1cor13")).toEqual({
      abbrev: "1cor",
      chapter: 13,
    });
  });
});
