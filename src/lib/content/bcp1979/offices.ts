import { officesSchema } from "../schemas";
import type { Office, OfficeId, OfficeItem, OfficeSection } from "../types";
import devotionsData from "../vendor/bcp1979/daily-devotions.min.json";
import officesData from "../vendor/bcp1979/offices.min.json";
import { OFFICE_ORDER } from "./pages";

const offices = officesSchema.parse(officesData);
const devotions = officesSchema.parse(devotionsData);
// daily devotions print as one long section; the reader's outline wants the
// opening material apart from the prayers. evening opens with the Phos
// Hilaron and a reading rather than psalms, so it names its own first section.
const DEVOTIONS_SPLIT: { id: OfficeId; heading: string }[] = [
  { id: "devotions-morning", heading: "The Psalms and Readings" },
  { id: "devotions-noon", heading: "The Psalms and Readings" },
  { id: "devotions-close", heading: "The Psalms and Readings" },
  { id: "devotions-evening", heading: "The Light and Reading" },
];
function splitDevotions(office: Office, firstHeading: string): Office {
  const [only, ...rest] = office.sections;
  if (!only || rest.length > 0) return office;
  const items = withPhosHilaron(withNuncDimittis(only.items));
  const at = items.findIndex(
    (item) =>
      (item.kind === "rubric" && /prayers? (may|for)/i.test(item.text)) ||
      (item.kind === "heading" && /^the lord'?s prayer$/i.test(item.text)),
  );
  if (at <= 0) return office;
  return {
    ...office,
    sections: [
      {
        key: "opening",
        heading: firstHeading,
        items: items.slice(0, at),
      },
      {
        key: "prayers",
        heading: "The Prayers",
        items: items.slice(at),
      },
    ],
  };
}
// the close of day prints the Nunc Dimittis after a bare rubric; name it so
// the canticle reads as a proper block
function withNuncDimittis(items: OfficeItem[]): OfficeItem[] {
  const at = items.findIndex(
    (item) =>
      item.kind === "rubric" && /the following may be said/i.test(item.text),
  );
  if (at === -1) return items;
  const next = items[at + 1];
  if (
    next?.kind !== "text" ||
    !/^Lord, you now have set your servant free/i.test(next.text)
  ) {
    return items;
  }
  return [
    ...items.slice(0, at + 1),
    { kind: "heading", text: "Nunc Dimittis" },
    ...items.slice(at + 1),
  ];
}

// evening opens with the Phos Hilaron, the hymn the offices print under its
// own title; name it here too
function withPhosHilaron(items: OfficeItem[]): OfficeItem[] {
  const at = items.findIndex(
    (item) => item.kind === "text" && /^O gracious Light/i.test(item.text),
  );
  if (at === -1) return items;
  return [
    ...items.slice(0, at),
    { kind: "heading", text: "O Gracious Light (Phos Hilaron)" },
    ...items.slice(at),
  ];
}
for (const { id, heading } of DEVOTIONS_SPLIT) {
  const devotion = devotions[id];
  if (devotion) devotions[id] = splitDevotions(devotion, heading);
}
// devotions resolve through the same registry but are not part of the
// printed-order office list browsed by the reference pages.
const all = { ...offices, ...devotions };

export function officeExists(id: OfficeId): boolean {
  return Object.hasOwn(all, id);
}

// the full text of an office, in printed order.
export function office(id: OfficeId): Office | undefined {
  return all[id];
}

// the offices with their sections, in printed order.
export function officeList(): Office[] {
  return OFFICE_ORDER.map((id) => offices[id]);
}

// the sections of an office, in printed order.
export function officeSections(id: OfficeId): OfficeSection[] {
  return all[id]?.sections ?? [];
}

export function officeSection(
  id: OfficeId,
  key: OfficeSection["key"],
): OfficeSection | undefined {
  return all[id]?.sections.find((section) => section.key === key);
}
