import { describe, expect, it } from "bun:test";
import { controlChoices, rowModified } from "../railMarks";

describe("rail marks", () => {
  it("maps section controls to the slots they write", () => {
    expect(controlChoices({ kind: "section", sectionKey: "lessons" })).toEqual([
      "readings",
    ]);
    expect(controlChoices({ kind: "section", sectionKey: "psalms" })).toEqual([
      "psalmChoice",
    ]);
    expect(
      controlChoices({ kind: "section", sectionKey: "suffrages-b" }),
    ).toEqual(["suffrages"]);
  });

  it("maps menus and canticles to their own slots", () => {
    expect(controlChoices({ kind: "menu", menu: "collect" })).toEqual([
      "collectMenu",
    ]);
    expect(
      controlChoices({ kind: "canticle", slot: 2, caption: "Second" }),
    ).toEqual(["canticle2"]);
    expect(controlChoices({ kind: "psalm-cycle" })).toEqual(["psalmCycle"]);
  });

  it("marks a row modified only when one of its slots is stored", () => {
    const controls = [
      { kind: "canticle", slot: 1, caption: "First" } as const,
      { kind: "menu", menu: "psalm" } as const,
    ];
    expect(rowModified(controls, {})).toBe(false);
    expect(rowModified(controls, { canticle1: 7 })).toBe(true);
    expect(rowModified(controls, { psalmMenu: "psalm-2" })).toBe(true);
    // a slot nobody on this row writes does not mark it
    expect(rowModified(controls, { opening: "Advent" })).toBe(false);
  });
});
