import { describe, expect, it } from "bun:test";
import type {
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../content/officeDocument";
import {
  confessionExhortationIndex,
  flushableBlockIndex,
  groupOfficeEntries,
  lastHeaderKeyOf,
  nodeIsSticky,
  officeHighlightRange,
  sectionIsSticky,
} from "../officeSections";
import { officeTokenId } from "../tokens";

const text = (value: string): OfficeDocumentNode => ({
  kind: "text",
  text: value,
});
const rule = (value: string): OfficeDocumentNode => ({
  kind: "section-heading",
  text: value,
});
const isRule = (node: OfficeDocumentNode) => node.kind === "section-heading";
const visible = (section: EditionOfficeSection) =>
  section.nodes.map((node, index) => ({ node, index }));

describe("confession exhortation", () => {
  it("names the first text after the confession rule only", () => {
    expect(
      confessionExhortationIndex([
        rule("Opening Sentences"),
        text("sentence"),
        rule("Confession of Sin"),
        { kind: "rubric", text: "The Officiant says" },
        text("Dearly beloved"),
        text("Most merciful God"),
      ]),
    ).toBe(4);
  });

  it("ignores sections without a confession rule", () => {
    expect(confessionExhortationIndex([rule("The Prayers"), text("x")])).toBe(
      undefined,
    );
  });
});

describe("office section keys", () => {
  it("leaves only the final header unsticky", () => {
    const sections: EditionOfficeSection[] = [
      { key: "opening", heading: "Opening", nodes: [rule("a"), text("x")] },
      { key: "prayers", nodes: [text("y"), rule("b")] },
    ];
    const last = lastHeaderKeyOf(sections, visible, isRule);
    expect(last).toBe("node:prayers:1");
    expect(sectionIsSticky("opening", last)).toBe(true);
    expect(nodeIsSticky("prayers", 1, last)).toBe(false);
    expect(nodeIsSticky("prayers", 0, last)).toBe(true);
  });

  it("starts a group at each rule", () => {
    const entries = [text("a"), rule("b"), text("c")].map((node, index) => ({
      node,
      index,
    }));
    const groups = groupOfficeEntries("opening", entries, isRule);
    expect(groups.map((group) => group.key)).toEqual([
      "group:opening:0",
      "node:opening:1",
    ]);
    expect(groups.map((group) => group.entries.length)).toEqual([1, 2]);
  });
});

describe("flushable block", () => {
  const isBlock = (node: OfficeDocumentNode) =>
    node.kind === "heading" || node.kind === "psalm" || node.kind === "lesson";
  const entriesOf = (nodes: OfficeDocumentNode[]) =>
    nodes.map((node, index) => ({ node, index }));

  it("flushes the first block after a rule", () => {
    const entries = entriesOf([
      rule("The Psalms"),
      { kind: "rubric", text: "rubric" },
      { kind: "psalm" },
    ]);
    expect(flushableBlockIndex("psalms", entries, isRule, isBlock)).toBe(2);
  });

  it("keeps the gap when text comes before the block", () => {
    const entries = entriesOf([
      text("Alleluia"),
      { kind: "heading", text: "Venite" },
    ]);
    expect(
      flushableBlockIndex("invitatory", entries, isRule, isBlock),
    ).toBeUndefined();
  });

  it("flushes the first block after a nested rule", () => {
    const entries = entriesOf([
      rule("The Collect"),
      { kind: "rubric", text: "rubric" },
      { kind: "heading", text: "The Collect of the Day" },
    ]);
    expect(flushableBlockIndex("suffrages-b", entries, isRule, isBlock)).toBe(
      2,
    );
  });
});

describe("office highlight range", () => {
  const titled = (value: string, token: string): OfficeDocumentNode => ({
    ...rule(value),
    token,
  });
  const section: EditionOfficeSection = {
    key: "suffrages-b",
    token: "prayers.suffrages",
    nodes: [
      text("versicles"),
      titled("The Collect", "prayers.collect"),
      text("rubric"),
      { kind: "heading", text: "The Collect of the Day" },
      text("the collect"),
      titled("Prayers for Mission", "prayers.mission"),
      text("rubric"),
      text("the mission prayer"),
      { kind: "heading", text: "The General Thanksgiving" },
      text("the thanksgiving"),
    ],
  };
  const sections = [section];
  const entries = [section.nodes.map((node, index) => ({ node, index }))];
  const range = (token: string) =>
    officeHighlightRange(sections, entries, officeTokenId(token));

  it("ends a section row at the next titled movement", () => {
    expect(range("prayers.suffrages")).toEqual({
      startSection: 0,
      startIndex: -1,
      endSection: 0,
      endIndex: 1,
    });
  });

  it("keeps the collect's own title inside its range", () => {
    // "The Collect of the Day" is a plain heading, not a TOC anchor, so the
    // row runs to the next anchored movement
    expect(range("prayers.collect")).toEqual({
      startSection: 0,
      startIndex: 1,
      endSection: 0,
      endIndex: 5,
    });
  });

  it("runs the last row to the end of the document", () => {
    // a plain titled heading ("The General Thanksgiving") is not a TOC anchor
    expect(range("prayers.mission")).toEqual({
      startSection: 0,
      startIndex: 5,
      endSection: 1,
      endIndex: -1,
    });
  });

  it("returns null for a row with no anchor", () => {
    expect(range("prayers.thanksgiving")).toBeNull();
  });
});
