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

describe("edition-prefixed routes", () => {
  test("parses edition prefix on daily office", () => {
    expect(parsePathUrl("/1979/daily-office/morning")).toEqual({
      page: "today",
      tab: "morning",
      edition: "1979",
    });
  });

  test("parses edition prefix on canticle route", () => {
    expect(parsePathUrl("/1979/canticles/te-deum")).toEqual({
      page: "canticles",
      canticle: "te-deum",
      edition: "1979",
    });
  });

  test("parses edition prefix on dated lectionary route", () => {
    expect(parsePathUrl("/1662/lectionary/2026-12-25")).toEqual({
      page: "lectionary",
      lectionaryDate: { year: 2026, month: 12, day: 25 },
      edition: "1662",
    });
  });

  test("keeps legacy unprefixed routes working", () => {
    expect(parsePathUrl("/daily-office/evening", "?date=2026-03-25")).toEqual({
      page: "today",
      tab: "evening",
      date: { year: 2026, month: 3, day: 25 },
    });
    expect(parsePathUrl("/canticles/te-deum")).toEqual({
      page: "canticles",
      canticle: "te-deum",
    });
  });

  test("falls back to query edition when path has no prefix", () => {
    expect(parsePathUrl("/daily-office/morning", "?edition=1928")).toEqual({
      page: "today",
      tab: "morning",
      edition: "1928",
    });
  });

  test("prefers path edition over query edition", () => {
    expect(parsePathUrl("/1979/daily-office/morning", "?edition=1928")).toEqual(
      {
        page: "today",
        tab: "morning",
        edition: "1979",
      },
    );
  });
});

describe("buildPathForState edition prefix", () => {
  test("builds edition-prefixed daily office path", () => {
    expect(
      buildPathForState({ page: "today", tab: "morning", edition: "1979" }),
    ).toEqual({
      pathname: "/1979/daily-office/morning",
      search: "",
    });
  });

  test("builds edition-prefixed canticle path", () => {
    expect(
      buildPathForState({
        page: "canticles",
        canticle: "te-deum",
        edition: "1979",
      }),
    ).toEqual({
      pathname: "/1979/canticles/te-deum",
      search: "",
    });
  });

  test("omits unknown edition prefix", () => {
    expect(
      buildPathForState({ page: "today", tab: "morning", edition: "bogus" }),
    ).toEqual({
      pathname: "/daily-office/morning",
      search: "",
    });
  });

  test("round-trips edition-prefixed routes", () => {
    const cases: Array<Parameters<typeof buildPathForState>[0]> = [
      { page: "today", tab: "evening", edition: "1928" },
      {
        page: "lectionary",
        lectionaryDate: { year: 2026, month: 3, day: 25 },
        edition: "1662",
      },
      { page: "psalms", psalm: 23, edition: "1979" },
      { page: "psalter", psalterDay: 12, edition: "1962" },
      {
        page: "new-testament",
        bible: { abbrev: "1 Cor", chapter: 13 },
        edition: "1662ie",
      },
    ];
    for (const state of cases) {
      const built = buildPathForState(state);
      const parsed = parsePathUrl(built.pathname, built.search);
      // SAFETY: test cases use known UrlPage values; assertion narrows BuildUrlState's string type
      expect(parsed.page).toBe(state.page as typeof parsed.page);
      expect(parsed.edition).toBe(state.edition ?? undefined);
    }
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
