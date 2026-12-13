import { describe, expect, test } from "bun:test";
import { composeOffice } from "../compose";
import type { OfficeCustomization } from "../customization";
import type { OfficeDocument } from "../types";
import { DEFAULT_PREFS } from "../types";

const DATE = { year: 2026, month: 8, day: 14 };

function withCustomization(
  customization: OfficeCustomization | undefined,
  office: Parameters<typeof composeOffice>[1] = "compline",
): OfficeDocument {
  return composeOffice(DATE, office, { ...DEFAULT_PREFS, customization });
}

function psalmNumbers(doc: OfficeDocument): number[] {
  return doc.sections
    .flatMap((section) => section.nodes)
    .flatMap((node) => (node.kind === "psalm" ? [node.passage.psalm] : []));
}

function citations(doc: OfficeDocument): string[] {
  return doc.sections
    .flatMap((section) => section.nodes)
    .flatMap((node) =>
      node.kind === "text" && node.citation ? [node.citation] : [],
    );
}

describe("office menus: defaults and fallbacks", () => {
  test("compline suggests all appointed psalms first", () => {
    const doc = withCustomization(undefined);
    const options = doc.choices.menus?.psalm?.options ?? [];
    expect(options[0]).toMatchObject({ id: "suggested", group: "Suggested" });
    expect(options[0].label).toBe("All 4 psalms");
    expect(psalmNumbers(doc)).toEqual([4, 31, 91, 134]);
  });

  test("a named psalm replaces the appointed set", () => {
    const doc = withCustomization({ psalmMenu: "31" });
    expect(psalmNumbers(doc)).toEqual([31]);
  });

  test("an override that names no printed psalm falls back to the suggestion", () => {
    const doc = withCustomization({ psalmMenu: "not-a-psalm" });
    expect(psalmNumbers(doc)).toEqual([4, 31, 91, 134]);
  });

  test("compline suggests its first reading and honors another", () => {
    const doc = withCustomization(undefined);
    const options = doc.choices.menus?.reading?.options ?? [];
    expect(options[0]).toMatchObject({ id: "suggested", group: "Suggested" });
    expect(citations(doc)).toEqual([options[0].label]);

    const picked = withCustomization({ readingMenu: "Hebrews 13:20-21" });
    expect(citations(picked)).toEqual(["Hebrews 13:20-21"]);
  });

  test("an override that names no printed reading falls back to the suggestion", () => {
    const doc = withCustomization({ readingMenu: "not-a-reading" });
    expect(citations(doc)).toEqual(["Jeremiah 14:9,22"]);
  });

  test("noonday offers the day collect without printing it by default", () => {
    const doc = withCustomization(undefined, "noonday");
    const options = doc.choices.menus?.collect?.options ?? [];
    expect(options.some((option) => option.id === "day")).toBe(true);
    expect(options[0]).toMatchObject({ id: "suggested", group: "Suggested" });
  });
});
