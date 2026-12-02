import { describe, expect, it } from "bun:test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import canticles from "../vendor/bcp1662ie/office-text/canticles.min.json";
import fixedCollects from "../vendor/bcp1662ie/office-text/collects.min.json";
import collects from "../vendor/bcp1662ie/office-text/collects-proper.min.json";
import litany from "../vendor/bcp1662ie/office-text/litany.min.json";
import offices from "../vendor/bcp1662ie/office-text/offices.min.json";
import prayers from "../vendor/bcp1662ie/office-text/prayers-thanksgivings.min.json";
import psalter from "../vendor/bcp1662ie/psalter.min.json";
import cycle from "../vendor/bcp1662ie/psalter-cycle.min.json";

const creditLine =
  "From The 1662 Book of Common Prayer: International Edition (IVP Academic, 2021). All rights to new material and updated language reserved.";
const productLink = "https://www.ivpress.com/the-1662-book-of-common-prayer";

describe("bcp1662ie vendor data", () => {
  it("marks every table as IE and keeps the notice beside it", async () => {
    for (const table of [
      offices,
      canticles,
      collects,
      fixedCollects,
      litany,
      prayers,
      psalter,
      cycle,
    ]) {
      expect(table.meta.edition).toBe("1662ie");
      expect(table.meta.title.length).toBeGreaterThan(0);
      expect(table.meta.source.length).toBeGreaterThan(0);
      if (table !== cycle) {
        expect(table.meta.source).toContain("ie.dailyoffice1662.com");
      }
      expect(table.meta.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    const root = path.join(import.meta.dir, "..", "vendor", "bcp1662ie");
    const readme = await readFile(path.join(root, "README.md"), "utf8");
    expect(readme).toContain("LICENSE NOTICE");
    expect(readme).toContain("not covered by the repository MIT license");
    const officeReadme = await readFile(
      path.join(root, "office-text", "README.md"),
      "utf8",
    );
    expect(officeReadme).toContain("LICENSE NOTICE");
  });

  it("carries the IE wording rather than the historical 1662 wording", () => {
    expect(offices.common.lords_prayer).toContain(
      "Our Father, who art in heaven",
    );
    expect(offices.common.lords_prayer).not.toContain("which art in heaven");
    expect(offices.common.exhortation).toContain("cloak them");
    expect(offices.common.apostles_creed).toContain("catholic church");
  });

  it("loads the fixed texts and the vendored canticles", () => {
    expect(offices.offices.map((o) => o.id)).toEqual(["morning", "evening"]);
    expect(canticles.canticles.map((c) => c.id)).toEqual([
      "te-deum",
      "benedicite",
      "benedictus",
      "jubilate",
      "magnificat",
      "nunc-dimittis",
      "cantate-domino",
      "deus-misereatur",
    ]);
    for (const office of offices.offices) {
      for (const id of [
        ...office.canticles.afterFirst,
        ...office.canticles.afterSecond,
      ]) {
        expect(canticles.canticles.some((c) => c.id === id)).toBe(true);
      }
    }
  });

  it("keeps proper collects unique by name and date", () => {
    const keys = collects.collects.map((c) => `${c.name}|${c.date}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(collects.collects.length).toBeGreaterThan(200);
    expect(fixedCollects.collects.map((c) => c.id)).toContain("evening-peace");
    expect(prayers.thanksgivings.map((p) => p.id)).toContain(
      "general-thanksgiving",
    );
  });

  it("covers all 150 psalms with contiguous verses", () => {
    const numbers = Object.keys(psalter)
      .filter((key) => /^\d+$/.test(key))
      .map(Number)
      .sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: 150 }, (_, i) => i + 1));
    const psalms = Object.values(psalter).filter(
      (value): value is (typeof psalter)["1"] => "parts" in value,
    );
    for (const psalm of psalms) {
      const verses = psalm.parts[0].verses;
      const verseNumbers = Object.keys(verses)
        .map(Number)
        .sort((a, b) => a - b);
      expect(verseNumbers).toEqual(
        Array.from({ length: verseNumbers.length }, (_, i) => i + 1),
      );
    }
    expect(Object.keys(psalter["119"].parts[0].verses).length).toBe(176);
    expect(Object.keys(cycle.days).length).toBe(30);
  });

  it("stores the litany for the IE litany office", async () => {
    expect(litany.lines.length).toBeGreaterThan(50);
    expect(litany.meta.caveats.join(" ")).toContain(
      "surfaces it as the IE Litany",
    );
    const notices = await readFile(
      path.join(
        import.meta.dir,
        "..",
        "..",
        "..",
        "..",
        "public",
        "licenses",
        "THIRD-PARTY-NOTICES.txt",
      ),
      "utf8",
    );
    expect(notices).toContain(creditLine);
    expect(notices).toContain(productLink);
  });
});
