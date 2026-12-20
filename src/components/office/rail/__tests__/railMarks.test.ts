import { describe, expect, it } from "bun:test";
import type { OfficeChoices } from "../../../../lib/office/types";
import { controlChoices, rowModified } from "../railMarks";

const choices: OfficeChoices = {
  openingSuggested: "Let my prayer be set forth",
  openingGroups: [],
  invitatorySuggested: "venite",
  canticleSuggested: [7, null],
  suffragesSuggested: "a",
  lessonSlots: [
    { key: "first", label: "First Lesson" },
    { key: "second", label: "Second Lesson" },
  ],
};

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

  it("does not mark a stored choice that is still the default", () => {
    const absolution = [{ kind: "section", sectionKey: "confession" } as const];
    expect(rowModified(absolution, { absolution: "us" })).toBe(false);
    expect(rowModified(absolution, { absolution: "you" })).toBe(true);

    const cycle = [{ kind: "psalm-cycle" } as const];
    expect(rowModified(cycle, { psalmCycle: "office" })).toBe(false);
    expect(rowModified(cycle, { psalmCycle: "psalter30" })).toBe(true);
  });

  it("compares dynamic choices against the day's suggestions", () => {
    const invitatory = [{ kind: "section", sectionKey: "invitatory" } as const];
    expect(rowModified(invitatory, { invitatory: "venite" }, choices)).toBe(
      false,
    );
    expect(rowModified(invitatory, { invitatory: "jubilate" }, choices)).toBe(
      true,
    );

    const canticle = [{ kind: "canticle", slot: 1, caption: "First" } as const];
    expect(rowModified(canticle, { canticle1: 7 }, choices)).toBe(false);
    expect(rowModified(canticle, { canticle1: 8 }, choices)).toBe(true);

    const suffrages = [{ kind: "section", sectionKey: "suffrages-a" } as const];
    expect(rowModified(suffrages, { suffrages: "a" }, choices)).toBe(false);
    expect(rowModified(suffrages, { suffrages: "b" }, choices)).toBe(true);

    const opening = [{ kind: "section", sectionKey: "opening" } as const];
    expect(
      rowModified(opening, { opening: "Let my prayer be set forth" }, choices),
    ).toBe(false);
    expect(rowModified(opening, { opening: "Other" }, choices)).toBe(true);
  });

  it("treats keeping every reading as the default", () => {
    const lessons = [{ kind: "section", sectionKey: "lessons" } as const];
    expect(rowModified(lessons, { readings: "12" }, choices)).toBe(false);
    expect(rowModified(lessons, { readings: "1" }, choices)).toBe(true);
  });
});
