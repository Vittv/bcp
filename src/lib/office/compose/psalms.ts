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
  const gloriaItem = section.items.find(
    (item) => item.kind === "text" && /^Glory to the Father/i.test(item.text),
  );
  const gloria = gloriaItem?.kind === "text" ? gloriaItem.text : undefined;
  const withGloria = (node: ComposedNode): ComposedNode =>
    node.kind === "psalm" && gloria ? { ...node, gloriaPatri: gloria } : node;
  if (ctx.psalmNodes && ctx.psalmNodes.length > 0) {
    nodes.push(...ctx.psalmNodes.map(withGloria));
  } else {
    for (const citation of ctx.psalmCitations ?? []) {
      const parsed = parsePsalmCitation(citation);
      if (!parsed) continue;
      const passage = psalmPassage(parsed);
      if (!passage) continue;
      nodes.push(
        withGloria({
          kind: "psalm",
          passage,
          citation,
          optional: parsed.optional,
        }),
      );
    }
  }
  for (const item of section.items) {
    // the doxology now closes each psalm, so the trailing rubric and its
    // text would repeat it once more
    if (gloria && item.kind === "text" && item.text === gloria) continue;
    if (
      gloria &&
      item.kind === "rubric" &&
      /^At the end of the Psalms/i.test(item.text)
    ) {
      continue;
    }
    const node = convert(item, ctx.prefs);
    if (node) nodes.push(node);
  }
  return nodes;
}
