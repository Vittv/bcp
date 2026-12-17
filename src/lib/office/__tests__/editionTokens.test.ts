import { describe, expect, test } from "bun:test";
import type { EditionOfficeDocument } from "../../content/officeDocument";
import { assignEditionTokens } from "../editionTokens";
import { TOKEN } from "../tokens";

function editionDocument(): EditionOfficeDocument {
  return {
    edition: "1662",
    officeName: "Morning Prayer",
    date: { year: 2026, month: 12, day: 17 },
    sections: [
      {
        key: "opening",
        heading: null,
        nodes: [{ kind: "text", text: "O Lord, open thou our lips." }],
      },
      {
        key: "lessons",
        heading: "The Lessons",
        nodes: [
          {
            kind: "reading",
            lesson: { number: 1, label: "First Lesson", ref: "Isa 9" },
          },
          {
            kind: "canticle",
            slot: "first",
            suggested: true,
            id: "te-deum",
            title: "Te Deum",
          },
        ],
      },
      {
        key: "prayers",
        heading: null,
        nodes: [
          {
            kind: "section-heading",
            text: "The General Thanksgiving",
          },
          { kind: "text", text: "Almighty God, Father of all mercies." },
        ],
      },
      { key: "closing", heading: null, nodes: [] },
    ],
    notes: [],
  };
}

describe("assignEditionTokens", () => {
  test("sections and named headings anchor rows", () => {
    const doc = assignEditionTokens(editionDocument());
    expect(doc.sections[0].token).toBe(TOKEN.openingSentence);
    expect(doc.sections[1].token).toBe(TOKEN.lessons);
    expect(doc.sections[2].nodes[0].token).toBe(TOKEN.thanksgiving);
  });

  test("no token repeats", () => {
    const doc = assignEditionTokens(editionDocument());
    const tokens = doc.sections.flatMap((section) => [
      ...(section.token ? [section.token] : []),
      ...section.nodes.flatMap((node) => (node.token ? [node.token] : [])),
    ]);
    expect(new Set(tokens).size).toBe(tokens.length);
  });

  test("the source document is not mutated", () => {
    const doc = editionDocument();
    assignEditionTokens(doc);
    expect(doc.sections[1].token).toBeUndefined();
    expect(doc.sections[2].nodes[0].token).toBeUndefined();
  });
});
