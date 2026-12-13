import { incipitFromVerses, type PsalterSource } from "../psalterSource";
import { BCP1962_PSALTER, getBcp1962PsalmPassage } from "../vendor/bcp1962";

export const psalterSource: PsalterSource = {
  numbers: () =>
    Object.keys(BCP1962_PSALTER)
      .map(Number)
      .sort((a, b) => a - b),
  passage: (psalm) => getBcp1962PsalmPassage(String(psalm)),
  verseCount: (psalm) =>
    getBcp1962PsalmPassage(String(psalm))?.verses.length ?? 0,
  incipit: (psalm) =>
    incipitFromVerses(BCP1962_PSALTER[String(psalm)]?.parts[0]?.verses),
};
