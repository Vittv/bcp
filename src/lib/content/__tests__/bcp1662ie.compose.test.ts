import { describe, expect, it } from "bun:test";
import {
  composeBcp1662ieLitany,
  composeBcp1662ieOfficeForDate,
  resolveBcp1662ieOfficeForDate,
} from "../bcp1662ie";
import { lordsPrayerLines } from "../lordPrayer";
import {
  BCP1662IE_OFFICES,
  getBcp1662ieProperCollectForDate,
  getBcp1662iePsalmPassage,
} from "../vendor/bcp1662ie";

describe("bcp1662ie composition", () => {
  it("reuses the 1662 appointments while resolving an office", async () => {
    const resolved = await resolveBcp1662ieOfficeForDate(
      { year: 2026, month: 1, day: 2 },
      "morning",
    );
    expect(resolved.psalmsSource).toBe("monthly");
    expect(resolved.monthlyPsalms).toEqual(["9", "10", "11"]);
    expect(resolved.lessons.length).toBeGreaterThan(0);
  });

  it("composes an IE document with no historical 1662 wording", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    expect(doc.edition).toBe("1662ie");
    expect(doc.officeName).toBe(
      BCP1662IE_OFFICES.offices.find((o) => o.id === "morning")?.name ?? "",
    );
    const spoken = doc.sections
      .flatMap((s) => s.nodes)
      .flatMap((n) =>
        "text" in n && typeof n.text === "string" ? [n.text] : [],
      )
      .join("\n");
    expect(spoken).toContain("Our Father, who art in heaven");
    expect(spoken).not.toContain("which art in heaven");
    expect(spoken).not.toContain("Our Father, which art");
  });

  it("uses IE psalter, canticle and proper-collect text", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 12, day: 25 },
      "morning",
    );
    const psalmNode = doc.sections
      .flatMap((s) => s.nodes)
      .find((n) => n.kind === "psalm");
    expect(psalmNode?.kind).toBe("psalm");
    if (psalmNode?.kind === "psalm") {
      expect(psalmNode.passages.length).toBeGreaterThan(0);
      const firstRef = psalmNode.passages[0]?.ref ?? "";
      const ieVerse = getBcp1662iePsalmPassage(firstRef)?.verses[0];
      expect(psalmNode.passages[0]?.passage.verses[0]?.text).toBe(
        ieVerse?.text ?? "",
      );
    }
    const canticle = doc.sections
      .flatMap((s) => s.nodes)
      .find((n) => n.kind === "canticle" && n.id === "te-deum");
    expect(canticle?.kind).toBe("canticle");
    if (canticle?.kind === "canticle") {
      expect(canticle.text).toContain("We praise thee, O God");
    }
    const collect = getBcp1662ieProperCollectForDate("2026-12-25");
    expect(collect?.name).toBe("Christmas Day");
    const collectText = doc.sections
      .flatMap((s) => s.nodes)
      .find((n) => n.kind === "text" && n.choiceId === "collect-of-the-day");
    expect(collectText?.kind === "text" ? collectText.text : "").toBe(
      collect?.text ?? "",
    );
  });

  it("keeps the Athanasian Creed suggested on IE Matins at Christmas", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 12, day: 25 },
      "morning",
    );
    const creedSection = doc.sections.find((s) => s.key === "creed");
    expect(creedSection?.heading).toBe("The Creed");
    const creeds = creedSection?.nodes.flatMap((n) =>
      n.kind === "creed" ? [{ id: n.id, suggested: n.suggested }] : [],
    );
    expect(creeds).toEqual([
      { id: "apostles", suggested: false },
      { id: "athanasian", suggested: true },
    ]);
  });

  it("prints the evening collects in sequence, including the third collect", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 12, day: 2 },
      "evening",
    );
    const nodes = doc.sections.find((s) => s.key === "collects")?.nodes ?? [];
    const texts = nodes.flatMap((n) => (n.kind === "text" ? [n] : []));
    expect(texts.filter((n) => n.choiceGroup === "collect")).toHaveLength(3);
    const ofDay = texts.findIndex((n) => n.choiceId === "collect-of-the-day");
    const peace = texts.findIndex((n) =>
      n.text.startsWith("O God, from whom all holy desires"),
    );
    const aid = texts.findIndex((n) =>
      n.text.startsWith("Lighten our darkness"),
    );
    expect(ofDay).toBeLessThan(peace);
    expect(peace).toBeLessThan(aid);
    expect(
      texts
        .filter((n) => n.choiceId !== "collect-of-the-day")
        .map((n) => n.choiceHeading),
    ).toEqual([
      "The Second Collect at Evening Prayer",
      "The Third Collect, for Aid against All Perils",
    ]);
  });

  it("does not duplicate the Circumcision collect on Jan 1 evening", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2027, month: 1, day: 1 },
      "evening",
    );
    const collectNodes = (
      doc.sections.find((s) => s.key === "collects")?.nodes ?? []
    ).flatMap((n) =>
      n.kind === "text" && n.choiceGroup === "collect" ? [n] : [],
    );
    const dayCollects = collectNodes.filter(
      (n) => n.choiceId === "collect-of-the-day",
    );
    expect(dayCollects).toHaveLength(1);
    expect(dayCollects[0]?.choiceRubric).toBe("Circumcision of Christ");
    expect(collectNodes.some((n) => n.choiceId === "holy-day-collect")).toBe(
      false,
    );
    const normalized = collectNodes.map((n) =>
      n.text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim(),
    );
    expect(new Set(normalized).size).toBe(normalized.length);
  });

  it("repeats the first Sunday of Advent collect through Advent", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 12, day: 10 },
      "morning",
    );
    const nodes = doc.sections.find((s) => s.key === "collects")?.nodes ?? [];
    const texts = nodes
      .flatMap((n) => (n.kind === "text" ? [n] : []))
      .filter((n) => n.choiceGroup === "collect");
    const advent1 = getBcp1662ieProperCollectForDate("2026-11-29");
    const day = getBcp1662ieProperCollectForDate("2026-12-10");
    if (!advent1 || !day) throw new Error("missing test fixture");
    expect(texts.map((n) => n.choiceId)).toEqual([
      "collect-of-the-day",
      "advent-collect",
      "morning-peace",
      "morning-grace",
    ]);
    expect(texts[0].text).toBe(day.text);
    expect(texts[1].text).toBe(advent1.text);
  });

  it("titles the morning second and third collects", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 12, day: 2 },
      "morning",
    );
    const nodes = doc.sections.find((s) => s.key === "collects")?.nodes ?? [];
    expect(
      nodes.flatMap((n) =>
        n.kind === "text" && n.choiceId !== "collect-of-the-day"
          ? [n.choiceHeading]
          : [],
      ),
    ).toEqual([
      "The Second Collect, for Peace",
      "The Third Collect, for Grace",
    ]);
  });

  it("prints the suffrages once, after the Lord's Prayer", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const nodes = doc.sections.find((s) => s.key === "prayers")?.nodes ?? [];
    const texts = nodes.flatMap((n) => (n.kind === "text" ? [n.text] : []));
    expect(texts.filter((t) => t.startsWith("O Lord, show thy mercy"))).toEqual(
      ["O Lord, show thy mercy upon us."],
    );
    const prayer = nodes.findIndex(
      (n) => n.kind === "heading" && n.text === "The Lord's Prayer",
    );
    const suffragesHeading = nodes.findIndex(
      (n) => n.kind === "section-heading" && n.text === "Suffrages",
    );
    expect(suffragesHeading).toBeGreaterThan(prayer);
    expect(texts.indexOf("Lord, have mercy upon us.")).toBeLessThan(prayer);
    expect(
      texts.findIndex((t) => t.startsWith("O Lord, show thy mercy")),
    ).toBeGreaterThan(prayer);
  });

  it("renders the IE Lord's Prayer as one inline block in both sections", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const texts = (key: string) =>
      (doc.sections.find((s) => s.key === key)?.nodes ?? []).flatMap((n) =>
        n.kind === "text" ? [n.text] : [],
      );
    const openLines = lordsPrayerLines(
      BCP1662IE_OFFICES.common.lords_prayer ?? "",
    );
    const prayerLines = lordsPrayerLines(
      BCP1662IE_OFFICES.common.lords_prayer_opening ?? "",
    );
    expect(openLines).toHaveLength(1);
    expect(prayerLines).toHaveLength(1);
    for (const line of openLines) expect(texts("opening")).toContain(line);
    for (const line of prayerLines) expect(texts("prayers")).toContain(line);
    expect(texts("opening").join(" ")).toContain("For thine is the kingdom");
    expect(texts("prayers").join(" ")).not.toContain(
      "For thine is the kingdom",
    );
  });

  it("keeps IE opening citations and the Athanasian text verbatim", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const opening = doc.sections.find((s) => s.key === "opening")?.nodes ?? [];
    expect(opening[0]?.kind).toBe("text");
    if (opening[0]?.kind === "text") {
      expect(opening[0].text).not.toContain("Ezekiel 18:27.");
      expect(opening[0].citation).toBe("Ezekiel 18:27.");
    }
    const athanasian = doc.sections
      .find((s) => s.key === "creed")
      ?.nodes.find((n) => n.kind === "creed" && n.id === "athanasian");
    expect(athanasian?.kind).toBe("creed");
    if (athanasian?.kind === "creed") {
      expect(athanasian.text).toBe(
        BCP1662IE_OFFICES.common.athanasian_creed ?? "",
      );
    }
  });

  it("suggests Benedicite on the days the site appoints it", async () => {
    const firstCanticle = async (date: {
      year: number;
      month: number;
      day: number;
    }) => {
      const doc = await composeBcp1662ieOfficeForDate(date, "morning");
      return doc.sections
        .find((s) => s.key === "lessons")
        ?.nodes.find((n) => n.kind === "canticle" && n.suggested);
    };
    for (const date of [
      { year: 2026, month: 11, day: 29 },
      { year: 2026, month: 12, day: 24 },
      { year: 2027, month: 1, day: 24 },
      { year: 2027, month: 2, day: 14 },
      { year: 2027, month: 3, day: 27 },
    ]) {
      expect(await firstCanticle(date)).toMatchObject({ id: "benedicite" });
    }
    for (const date of [
      { year: 2026, month: 11, day: 28 },
      { year: 2026, month: 12, day: 25 },
      { year: 2027, month: 3, day: 28 },
      { year: 2027, month: 5, day: 30 },
    ]) {
      expect(await firstCanticle(date)).toMatchObject({ id: "te-deum" });
    }
  });

  it("prints no appointment notes at the end of an IE office", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 29 },
      "morning",
    );
    expect(doc.notes).toEqual([]);
  });

  it("prints the IE Gloria Patri after each appointed psalm", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const nodes = doc.sections.find((s) => s.key === "psalms")?.nodes ?? [];
    const psalm = nodes.find((n) => n.kind === "psalm");
    const gloria = BCP1662IE_OFFICES.common.gloria_patri;
    expect(psalm?.kind === "psalm" ? psalm.gloriaPatri : undefined).toBe(
      gloria,
    );
    expect(psalm?.kind === "psalm" ? psalm.passages.length : 0).toBeGreaterThan(
      1,
    );
    expect(
      nodes.filter((n) => n.kind === "text" && n.text === gloria),
    ).toHaveLength(0);
  });

  it("prints the IE Gloria Patri after the Venite", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const nodes = doc.sections.find((s) => s.key === "opening")?.nodes ?? [];
    const venite = nodes.findIndex(
      (n) => n.kind === "heading" && n.text === "Venite, exultemus Domino",
    );
    expect(venite).toBeGreaterThanOrEqual(0);
    const veniteNode = nodes[venite];
    expect(veniteNode?.kind === "heading" ? veniteNode.spaced : undefined).toBe(
      true,
    );
    const afterVenite = nodes[venite + 2];
    expect(afterVenite?.kind).toBe("text");
    expect(afterVenite?.kind === "text" ? afterVenite.text : undefined).toBe(
      BCP1662IE_OFFICES.common.gloria_patri,
    );
  });

  it("uses the day's second lesson when the Sunday proper appoints only the first", async () => {
    const date = { year: 2026, month: 11, day: 15 };
    const resolved = await resolveBcp1662ieOfficeForDate(date, "morning");
    expect(resolved.lessons.map((l) => l.ref)).toEqual([
      "Proverbs 13",
      "John 7",
    ]);
    const doc = await composeBcp1662ieOfficeForDate(date, "morning");
    const lessons =
      doc.sections
        .find((s) => s.key === "lessons")
        ?.nodes.flatMap((n) => (n.kind === "lesson" ? [n] : [])) ?? [];
    expect(lessons.map((n) => [n.label, n.ref])).toEqual([
      ["First Lesson", "Proverbs 13"],
      ["Second Lesson", "John 7"],
    ]);
  });

  it("renders the IE confession as one paragraph with unchanged words", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const confession = doc.sections
      .find((s) => s.key === "opening")
      ?.nodes.find(
        (n) =>
          n.kind === "text" &&
          n.text.startsWith("ALMIGHTY and most merciful Father,"),
      );
    expect(confession?.kind).toBe("text");
    if (confession?.kind === "text") {
      expect(confession.text).not.toContain("\n");
      expect(confession.text).toBe(
        BCP1662IE_OFFICES.common.confession.replace(/\s*\n\s*/g, " "),
      );
    }
  });

  it("composes the IE Litany with IE wording and speakers", () => {
    const doc = composeBcp1662ieLitany({ year: 2026, month: 11, day: 25 });
    expect(doc.edition).toBe("1662ie");
    expect(doc.officeName).toBe("The Litany");
    expect(doc.nodes.length).toBeGreaterThan(50);
    expect(
      composeBcp1662ieLitany({ year: 2026, month: 12, day: 21 }).title,
    ).toBe("St. Thomas the Apostle");
    const speakers = new Set(
      doc.nodes.flatMap((n) =>
        n.kind === "text" && n.speaker ? [n.speaker] : [],
      ),
    );
    expect(speakers.has("minister")).toBe(true);
    expect(speakers.has("people")).toBe(true);
    const spoken = doc.nodes
      .flatMap((n) => ("text" in n ? [n.text] : []))
      .join("\n");
    expect(spoken).toContain(
      "O God the Father of heaven, have mercy upon us miserable sinners.",
    );
    expect(spoken).toContain(
      "O God, merciful Father, who despisest not the sighing of a contrite heart",
    );
    const headings = doc.nodes.flatMap((n) =>
      n.kind === "heading" ? [n.text] : [],
    );
    expect(headings).toEqual([
      "The Invocations",
      "The Deprecation",
      "The Supplication",
      "The Lord's Prayer",
      "The Collects and Versicles",
      "A Prayer of Saint Chrysostom",
    ]);
  });

  it("places the IE occasional prayers before the Grace", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "evening",
    );
    const nodes = doc.sections.find((s) => s.key === "closing")?.nodes ?? [];
    const occasional = nodes.flatMap((n) =>
      n.kind === "occasional" ? [{ group: n.group, title: n.title }] : [],
    );
    expect(occasional.some((p) => p.group === "Prayers")).toBe(true);
    // the IE does not present the general thanksgiving in this mission slot
    expect(occasional.some((p) => p.group === "Thanksgivings")).toBe(false);
    const missionHeading = nodes.findIndex(
      (n) =>
        n.kind === "section-heading" &&
        n.text === "Prayers and Intercessions" &&
        n.menu === "mission",
    );
    expect(missionHeading).toBeGreaterThanOrEqual(0);
    expect(missionHeading).toBeLessThan(
      nodes.findIndex((n) => n.kind === "occasional"),
    );
    const grace = nodes.findIndex(
      (n) => n.kind === "text" && n.citation === "2 Corinthians 13:14",
    );
    expect(
      nodes.some(
        (n) => n.kind === "rubric" && n.text === "2 Corinthians 13:14",
      ),
    ).toBe(false);
    expect(nodes.findIndex((n) => n.kind === "occasional")).toBeLessThan(grace);
    expect(occasional.at(-1)?.title).toBe("A Prayer of St. Chrysostom");
    const defaults = nodes.flatMap((n) =>
      n.kind === "occasional" && n.suggested
        ? [
            {
              id: n.id,
              title: n.title,
            },
          ]
        : [],
    );
    expect(defaults.map((p) => p.title)).toEqual([
      "A Prayer for All Those in Civil Authority",
      "A Prayer for the Clergy and People",
      "A Prayer of St. Chrysostom",
    ]);
  });
});
