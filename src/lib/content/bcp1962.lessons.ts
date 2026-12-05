import { parseLessonRef } from "./lessons";

// app corpus ids used by the 1962 table -> ids understood by parseLessonRef
const LESSON_BOOK_IDS: Record<string, string> = {
  Sirach: "Sir",
  Ecclesiasticus: "Sir",
  Ecclus: "Sir",
  Wisdom: "Wis",
  "Wisdom of Solomon": "Wis",
  "Song of Songs": "Song",
  Canticles: "Song",
  "S. of Sol.": "Song",
  Song: "Song",
  S3Y: "S3Y",
  "Pr Man": "Pr Man",
  "2 Esd": "2 Esd",
  Rev: "Rev",
};

/**
 * Parse a normalized 1962 lesson citation into the structured LessonRef form.
 * Parenthetical alternatives and a/b verse halves survive this parse; refs that
 * fall outside its grammar return ok:false so the caller can keep the raw text.
 */
export function parseBcp1962LessonRef(ref: string) {
  let text = ref.trim();
  // canonicalize the book id and the witness's dotted chapter.verse notation
  text = text.replace(/^((?:[123]\s+)?)(?:St\.?|Saint)\s+/i, "$1");
  text = text.replace(/^([A-Za-z][A-Za-z .]*?)\s+(?=\d)/, (whole) => {
    const key = whole.trim().replace(/\.$/, "");
    return `${LESSON_BOOK_IDS[key] ?? key} `;
  });
  text = text
    .replace(/&/g, ",")
    .replace(/\u2014/g, "–")
    .replace(/([A-Za-z])\.(?=\s|$)/g, "$1")
    .replace(/(\d{1,3})\.\s*(\d{1,3})/g, "$1:$2")
    .replace(/\s+/g, " ")
    .trim();
  return parseLessonRef(text);
}
