import { describe, expect, it } from "bun:test";
import type { CalendarEdition } from "../../calendar/types";
import {
  canticleSourceFor,
  resolveCanticleKeyForEdition,
} from "../canticleSources";

const EDITIONS: CalendarEdition[] = ["1979", "1662", "1662ie", "1962"];

describe("canticle sources", () => {
  it("lists every canticle an edition prints and resolves by key", () => {
    for (const edition of EDITIONS) {
      const source = canticleSourceFor(edition);
      const list = source.list();
      expect(list.length).toBeGreaterThan(0);
      for (const entry of list) {
        expect(source.byKey(entry.key)?.title).toBe(entry.title);
        expect(entry.sections.some((s) => s.verses.length > 0)).toBe(true);
      }
    }
  });

  it("does not print office rubrics as reference content", () => {
    const teDeum = canticleSourceFor("1962").byKey("te-deum");
    const text = [
      teDeum?.title,
      ...(teDeum?.sections.flatMap((s) => s.verses) ?? []),
    ].join("\n");
    expect(text).not.toContain("After the First Lesson");
    const benedicite = canticleSourceFor("1662").byKey("benedicite");
    expect(benedicite?.title).not.toContain("Or this Canticle");
  });

  it("renders each canticle line by line", () => {
    const teDeum = canticleSourceFor("1962").byKey("te-deum");
    expect(teDeum?.sections[0].verses.length).toBeGreaterThan(20);
    for (const edition of EDITIONS) {
      for (const entry of canticleSourceFor(edition).list()) {
        for (const section of entry.sections) {
          expect(section.verses.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("keeps the 1979 rite groupings complete", () => {
    const source = canticleSourceFor("1979");
    const groups = source.groups?.() ?? [];
    expect(groups.map((g) => g.label)).toEqual(["Traditional", "Contemporary"]);
    expect(groups.flatMap((g) => g.keys)).toHaveLength(source.list().length);
  });

  it("resolves canticle keys across editions and url slugs", () => {
    expect(resolveCanticleKeyForEdition("1979", "te-deum")).toBe("7");
    expect(resolveCanticleKeyForEdition("1979", "te_deum")).toBe("7");
    expect(resolveCanticleKeyForEdition("1979", "we-praise-thee")).toBe("7");
    expect(resolveCanticleKeyForEdition("1979", "4")).toBe("4");
    expect(
      canticleSourceFor("1979").byKey(
        resolveCanticleKeyForEdition("1979", "te-deum") ?? "",
      )?.title,
    ).toBe("We Praise Thee");

    expect(resolveCanticleKeyForEdition("1662", "7")).toBe("te-deum");
    expect(resolveCanticleKeyForEdition("1928", "te-deum")).toBe("te_deum");
  });

  it("falls back to the first canticle for unknown keys", () => {
    expect(resolveCanticleKeyForEdition("1979", "nonexistent")).toBe("1");
    expect(resolveCanticleKeyForEdition("1979", undefined)).toBe("1");
  });
});
