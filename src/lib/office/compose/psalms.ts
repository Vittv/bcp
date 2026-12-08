import { parsePsalmCitation } from "../../content/psalms";
import { psalmPassage } from "../../content/psalter";
import type { OfficeSection } from "../../content/types";
import type { ComposedNode } from "../types";
import { type ComposeContext, convert } from "./shared";

export function composePsalms(
  section: OfficeSection,
  ctx: ComposeContext,
): ComposedNode[] {
  const nodes: ComposedNode[] = [];
  if (ctx.psalmNodes && ctx.psalmNodes.length > 0) {
    nodes.push(...ctx.psalmNodes);
  } else {
    for (const citation of ctx.psalmCitations ?? []) {
      const parsed = parsePsalmCitation(citation);
      if (!parsed) continue;
      const passage = psalmPassage(parsed);
      if (!passage) continue;
      nodes.push({
        kind: "psalm",
        passage,
        citation,
        optional: parsed.optional,
      });
    }
  }
  for (const item of section.items) {
    const node = convert(item, ctx.prefs);
    if (node) nodes.push(node);
  }
  return nodes;
}
