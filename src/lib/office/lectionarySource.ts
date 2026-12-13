import type { CalendarDate, DolSlot } from "../calendar/types";
import type { DolEntry, Office } from "../content/types";
import type { ComposedNode } from "./types";

/** what an edition's source gets to see about the office being composed. */
export type OfficeSourceContext = {
  date: CalendarDate;
  slot: DolSlot;
  office: Office;
  morning: boolean;
  evening: boolean;
};

/**
 * an edition's daily lectionary as the shared office composer sees it. every
 * edition supplies one from its own folder, including the office's own 1979
 * source, so office code never names an edition or a default path.
 */
export type OfficeLectionarySource = {
  /** short name printed in section headings. */
  label: string;
  /** true for the office's own lectionary, the one used by default. */
  isDefault: boolean;
  /** the edition's appointed entry for the office, if it has one. */
  entry(context: OfficeSourceContext): DolEntry | undefined;
  /** pre-resolved psalm nodes for one office of the day. */
  psalmNodes?(context: OfficeSourceContext): ComposedNode[] | undefined;
};
