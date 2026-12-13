import { incipitFromVerses, type PsalterSource } from "../psalterSource";
import { BCP1662_PSALTER, getBcp1662PsalmPassage } from "../vendor/bcp1662";

export const psalterSource: PsalterSource = {
  numbers: () =>
    Object.keys(BCP1662_PSALTER)
      .map(Number)
      .sort((a, b) => a - b),
  passage: (psalm) => getBcp1662PsalmPassage(String(psalm)),
  verseCount: (psalm) =>
    getBcp1662PsalmPassage(String(psalm))?.verses.length ?? 0,
  incipit: (psalm) =>
    incipitFromVerses(BCP1662_PSALTER[String(psalm)]?.parts[0]?.verses),
};
