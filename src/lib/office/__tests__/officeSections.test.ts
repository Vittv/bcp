import { describe, expect, it } from "bun:test";
import type {
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../content/officeDocument";
import {
  groupOfficeEntries,
  lastHeaderKeyOf,
  nodeIsSticky,
  sectionIsSticky,
} from "../officeSections";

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
