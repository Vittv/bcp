import {
  psalmIncipit,
  psalmNumbers,
  psalmPassage,
  psalmVerseCount,
} from "../psalter";
import type { PsalterSource } from "../psalterSource";

export const psalterSource: PsalterSource = {
  numbers: psalmNumbers,
  passage: (psalm) => psalmPassage({ psalm }),
  verseCount: psalmVerseCount,
  incipit: (psalm) => psalmIncipit(psalm) ?? "",
};
