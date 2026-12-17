import {
  headingSlug,
  knownHeadingToken,
  menuToken,
  type OfficeTokenGroup,
  TOKEN,
  tokenGroup,
} from "../tokens";
import type { ComposedNode, ComposedSection, OfficeDocument } from "../types";

// assigns the TOC row tokens once, on the composed document, so prose, rail
// and pickers all read the same field. a token is used at most once: the first
// node that claims it anchors the row, later ones inherit it in the rail walk.
// every smallcaps rule anchors a row; the movement group carries forward.
export function assignTokens(document: OfficeDocument): OfficeDocument {
  const used = new Set<string>();
  const take = (token: string | undefined): string | undefined => {
    if (!token || used.has(token)) return undefined;
    used.add(token);
    return token;
  };
  // section rows claim first, so a repeated rule cannot steal their anchor
  const anchors = document.sections.map((section) =>
    take(primaryToken(section)),
  );
  let group: OfficeTokenGroup = "opening";
  const sections = document.sections.map((section, index) => {
    const anchor = anchors[index];
    if (anchor) group = tokenGroup(anchor);
    const nodes = section.nodes.map((node) => {
      const token = takeNodeToken(node, group, take);
      if (token) group = tokenGroup(token);
      return token ? { ...node, token } : node;
    });
    return anchor
      ? { ...section, token: anchor, nodes }
      : { ...section, nodes };
  });
  return { ...document, sections };
}

function primaryToken(section: ComposedSection): string | undefined {
  const heading = section.heading?.toLowerCase() ?? "";
  // menu-split sections name themselves ("The Psalms", "The Collect")
  if (heading.includes("collect")) return TOKEN.collect;
  if (heading.includes("psalm")) return TOKEN.psalter;
  if (heading.includes("reading")) return TOKEN.lessons;
  switch (section.key) {
    case "opening":
      return TOKEN.openingSentence;
    case "confession":
      return TOKEN.confession;
    case "invitatory":
      return TOKEN.invitatory;
    case "psalms":
      return TOKEN.psalter;
    case "lessons":
      return TOKEN.lessons;
    case "creed":
      return TOKEN.creed;
    case "prayers":
      return TOKEN.lordsPrayer;
    case "suffrages-a":
    case "suffrages-b":
      return TOKEN.suffrages;
    case "selection-from-the-psalter":
      return TOKEN.psalter;
    case "bible-reading":
      return TOKEN.lessons;
    case "canticle":
      return TOKEN.canticleFirst;
    case "blessing-or-dismissal":
      return TOKEN.blessing;
    default:
      return undefined;
  }
}

function takeNodeToken(
  node: ComposedNode,
  group: OfficeTokenGroup,
  take: (token: string | undefined) => string | undefined,
): string | undefined {
  if (node.kind !== "section-heading") return undefined;
  // every smallcaps rule is a row; a repeated name falls back to its own
  // words under the current movement
  if (node.menu) return take(menuToken(node.menu));
  return (
    take(knownHeadingToken(node.text)) ??
    take(`${group}.${headingSlug(node.text)}`)
  );
}
