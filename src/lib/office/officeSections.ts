import type {
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../content/officeDocument";
import { knownHeadingToken, officeTokenId } from "./tokens";

export type OfficeSectionEntry = {
  node: OfficeDocumentNode;
  index: number;
  /** a caller's stable key; defaults to the section and index */
  key?: string;
};

export type OfficeSectionGroup = {
  key: string;
  entries: OfficeSectionEntry[];
};

export function officeNodeKey(sectionKey: string, index: number): string {
  return `node:${sectionKey}:${index}`;
}

/**
 * The first entry after a rule that may take a flush lead: in each group, the
 * first entry that is neither a rubric nor the rule itself, when it is a
 * block. A block further down a group keeps the normal between-blocks gap.
 */
export function flushableBlockIndex(
  sectionKey: string,
  entries: OfficeSectionEntry[],
  isRule: (node: OfficeDocumentNode) => boolean,
  isBlock: (node: OfficeDocumentNode) => boolean,
): number | undefined {
  for (const group of groupOfficeEntries(sectionKey, entries, isRule)) {
    const first = group.entries.find(
      (entry) => entry.node.kind !== "rubric" && !isRule(entry.node),
    );
    if (first && isBlock(first.node)) return first.index;
  }
  return undefined;
}

export type OfficeHighlightRange = {
  startSection: number;
  startIndex: number;
  endSection: number;
  endIndex: number;
};

/**
 * The prose span one TOC row owns: from its anchor to the next titled
 * movement, so the row tints its whole block and never the block after it.
 * A section start counts as a title, and a heading resolves its printed name
 * even when it carries no token of its own.
 */
export function officeHighlightRange(
  sections: EditionOfficeSection[],
  entriesBySection: OfficeSectionEntry[][],
  highlightedId: string,
): OfficeHighlightRange | null {
  const anchors: {
    id: string;
    token: string;
    section: number;
    index: number;
  }[] = [];
  const titles: { token?: string; section: number; index: number }[] = [];
  sections.forEach((section, sectionIndex) => {
    if (section.token) {
      anchors.push({
        id: officeTokenId(section.token),
        token: section.token,
        section: sectionIndex,
        index: -1,
      });
    }
    titles.push({ token: section.token, section: sectionIndex, index: -1 });
    for (const entry of entriesBySection[sectionIndex] ?? []) {
      const token = entry.node.token;
      if (token) {
        anchors.push({
          id: officeTokenId(token),
          token,
          section: sectionIndex,
          index: entry.index,
        });
      }
      titles.push({
        token:
          token ??
          (entry.node.kind === "heading"
            ? knownHeadingToken(entry.node.text)
            : undefined),
        section: sectionIndex,
        index: entry.index,
      });
    }
  });
  const at = anchors.findIndex((anchor) => anchor.id === highlightedId);
  if (at === -1) return null;
  const start = anchors[at];
  const from = titles.findIndex(
    (title) => title.section === start.section && title.index === start.index,
  );
  let end = { section: sections.length, index: -1 };
  for (let i = from + 1; i < titles.length; i++) {
    const title = titles[i];
    if (title.token && title.token !== start.token) {
      end = { section: title.section, index: title.index };
      break;
    }
  }
  return {
    startSection: start.section,
    startIndex: start.index,
    endSection: end.section,
    endIndex: end.index,
  };
}

/**
 * The key of the document's final header. Only that one is left unsticky, so
 * it is computed across section rules and inline rules alike.
 */
export function lastHeaderKeyOf(
  sections: EditionOfficeSection[],
  visibleNodes: (section: EditionOfficeSection) => OfficeSectionEntry[],
  isRule: (node: OfficeDocumentNode) => boolean,
): string | undefined {
  const keys: string[] = [];
  for (const section of sections) {
    if (section.heading) keys.push(`section:${section.key}`);
    for (const entry of visibleNodes(section)) {
      if (isRule(entry.node))
        keys.push(officeNodeKey(section.key, entry.index));
    }
  }
  return keys.at(-1);
}

export function sectionIsSticky(
  sectionKey: string,
  lastHeaderKey: string | undefined,
): boolean {
  return `section:${sectionKey}` !== lastHeaderKey;
}

export function nodeIsSticky(
  sectionKey: string,
  index: number,
  lastHeaderKey: string | undefined,
): boolean {
  return officeNodeKey(sectionKey, index) !== lastHeaderKey;
}

/**
 * Bound each rule to its own content so one sticky heading unsticks before the
 * next one pins. The wrapper also raises an open picker above its siblings.
 */
export function groupOfficeEntries(
  sectionKey: string,
  entries: OfficeSectionEntry[],
  isRule: (node: OfficeDocumentNode) => boolean,
): OfficeSectionGroup[] {
  const out: OfficeSectionGroup[] = [];
  let current: OfficeSectionGroup | undefined;
  for (const entry of entries) {
    if (isRule(entry.node) || !current) {
      current = {
        key: isRule(entry.node)
          ? officeNodeKey(sectionKey, entry.index)
          : `group:${sectionKey}:0`,
        entries: [],
      };
      out.push(current);
    }
    current.entries.push(entry);
  }
  return out;
}
