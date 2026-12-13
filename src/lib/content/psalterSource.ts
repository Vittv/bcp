import type { PsalmPassage } from "./types";

/**
 * one edition's psalter as shared code sees it: the psalm numbers the book
 * actually prints, plus its passage, verse count and opening line. every
 * edition supplies one from its own folder, so shared code never branches.
 */
export type PsalterSource = {
  numbers(): number[];
  passage(psalm: number): PsalmPassage | undefined;
  verseCount(psalm: number): number;
  incipit(psalm: number): string;
};

/** the opening line from a psalm's first verses, trimmed to a short incipit. */
export function incipitFromVerses(
  verses: Record<string, string> | undefined,
): string {
  const first = Object.entries(verses ?? {}).sort(
    ([a], [b]) => Number(a) - Number(b),
  )[0];
  if (!first) return "";
  const text = first[1].replace(/[/*]/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 60 ? `${text.slice(0, 57).trimEnd()}…` : text;
}
