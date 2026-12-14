import { describe, expect, it } from "bun:test";
import type { OfficeDocumentNode } from "../../../lib/content/officeDocument";
import { speakerColumnsForEntries } from "../officeSpeakerColumns";

type TextNode = Extract<OfficeDocumentNode, { kind: "text" }>;

const text = (fields: Partial<TextNode>): OfficeDocumentNode => ({
  kind: "text",
  text: "line",
  ...fields,
});

describe("speakerColumnsForEntries", () => {
  it("keeps a continuation when the next text has no speaker", () => {
    const { continuationSpeakers } = speakerColumnsForEntries({
      sectionKey: "prayers",
      entries: [
        { node: text({ speaker: "minister" }), index: 0 },
        { node: text({}), index: 1 },
      ],
      labelFor: (speaker) => (speaker === "minister" ? "Minister" : undefined),
      speakerLabelWidths: {},
    });
    expect(continuationSpeakers.get("prayers-text-1")).toBe("minister");
  });

  it("ends the continuation where the edition says so", () => {
    const { continuationSpeakers } = speakerColumnsForEntries({
      sectionKey: "prayers",
      entries: [
        { node: text({ speaker: "minister" }), index: 0 },
        { node: text({ text: "The grace of our Lord" }), index: 1 },
      ],
      labelFor: () => "Minister",
      canContinue: (node) => !/^the grace/i.test(node.text),
      speakerLabelWidths: {},
    });
    expect(continuationSpeakers.size).toBe(0);
  });

  it("measures a run with more than one label", () => {
    const { speakerColWidths } = speakerColumnsForEntries({
      sectionKey: "opening",
      entries: [
        { node: text({ speaker: "minister" }), index: 0 },
        { node: text({ speaker: "people" }), index: 1 },
      ],
      labelFor: (speaker) => (speaker === "people" ? "People" : "Minister"),
      speakerLabelWidths: {},
    });
    expect(speakerColWidths.size).toBe(2);
  });
});
