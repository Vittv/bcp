import type {
  ComposedSection,
  OfficeChoices,
  OfficeDocument,
} from "../../office/types";
import type { EditionOfficeDocument, OfficeControls } from "../officeDocument";

/** the 1979 menu sets as document controls: anchors and printed options. */
export function controlsFromChoices(choices: OfficeChoices): OfficeControls {
  const controls: OfficeControls = {};
  for (const [menu, set] of Object.entries(choices.menus ?? {})) {
    if (!set) continue;
    controls[menu] = { anchor: menu, options: set.options };
  }
  return controls;
}

/** the composed 1979 office as a shared edition document. */
export function officeDocument(
  doc: OfficeDocument,
): EditionOfficeDocument<ComposedSection> {
  return {
    edition: "1979",
    office: doc.office,
    officeName: doc.officeName,
    date: doc.date,
    title: doc.entryTitle ?? undefined,
    sections: doc.sections,
    controls: controlsFromChoices(doc.choices),
    notes: [],
  };
}
