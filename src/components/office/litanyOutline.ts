import type { LitanyDoc } from "../../lib/content/litany";
import { headingSlug } from "../../lib/office/tokens";
import type { RailOutlineSection, RailOutlineSource } from "./rail/railEntries";

export type LitanySection = {
  token: string;
  title: string;
  /** the doc node index that opens the section */
  index: number;
};

// one TOC row per litany title, in printed order, with repeated titles told
// apart by a suffix
export function litanySections(doc: LitanyDoc): LitanySection[] {
  const used = new Map<string, number>();
  const out: LitanySection[] = [];
  doc.nodes.forEach((node, index) => {
    if (node.kind !== "heading" || node.subheading) return;
    const base = `litany.${headingSlug(node.text)}`;
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    out.push({
      token: count === 1 ? base : `${base}.${count}`,
      title: node.text,
      index,
    });
  });
  return out;
}

// the litany as rail sections: each title opens a section that runs to the
// next title, so the TOC tracks and jumps by title
export function litanyOutline(doc: LitanyDoc): RailOutlineSource {
  const starts = litanySections(doc);
  const sections: RailOutlineSection[] = starts.map((start, i) => {
    const nodes = doc.nodes.slice(
      start.index,
      starts[i + 1]?.index ?? doc.nodes.length,
    );
    const controls: NonNullable<RailOutlineSection["controls"]> = [];
    if (start.token === "litany.conclusion") {
      controls.push({
        kind: "choice",
        anchor: "litany-ending",
        caption: "Ending",
      });
    }
    if (
      nodes.some(
        (node) =>
          node.kind === "rubric" && node.choiceAnchorFor === "litany-prayer",
      )
    ) {
      controls.push({
        kind: "choice",
        anchor: "litany-prayer",
        caption: "Prayer",
      });
    }
    return {
      key: start.token,
      heading: start.title,
      token: start.token,
      controls: controls.length > 0 ? controls : undefined,
      nodes,
    };
  });
  return { sections };
}
