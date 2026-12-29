import { incipitFromVerses, type PsalterSource } from "../psalterSource";
import { BCP1928_PSALTER, getBcp1928PsalmPassage } from "../vendor/bcp1928";

export const psalterSource: PsalterSource = {
  numbers: () =>
    Object.keys(BCP1928_PSALTER)
      .map(Number)
      .sort((a, b) => a - b),
  passage: (psalm) => getBcp1928PsalmPassage(String(psalm)),
  verseCount: (psalm) =>
    getBcp1928PsalmPassage(String(psalm))?.verses.length ?? 0,
  incipit: (psalm) =>
    incipitFromVerses(BCP1928_PSALTER[String(psalm)]?.parts[0]?.verses),
};
