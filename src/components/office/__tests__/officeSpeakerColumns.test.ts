import { describe, expect, it } from "bun:test";
import type { OfficeDocumentNode } from "../../../lib/content/officeDocument";
import { speakerColumnsForEntries } from "../officeSpeakerColumns";

type TextNode = Extract<OfficeDocumentNode, { kind: "text" }>;

const text = (fields: Partial<TextNode>): OfficeDocumentNode => ({
  kind: "text",
  text: "line",
  ...fields,
});

const nodeKey = (section: string) => (entry: { index: number }) =>
  `node:${section}:${entry.index}`;

describe("speakerColumnsForEntries", () => {
  it("keeps a continuation when the next text has no speaker", () => {
    const { continuationSpeakers } = speakerColumnsForEntries({
      entries: [
        { node: text({ speaker: "minister" }), index: 0 },
        { node: text({}), index: 1 },
      ],
      keyFor: nodeKey("prayers"),
      labelFor: (speaker) => (speaker === "minister" ? "Minister" : undefined),
      speakerLabelWidths: {},
    });
    expect(continuationSpeakers.get("node:prayers:1")).toBe("minister");
  });

  it("ends the continuation where the edition says so", () => {
    const { continuationSpeakers } = speakerColumnsForEntries({
      entries: [
        { node: text({ speaker: "minister" }), index: 0 },
        { node: text({ text: "The grace of our Lord" }), index: 1 },
      ],
      keyFor: nodeKey("prayers"),
      labelFor: () => "Minister",
      canContinue: (node) => !/^the grace/i.test(node.text),
      speakerLabelWidths: {},
    });
    expect(continuationSpeakers.size).toBe(0);
  });

  it("measures a run with more than one label", () => {
    const { speakerColWidths } = speakerColumnsForEntries({
      entries: [
        { node: text({ speaker: "minister" }), index: 0 },
        { node: text({ speaker: "people" }), index: 1 },
      ],
      keyFor: nodeKey("opening"),
      labelFor: (speaker) => (speaker === "people" ? "People" : "Minister"),
      speakerLabelWidths: {},
    });
    expect(speakerColWidths.size).toBe(2);
  });

  it("keys widths by the section list's entry key", () => {
    const { speakerColWidths } = speakerColumnsForEntries({
      entries: [
        { node: text({ speaker: "minister" }), index: 0, key: "custom-a" },
        { node: text({ speaker: "people" }), index: 1, key: "custom-b" },
      ],
      keyFor: (entry) => entry.key ?? `fallback:${entry.index}`,
      labelFor: (speaker) => (speaker === "people" ? "People" : "Minister"),
      speakerLabelWidths: {},
    });
    expect([...speakerColWidths.keys()]).toEqual(["custom-a", "custom-b"]);
  });
});
