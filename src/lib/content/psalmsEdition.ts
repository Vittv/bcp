import type { CalendarEdition } from "../calendar/types";
import {
  psalmIncipit,
  psalmNumbers,
  psalmPassage,
  psalmVerseCount,
} from "./psalter";
import type { PsalmPassage } from "./types";
import { BCP1662_PSALTER, getBcp1662PsalmPassage } from "./vendor/bcp1662";
import {
  BCP1662IE_PSALTER,
  getBcp1662iePsalmPassage,
} from "./vendor/bcp1662ie";
import { BCP1962_PSALTER, getBcp1962PsalmPassage } from "./vendor/bcp1962";

function olderPsalter(edition: "1962" | "1662") {
  return edition === "1962" ? BCP1962_PSALTER : BCP1662_PSALTER;
}

function incipitFromVerses(verses: Record<string, string> | undefined): string {
  const first = Object.entries(verses ?? {}).sort(
    ([a], [b]) => Number(a) - Number(b),
  )[0];
  if (!first) return "";
  const text = first[1].replace(/[/*]/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 60 ? `${text.slice(0, 57).trimEnd()}…` : text;
}

// the canonical psalm numbers each book actually prints; the 1962 psalter
// omits Psalm 58, so its picker has 149 rows rather than 150
export function editionPsalmNumbers(edition: CalendarEdition): number[] {
  if (edition === "1979") return psalmNumbers();
  if (edition === "1662ie") {
    return Object.keys(BCP1662IE_PSALTER)
      .filter((key) => /^\d+$/.test(key))
      .map(Number)
      .sort((a, b) => a - b);
  }
  return Object.keys(olderPsalter(edition))
    .map(Number)
    .sort((a, b) => a - b);
}

export function editionPsalmPassage(
  edition: CalendarEdition,
  psalm: number,
): PsalmPassage | undefined {
  if (edition === "1979") return psalmPassage({ psalm });
  const ref = String(psalm);
  if (edition === "1662ie") return getBcp1662iePsalmPassage(ref);
  return edition === "1962"
    ? getBcp1962PsalmPassage(ref)
    : getBcp1662PsalmPassage(ref);
}

export function editionPsalmVerseCount(
  edition: CalendarEdition,
  psalm: number,
): number {
  if (edition === "1979") return psalmVerseCount(psalm);
  return editionPsalmPassage(edition, psalm)?.verses.length ?? 0;
}

export function editionPsalmIncipit(
  edition: CalendarEdition,
  psalm: number,
): string {
  if (edition === "1979") return psalmIncipit(psalm) ?? "";
  if (edition === "1662ie") {
    const entry = BCP1662IE_PSALTER[String(psalm)];
    return entriesFrom(entry);
  }
  return incipitFromVerses(
    olderPsalter(edition)[String(psalm)]?.parts[0]?.verses,
  );
}

function entriesFrom(
  entry: (typeof BCP1662IE_PSALTER)[string] | undefined,
): string {
  if (!entry || !("parts" in entry)) return "";
  return incipitFromVerses(entry.parts[0]?.verses);
}
