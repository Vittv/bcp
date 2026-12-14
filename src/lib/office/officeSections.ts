import type {
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../content/officeDocument";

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
