import type { CalendarEdition } from "../../calendar/types";
import type { EditionOfficeDocument } from "../officeDocument";
import type { Bcp1662ComposedOffice } from "./types";

type ComposedLike = Omit<Bcp1662ComposedOffice, "edition"> & {
  edition: CalendarEdition;
};

/**
 * the composed 1662-style office as a shared edition document: the envelope
 * the renderer reads, without the edition's internal observance state.
 */
export function officeDocument(doc: ComposedLike): EditionOfficeDocument {
  return {
    edition: doc.edition,
    office: doc.office,
    officeName: doc.officeName,
    date: doc.date,
    title: doc.title,
    sections: doc.sections,
    notes: doc.notes,
  };
}
