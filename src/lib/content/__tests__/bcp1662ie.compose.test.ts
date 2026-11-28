import { describe, expect, it } from "bun:test";
import {
  composeBcp1662ieLitany,
  composeBcp1662ieOfficeForDate,
  resolveBcp1662ieOfficeForDate,
} from "../bcp1662ie";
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
