import {
  ALL_SCRIPTURE_BOOKS,
  getScripturePassagesFromDolRef,
  loadScriptureBook,
  type ScriptureSettings,
} from "./bible";
import { parseLessonRef } from "./lessons";
import { getBookMeta, getPassageFromDolRef, parseDolRef } from "./scripture";
import type { KjvPassage, LessonRef } from "./types";

export type LessonPassage = {
  ref: string;
  passage: KjvPassage;
  optional: boolean;
  half?: "a" | "b";
};

export type ResolvedLessonPassage = {
  ref: string;
  normalized: string;
  parsed?: LessonRef;
  ranges?: LessonPassage[];
  passage: KjvPassage | null;
  passages: KjvPassage[];
  psalmCitations?: string[];
  error?: string;
};

export type LessonPair = { first: string | null; second: string | null };

export type LessonResolverOptions = {
  normalizeCitation?: (ref: string) => string;
  expandEnd?: (
    ref: string,
    loadBook: (
      name: string,
    ) => Promise<{ verses: Record<string, Record<string, string>> } | null>,
  ) => Promise<{ ref: string; note?: string }>;
};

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

function defaultNormalizeCitation(ref: string): string {
  return ref
    .trim()
    .replace(/(\d{1,3})\.\s*(\d{1,3})/g, "$1:$2")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parse a normalized lesson citation into the structured LessonRef form.
 * Book-specific caveats (aliases/normalization) are applied by the caller.
 */
export function parseCitationToLessonRef(ref: string) {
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

export const DEFAULT_SCRIPTURE_SETTINGS: ScriptureSettings = {
  translation: "kjv",
  apocrypha: "kjva",
};

async function loadLessonRefPassages(
  ref: LessonRef,
  settings: ScriptureSettings,
): Promise<LessonPassage[]> {
  const out: LessonPassage[] = [];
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
  opts: LessonResolverOptions,
): Promise<{
  passages: KjvPassage[];
  ranges: LessonPassage[];
  parsed?: LessonRef;
}> {
  const normalize = opts.normalizeCitation ?? defaultNormalizeCitation;
  const normalized = normalize(segment);
  const expanded = opts.expandEnd
    ? await opts.expandEnd(normalized, async (name) => {
        const meta = getBookMeta(ALL_SCRIPTURE_BOOKS, name);
        return meta ? await loadScriptureBook(settings, meta.abbrev) : null;
      })
    : { ref: normalized };
  const ref = expanded.ref;
  const lesson = parseCitationToLessonRef(ref);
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
  const fallbackRange = (passage: KjvPassage): LessonPassage => ({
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

export async function resolveLessonPassages(
  lesson: string | LessonPair | null | undefined,
  settings: ScriptureSettings = DEFAULT_SCRIPTURE_SETTINGS,
  opts: LessonResolverOptions = {},
): Promise<ResolvedLessonPassage[]> {
  const refs: string[] = [];
  if (typeof lesson === "string") refs.push(lesson);
  else if (lesson) {
    for (const r of [lesson.first, lesson.second]) {
      if (typeof r === "string" && r.length > 0) refs.push(r);
    }
  }
  const results: ResolvedLessonPassage[] = [];
  const normalize = opts.normalizeCitation ?? defaultNormalizeCitation;
  for (const ref of refs) {
    const normalized = normalize(ref);
    try {
      const segments = ref
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean);
      const passages: KjvPassage[] = [];
      const ranges: LessonPassage[] = [];
      let parsed: LessonRef | undefined;
      for (const segment of segments) {
        const resolved = await resolveSegmentPassages(segment, settings, opts);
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
