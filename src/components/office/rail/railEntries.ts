import type {
  ComposedSection,
  OfficeDocument,
} from "../../../lib/office/types";

export type OfficeRailEntry = {
  /** the DOM id pinned on the rendered entry */
  id: string;
  /** the composed section this row belongs to */
  sectionKey: ComposedSection["key"];
  label: string;
  /** 0 for a section, 1+ for a sub-entry */
  depth: number;
};

// the DOM id OfficeSectionList pins on each section wrapper
export function officeSectionId(key: string): string {
  return `office-section-${key}`;
}

function sectionLabel(section: ComposedSection): string {
  if (section.heading) return section.heading;
  switch (section.key) {
    case "opening":
      return "Opening Sentence";
    case "confession":
      return "Confession of Sin";
    case "invitatory":
      return "Invitatory and Psalter";
    case "lessons":
      return "The Lessons";
    case "creed":
      return "The Apostles' Creed";
    case "prayers":
      return "The Prayers";
    case "suffrages-a":
    case "suffrages-b":
      return "Suffrages";
    default:
      return section.key;
  }
}

// one row per rendered section; the two suffrages variants collapse to one row
// because only one of them is ever printed
export function railEntries(document: OfficeDocument): OfficeRailEntry[] {
  const out: OfficeRailEntry[] = [];
  let sawSuffrages = false;
  for (const section of document.sections) {
    if (section.nodes.length === 0) continue;
    if (section.key === "suffrages-a" || section.key === "suffrages-b") {
      if (sawSuffrages) continue;
      sawSuffrages = true;
    }
    out.push({
      id: officeSectionId(section.key),
      sectionKey: section.key,
      label: sectionLabel(section),
      depth: 0,
    });
  }
  return out;
}

export type OfficeRailGroup = "opening" | "word" | "prayers";

// the office's big movements, so the rail can set an ornament between them
export function railGroup(key: ComposedSection["key"]): OfficeRailGroup {
  switch (key) {
    case "opening":
    case "confession":
      return "opening";
    case "invitatory":
    case "lessons":
    case "creed":
      return "word";
    default:
      return "prayers";
  }
}
