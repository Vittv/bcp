import type {
  EditionOfficeDocument,
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../content/officeDocument";
import {
  headingSlug,
  knownHeadingToken,
  menuToken,
  type OfficeTokenGroup,
  TOKEN,
  tokenGroup,
} from "./tokens";

// the edition documents' token pass: same vocabulary and uniqueness rule as
// the 1979 composer, applied at the shared render contract so every edition
// goes through one function. Every printed smallcaps rule anchors a row; the
// movement group carries forward so an unlisted heading still lands right.
export function assignEditionTokens<T extends EditionOfficeSection>(
  document: EditionOfficeDocument<T>,
): EditionOfficeDocument<T> {
  const used = new Set<string>();
  const take = (token: string | undefined): string | undefined => {
    if (!token || used.has(token)) return undefined;
    used.add(token);
    return token;
  };
  // section rows claim their tokens first, so a repeated heading earlier in
  // the office cannot steal the anchor from the section it names
  const anchors = document.sections.map((section) =>
    take(sectionToken(section)),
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

function sectionToken(section: EditionOfficeSection): string | undefined {
  const heading = section.heading?.toLowerCase() ?? "";
  if (section.key === "invitatory") return TOKEN.invitatory;
  if (heading.includes("collect")) return TOKEN.collect;
  if (heading.includes("psalm")) return TOKEN.psalter;
  if (heading.includes("reading")) return TOKEN.lessons;
  switch (section.key) {
    case "opening":
      return TOKEN.openingSentence;
    case "confession":
      return TOKEN.confession;
    case "psalms":
    case "selection-from-the-psalter":
      return TOKEN.psalter;
    case "lessons":
    case "bible-reading":
      return TOKEN.lessons;
    case "creed":
      return TOKEN.creed;
    case "prayers":
      return TOKEN.lordsPrayer;
    case "suffrages":
    case "suffrages-a":
    case "suffrages-b":
      return TOKEN.suffrages;
    case "collects":
      return TOKEN.collect;
    case "closing":
      return TOKEN.conclusion;
    case "litany":
      return TOKEN.litany;
    case "blessing-or-dismissal":
      return TOKEN.blessing;
    default:
      return undefined;
  }
}

function takeNodeToken(
  node: OfficeDocumentNode,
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
