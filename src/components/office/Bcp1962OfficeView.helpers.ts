import type { Bcp1962OfficeNode } from "../../lib/content/bcp1962";
import { ALL_SCRIPTURE_BOOKS } from "../../lib/content/bible";
import type { OfficeMenuKey } from "../../lib/content/officeDocument";
import { getBookMeta } from "../../lib/content/scripture";
import type { ControlOption } from "./OfficeControls";

export const SPEAKERS: Record<string, string> = {
  minister: "Minister",
  priest: "Priest",
  people: "People",
  answer: "Answer",
  all: "All",
};

export type CanticleNode = Extract<Bcp1962OfficeNode, { kind: "canticle" }>;
export type PsalmNode = Extract<Bcp1962OfficeNode, { kind: "psalm" }>;
export type CreedNode = Extract<Bcp1962OfficeNode, { kind: "creed" }>;
export type OccasionalNode = Extract<Bcp1962OfficeNode, { kind: "occasional" }>;
export type SentenceNode = Extract<Bcp1962OfficeNode, { kind: "text" }> & {
  group: string;
};
export type ChoiceNode = Extract<Bcp1962OfficeNode, { kind: "text" }> & {
  choiceGroup: string;
  choiceId: string;
  choiceLabel: string;
};
export type MenuKey = OfficeMenuKey;
export type MenuSet = {
  options: ControlOption[];
  value?: string;
  values?: string[];
  onChange?: (id: string) => void;
  onToggle?: (id: string) => void;
  label: string;
  /** the picker holds a value other than the printed default */
  modified?: boolean;
  /** compline's two collects are a printed either/or, shown as chips */
  segmented?: boolean;
  multi?: boolean;
};
export type MenuSets = Partial<Record<MenuKey, MenuSet>>;

export const CHOICE_LABELS: Record<string, string> = {
  absolution: "Absolution",
  "compline-reading": "The Reading",
  "midday-prayer": "Additional Prayers",
};

// the book allows one optional prayer or thanksgiving after the collects
export const GOSPELS = new Set(["Matt", "Mark", "Luke", "John"]);
export const NEW_TESTAMENT = new Set([
  "Matt",
  "Mark",
  "Luke",
  "John",
  "Acts",
  "Rom",
  "1 Cor",
  "2 Cor",
  "Gal",
  "Eph",
  "Phil",
  "Col",
  "1 Thess",
  "2 Thess",
  "1 Tim",
  "2 Tim",
  "Titus",
  "Phlm",
  "Heb",
  "Jas",
  "1 Pet",
  "2 Pet",
  "1 John",
  "2 John",
  "3 John",
  "Jude",
  "Rev",
]);

// the office appoints two lessons, but their kind varies by day
export function lessonKind(ref?: string): "OT" | "NT" | "Gospel" {
  const key = (ref ?? "")
    .trim()
    .match(/^([A-Za-z][A-Za-z .]*?)\s+(?=\d)/)?.[1]
    ?.trim()
    .replace(/\.$/, "")
    .replace(/^((?:[123]\s+)?)(?:St\.?\s+|Saint\s+)/i, "$1")
    .trim();
  const book = key ? getBookMeta(ALL_SCRIPTURE_BOOKS, key)?.abbrev : undefined;
  if (!book) return "OT";
  if (GOSPELS.has(book)) return "Gospel";
  return NEW_TESTAMENT.has(book) ? "NT" : "OT";
}
