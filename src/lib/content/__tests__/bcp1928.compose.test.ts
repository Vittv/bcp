import { describe, expect, it } from "bun:test";
import { composeBcp1928OfficeForDate } from "../bcp1928";

const at = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
};

describe("bcp1928 office composition", () => {
  it("composes Morning Prayer as a fixed office document", async () => {
    const doc = await composeBcp1928OfficeForDate(at("2026-12-27"), "morning");
    expect(doc.edition).toBe("1928");
    expect(doc.office).toBe("morning");
    expect(doc.officeName).toBe("The Order for Daily Morning Prayer");
    expect(doc.sections.length).toBeGreaterThan(0);
    expect(doc.sections.map((s) => s.key)).toContain("opening");
    expect(doc.sections.map((s) => s.key)).toContain("lessons");
    expect(doc.sections.map((s) => s.key)).toContain("collects");
    const texts = doc.sections
      .flatMap((s) => s.nodes)
      .filter((n) => n.kind === "text")
      .map((n) => n.text);
    expect(texts.some((t) => t.includes("Lord's Prayer"))).toBe(false);
    expect(texts.some((t) => t.includes("Our Father"))).toBe(true);
  });

  it("composes Evening Prayer as a fixed office document", async () => {
    const doc = await composeBcp1928OfficeForDate(at("2026-12-27"), "evening");
    expect(doc.edition).toBe("1928");
    expect(doc.office).toBe("evening");
    expect(doc.officeName).toBe("The Order for Daily Evening Prayer");
    const canticles = doc.sections
      .flatMap((s) => s.nodes)
      .filter((n) => n.kind === "canticle");
    expect(canticles.some((c) => c.id === "magnificat")).toBe(true);
    expect(canticles.some((c) => c.id === "nunc_dimittis")).toBe(true);
  });
});

describe("bcp1928 litany", () => {
  it("composes the litany from vendored lines", async () => {
    const { composeBcp1928Litany } = await import("../bcp1928");
    const doc = composeBcp1928Litany(at("2026-12-27"));
    expect(doc.officeName).toBe("The Litany");
    expect(doc.nodes.length).toBeGreaterThan(0);
  });
});
