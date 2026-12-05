import type { Bcp1662ResolvedPassage } from "./bcp1662.types";
import type { ScriptureSettings } from "./bible";
import {
  ALL_SCRIPTURE_BOOKS,
  getScripturePassagesFromDolRef,
  loadScriptureBook,
} from "./bible";
import { getBookMeta, getPassageFromDolRef, parseDolRef } from "./scripture";
import type { KjvPassage } from "./types";
import type { Bcp1662LessonPair } from "./vendor/bcp1662";
import { normalizeBcp1662LessonRef } from "./vendor/bcp1662";

export const DEFAULT_BCP1662_SCRIPTURE_SETTINGS: ScriptureSettings = {
  translation: "kjv",
  apocrypha: "kjva",
};

/**
 * Resolve 1662 lesson strings to scripture passages using the app's scripture
 * loaders (normalized refs). Best-effort: unparseable/unavailable refs return
 * empty passages with an error note.
 */
export function splitLessonSegments(ref: string): string[] {
  // Split on semicolons (1662 tables use ";" to separate readings/ranges).
  return ref
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function resolveSegmentPassages(
  segment: string,
  settings: ScriptureSettings,
): Promise<KjvPassage[]> {
  const seg = segment.trim();
  const parsed = parseDolRef(ALL_SCRIPTURE_BOOKS, seg);

  // Single-chapter books may be referenced by book name only (e.g. "2 John", "Jude").
  if (!parsed) {
    const meta = getBookMeta(ALL_SCRIPTURE_BOOKS, seg);
    if (meta && meta.chapters === 1) {
      const book = await loadScriptureBook(settings, meta.abbrev);
      if (!book) return [];
      const chapterKey = Object.keys(book.verses)[0] ?? "1";
      const verses = book.verses[chapterKey];
      if (!verses) return [];
      const nums = Object.keys(verses)
        .map((k) => Number.parseInt(k, 10))
        .sort((a, b) => a - b);
      return [
        {
          book: book.book,
          abbrev: book.abbrev,
          testament: book.testament,
          chapter: Number.parseInt(chapterKey, 10) || 1,
          verses: nums.map((n) => ({ number: n, text: verses[String(n)] })),
        },
      ];
    }
    return [];
  }

  // Whole-chapter (or whole-book chapter) refs: "Genesis 1", "Ps 119"
  const chapterOnly =
    parsed.verseStart === undefined &&
    parsed.verseEnd === undefined &&
    parsed.endChapter === undefined &&
    !/[:,\-\u2013]/.test(seg.replace(/^\d?\s?[A-Za-z.]+\s+\d*$/, (m) => m));

  if (chapterOnly) {
    const passage = await getPassageFromDolRef(
      ALL_SCRIPTURE_BOOKS,
      (b) => loadScriptureBook(settings, b),
      seg,
    );
    return passage ? [passage] : [];
  }

  const passages = await getScripturePassagesFromDolRef(settings, seg);
  if (passages.length > 0) return passages;

  // Fallback: try direct single-range resolution.
  const passage = await getPassageFromDolRef(
    ALL_SCRIPTURE_BOOKS,
    (b) => loadScriptureBook(settings, b),
    seg,
  );
  return passage ? [passage] : [];
}

export async function resolveBcp1662LessonToPassages(
  lesson: string | Bcp1662LessonPair | null | undefined,
  parseAndLoad: (ref: string) => Promise<{
    passage: KjvPassage | null;
    passages?: KjvPassage[];
    error?: string;
  }>,
): Promise<Bcp1662ResolvedPassage[]> {
  if (lesson == null) return [];
  if (typeof lesson === "string") {
    const normalized = normalizeBcp1662LessonRef(lesson);
    const out = await parseAndLoad(normalized);
    const passages = out.passages ?? (out.passage ? [out.passage] : []);
    return [
      {
        ref: lesson,
        normalized,
        passage: out.passage ?? passages[0] ?? null,
        passages,
        error: out.error,
      },
    ];
  }
  const refs = [lesson.first, lesson.second].filter(
    (r): r is string => typeof r === "string" && r.length > 0,
  );
  const results: Bcp1662ResolvedPassage[] = [];
  for (const r of refs) {
    const normalized = normalizeBcp1662LessonRef(r);
    const out = await parseAndLoad(normalized);
    const passages = out.passages ?? (out.passage ? [out.passage] : []);
    results.push({
      ref: r,
      normalized,
      passage: out.passage ?? passages[0] ?? null,
      passages,
      error: out.error,
    });
  }
  return results;
}

export async function resolveBcp1662LessonPassages(
  lesson: string | Bcp1662LessonPair | null | undefined,
  settings: ScriptureSettings = DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
): Promise<Bcp1662ResolvedPassage[]> {
  return resolveBcp1662LessonToPassages(lesson, async (ref) => {
    try {
      const segments = splitLessonSegments(ref);
      const all: KjvPassage[] = [];
      for (const seg of segments) {
        const ps = await resolveSegmentPassages(seg, settings);
        all.push(...ps);
      }
      if (all.length === 0) {
        return { passage: null, passages: [], error: "unresolved reference" };
      }
      return { passage: all[0] ?? null, passages: all };
    } catch (e) {
      return {
        passage: null,
        passages: [],
        error: e instanceof Error ? e.message : "failed to resolve",
      };
    }
  });
}

/** Compose and resolve a 1662 office for a date (lessons to passages, psalms from propers or monthly cycle). */
