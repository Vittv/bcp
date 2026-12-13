import { incipitFromVerses, type PsalterSource } from "../psalterSource";
import {
  BCP1662IE_PSALTER,
  getBcp1662iePsalmPassage,
} from "../vendor/bcp1662ie";

function entriesFrom(
  entry: (typeof BCP1662IE_PSALTER)[string] | undefined,
): string {
  if (!entry || !("parts" in entry)) return "";
  return incipitFromVerses(entry.parts[0]?.verses);
}

export const psalterSource: PsalterSource = {
  numbers: () =>
    Object.keys(BCP1662IE_PSALTER)
      .filter((key) => /^\d+$/.test(key))
      .map(Number)
      .sort((a, b) => a - b),
  passage: (psalm) => getBcp1662iePsalmPassage(String(psalm)),
  verseCount: (psalm) =>
    getBcp1662iePsalmPassage(String(psalm))?.verses.length ?? 0,
  incipit: (psalm) => entriesFrom(BCP1662IE_PSALTER[String(psalm)]),
};
