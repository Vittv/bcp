import { describe, expect, it } from "bun:test";
import type { LitanyDoc } from "../../../lib/content/litany";
import { litanyOutline, litanySections } from "../litanyOutline";

const doc = (titles: string[]): LitanyDoc => ({
  officeName: "The Litany",
  date: { year: 2026, month: 12, day: 21 },
  nodes: [
    { kind: "rubric", text: "opening" },
    ...titles.flatMap((title) => [
      { kind: "heading" as const, text: title },
      { kind: "text" as const, text: `${title} prayer` },
    ]),
  ],
});

describe("litany outline", () => {
  it("gives each title a row and a section", () => {
    const outline = litanyOutline(doc(["The Invocations", "The Deprecation"]));
    expect(outline.sections.map((section) => section.heading)).toEqual([
      "The Invocations",
      "The Deprecation",
    ]);
    expect(outline.sections[0]?.token).toBe("litany.the-invocations");
    // the title opens the section, its prayer follows
    expect(outline.sections[0]?.nodes).toHaveLength(2);
  });

  it("tells repeated titles apart", () => {
    const sections = litanySections(
      doc(["The Lord's Prayer", "The Lord's Prayer"]),
    );
    expect(sections.map((section) => section.token)).toEqual([
      "litany.the-lords-prayer",
      "litany.the-lords-prayer.2",
    ]);
  });

  it("leaves subheadings out of the rows", () => {
    const outline = litanyOutline({
      ...doc([]),
      nodes: [
        { kind: "heading", text: "Conclusion" },
        { kind: "heading", text: "The Collect", subheading: true },
        { kind: "text", text: "prayer" },
      ],
    });
    expect(outline.sections.map((section) => section.heading)).toEqual([
      "Conclusion",
    ]);
  });

  it("puts the ending picker on the Conclusion row", () => {
    const outline = litanyOutline(doc(["Conclusion"]));
    expect(outline.sections[0]?.controls).toEqual([
      { kind: "choice", anchor: "litany-ending", caption: "Ending" },
    ]);
  });

  it("puts the prayer picker on the section that anchors it", () => {
    const outline = litanyOutline({
      ...doc(["The Supplication"]),
      nodes: [
        { kind: "heading", text: "The Supplication" },
        {
          kind: "rubric",
          text: "Let us pray.",
          choiceAnchorFor: "litany-prayer",
        },
      ],
    });
    expect(outline.sections[0]?.controls).toEqual([
      { kind: "choice", anchor: "litany-prayer", caption: "Prayer" },
    ]);
  });
});
