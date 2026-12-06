import type {
  Bcp1962LessonPassage,
  Bcp1962ResolvedPassage,
} from "./bcp1962.types";
import {
  ALL_SCRIPTURE_BOOKS,
  getScripturePassagesFromDolRef,
  loadScriptureBook,
  type ScriptureSettings,
} from "./bible";
import { parseLessonRef } from "./lessons";
import { getBookMeta, getPassageFromDolRef, parseDolRef } from "./scripture";
import type { KjvPassage, LessonRef } from "./types";
import {
  type Bcp1962LessonPair,
  expandBcp1962End,
  normalizeBcp1962Citation,
} from "./vendor/bcp1962";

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

export const DEFAULT_BCP1962_SCRIPTURE_SETTINGS: ScriptureSettings = {
  translation: "kjv",
  apocrypha: "kjva",
};

async function loadLessonRefPassages(
  ref: LessonRef,
  settings: ScriptureSettings,
): Promise<Bcp1962LessonPassage[]> {
  const out: Bcp1962LessonPassage[] = [];
  for (const range of ref.ranges) {
    const from = `${ref.book} ${range.from.chapter}:${range.from.verse}`;
    const to = range.to ? `–${range.to.chapter}:${range.to.verse}` : "";
    const refString = `${from}${to}`;
    const passage = await getPassageFromDolRef(
      ALL_SCRIPTURE_BOOKS,
      (b) => loadScriptureBook(settings, b),
      refString,
    );
    if (passage) {
      out.push({
        ref: refString,
        passage,
        optional: Boolean(range.optional),
        half: range.from.half ?? range.to?.half,
      });
    }
  }
  return out;
}

async function resolveSegmentPassages(
  segment: string,
  settings: ScriptureSettings,
): Promise<{
  passages: KjvPassage[];
  ranges: Bcp1962LessonPassage[];
  parsed?: LessonRef;
}> {
  const normalized = normalizeBcp1962Citation(segment);
  const expanded = await expandBcp1962End(normalized, async (name) => {
    const meta = getBookMeta(ALL_SCRIPTURE_BOOKS, name);
    return meta ? await loadScriptureBook(settings, meta.abbrev) : null;
  });
  const ref = expanded.ref;
  const lesson = parseBcp1962LessonRef(ref);
  if (lesson.ok) {
    const ranges = await loadLessonRefPassages(lesson.ref, settings);
    if (ranges.length > 0) {
      return {
        passages: ranges.map((r) => r.passage),
        ranges,
        parsed: lesson.ref,
      };
    }
  }
  const fallbackRange = (passage: KjvPassage): Bcp1962LessonPassage => ({
    ref,
    passage,
    optional: false,
  });
  const parsed = parseDolRef(ALL_SCRIPTURE_BOOKS, ref);
  if (!parsed) {
    const meta = getBookMeta(ALL_SCRIPTURE_BOOKS, ref);
    if (meta && meta.chapters === 1) {
      const book = await loadScriptureBook(settings, meta.abbrev);
      if (!book) return { passages: [], ranges: [] };
      const chapterKey = Object.keys(book.verses)[0] ?? "1";
      const verses = book.verses[chapterKey];
      if (!verses) return { passages: [], ranges: [] };
      const nums = Object.keys(verses)
        .map((k) => Number.parseInt(k, 10))
        .sort((a, b) => a - b);
      const passage: KjvPassage = {
        book: book.book,
        abbrev: book.abbrev,
        testament: book.testament,
        chapter: Number.parseInt(chapterKey, 10) || 1,
        verses: nums.map((n) => ({ number: n, text: verses[String(n)] })),
      };
      return {
        passages: [passage],
        ranges: [fallbackRange(passage)],
        parsed: lesson.ok ? lesson.ref : undefined,
      };
    }
    return {
      passages: [],
      ranges: [],
      parsed: lesson.ok ? lesson.ref : undefined,
    };
  }
  const passages = await getScripturePassagesFromDolRef(settings, ref);
  if (passages.length > 0) {
    return {
      passages,
      ranges: passages.map(fallbackRange),
      parsed: lesson.ok ? lesson.ref : undefined,
    };
  }
  const passage = await getPassageFromDolRef(
    ALL_SCRIPTURE_BOOKS,
    (b) => loadScriptureBook(settings, b),
    ref,
  );
  return {
    passages: passage ? [passage] : [],
    ranges: passage ? [fallbackRange(passage)] : [],
    parsed: lesson.ok ? lesson.ref : undefined,
  };
}

export async function resolveBcp1962LessonPassages(
  lesson: string | Bcp1962LessonPair | null | undefined,
  settings: ScriptureSettings = DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
): Promise<Bcp1962ResolvedPassage[]> {
  const refs: string[] = [];
  if (typeof lesson === "string") refs.push(lesson);
  else if (lesson) {
    for (const r of [lesson.first, lesson.second]) {
      if (typeof r === "string" && r.length > 0) refs.push(r);
    }
  }
  const results: Bcp1962ResolvedPassage[] = [];
  for (const ref of refs) {
    const normalized = normalizeBcp1962Citation(ref);
    try {
      const segments = ref
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean);
      const passages: KjvPassage[] = [];
      const ranges: Bcp1962LessonPassage[] = [];
      let parsed: LessonRef | undefined;
      for (const segment of segments) {
        const resolved = await resolveSegmentPassages(segment, settings);
        passages.push(...resolved.passages);
        ranges.push(...resolved.ranges);
        parsed ??= resolved.parsed;
      }
      results.push({
        ref,
        normalized,
        parsed,
        ranges,
        passage: passages[0] ?? null,
        passages,
        error: passages.length === 0 ? "unresolved reference" : undefined,
      });
    } catch (error) {
      results.push({
        ref,
        normalized,
        passage: null,
        passages: [],
        error: error instanceof Error ? error.message : "failed to resolve",
      });
    }
  }
  return results;
}
