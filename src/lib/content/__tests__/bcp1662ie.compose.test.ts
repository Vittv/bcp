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
      .find((n) => n.kind === "text" && n.choiceId === "suggested");
    expect(collectText?.kind === "text" ? collectText.text : "").toBe(
      collect?.text ?? "",
    );
  });

  it("keeps the Athanasian Creed suggested on IE Matins at Christmas", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 12, day: 25 },
      "morning",
    );
    const creeds = doc.sections
      .find((s) => s.key === "creed")
      ?.nodes.flatMap((n) =>
        n.kind === "creed" ? [{ id: n.id, suggested: n.suggested }] : [],
      );
    expect(creeds).toEqual([
      { id: "apostles", suggested: false },
      { id: "athanasian", suggested: true },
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

  it("splits the IE Lord's Prayer into petitions in both sections", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const texts = (key: string) =>
      (doc.sections.find((s) => s.key === key)?.nodes ?? []).flatMap((n) =>
        n.kind === "text" ? [n.text] : [],
      );
    const openLines = lordsPrayerLines(
      BCP1662IE_OFFICES.common.lords_prayer_opening ?? "",
    );
    const prayerLines = lordsPrayerLines(
      BCP1662IE_OFFICES.common.lords_prayer ?? "",
    );
    expect(openLines.length).toBeGreaterThan(1);
    expect(prayerLines.length).toBeGreaterThan(1);
    for (const line of openLines) expect(texts("opening")).toContain(line);
    for (const line of prayerLines) expect(texts("prayers")).toContain(line);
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

  it("prints the IE Gloria Patri after the appointed psalms", async () => {
    const doc = await composeBcp1662ieOfficeForDate(
      { year: 2026, month: 11, day: 17 },
      "morning",
    );
    const nodes = doc.sections.find((s) => s.key === "psalms")?.nodes ?? [];
    expect(nodes.some((n) => n.kind === "psalm")).toBe(true);
    expect(
      nodes.some(
        (n) =>
          n.kind === "text" && n.text === BCP1662IE_OFFICES.common.gloria_patri,
      ),
    ).toBe(true);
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
      "The Deprecation",
      "The Supplication",
      "The Lord's Prayer",
      "The Collects and Versicles",
      "A Prayer of Saint Chrysostom",
      "The Grace",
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
    expect(occasional.some((p) => p.group === "Thanksgivings")).toBe(true);
    const grace = nodes.findIndex(
      (n) => n.kind === "heading" && n.text === "The Grace",
    );
    expect(nodes.findIndex((n) => n.kind === "occasional")).toBeLessThan(grace);
  });
});
