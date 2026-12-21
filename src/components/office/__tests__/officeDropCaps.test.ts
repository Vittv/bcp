import { describe, expect, it } from "bun:test";
import type { ComposedNode, ComposedSection } from "../../../lib/office/types";
import { dropCapFlags } from "../OfficeView.sections";

const text = (text: string, speaker?: "all" | "people"): ComposedNode => ({
  kind: "text",
  text,
  speaker,
});

const flagsFor = (
  nodes: ComposedNode[],
  key: ComposedSection["key"] = "confession",
) => {
  const section: ComposedSection = { key, heading: null, nodes };
  return dropCapFlags(
    section,
    nodes.map((node, index) => ({ node, index })),
  );
};

const long = (start: string) =>
  `${start} and the rest of the prayer runs on long enough to print a large initial.`;

describe("dropCapFlags", () => {
  it("prints a large initial on the confession and the absolution", () => {
    const flags = flagsFor([
      text(long("Dearly beloved")),
      text(long("Almighty and most merciful Father"), "all"),
      text(long("The Almighty and merciful Lord grant us absolution")),
      text("Amen.", "people"),
    ]);
    expect([...flags.values()].map((flags) => flags.dropCap)).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });

  it("leaves a speaker's text outside the confession unflagged", () => {
    const flags = flagsFor([text(long("Most merciful God"), "all")], "prayers");
    expect(flags.get(0)?.dropCap).toBe(false);
  });

  it("flushes the first psalm under its section rule", () => {
    const psalm: ComposedNode = {
      kind: "psalm",
      passage: { psalm: 23, verses: [] },
      citation: "23",
    };
    const flags = flagsFor([psalm, psalm], "psalms");
    expect([...flags.values()].map((flags) => flags.flushTop)).toEqual([
      true,
      false,
    ]);
  });

  it("flushes the first lesson under its section rule", () => {
    const reading: ComposedNode = {
      kind: "reading",
      lesson: { number: 1, label: "First Lesson", ref: "Genesis 1" },
    };
    const flags = flagsFor([reading, reading], "lessons");
    expect([...flags.values()].map((flags) => flags.flushTop)).toEqual([
      true,
      false,
    ]);
  });

  it("keeps the block gap when text precedes the title", () => {
    const flags = flagsFor(
      [text(long("Our King and Savior")), { kind: "heading", text: "Venite" }],
      "invitatory",
    );
    expect(flags.get(1)?.flushTop).toBe(false);
  });
});
