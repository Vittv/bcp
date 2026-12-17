import type { OfficeSectionKey } from "../content/types";
import type { OfficeDocument } from "./types";

// whether a section offers any picker at all. one predicate for the prose
// renderer and the rail, so the two can never disagree about a row.
export function sectionControlAvailable(
  document: OfficeDocument,
  sectionKey: OfficeSectionKey,
): boolean {
  const choices = document.choices;
  switch (sectionKey) {
    case "lessons":
      return (choices.lessonSlots?.length ?? 0) > 0;
    case "opening":
      return choices.openingGroups.length > 0;
    case "invitatory":
      return true;
    case "psalms":
      // the picker only matters when the day appoints more than one psalm
      return (choices.psalmCitations?.length ?? 0) > 1;
    case "confession":
      return document.office !== "compline";
    case "suffrages-a":
      return true;
    case "suffrages-b":
      // Suffrages A owns the versicles when both sets are printed
      return !document.sections.some((s) => s.key === "suffrages-a");
    default:
      return false;
  }
}
