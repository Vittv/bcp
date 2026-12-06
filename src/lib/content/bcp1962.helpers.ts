import type { Bcp1962OfficeNode } from "./bcp1962.types";
import { lordsPrayerLines } from "./lordPrayer";

// 1979 prints the Lord's Prayer one petition per line, with the doxology on
// its own line where the edition includes it
export function titleCaseCollectName(name: string): string {
  if (name !== name.toUpperCase()) return name;
  const small = new Set([
    "a",
    "an",
    "and",
    "after",
    "at",
    "for",
    "in",
    "of",
    "on",
    "the",
    "to",
    "with",
  ]);
  return name
    .toLowerCase()
    .split(/\s+/)
    .map((word, i) => {
      if (i > 0 && small.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function officeLordPrayerNodes(text: string): Bcp1962OfficeNode[] {
  const lines = lordsPrayerLines(text);
  return lines.map((line, i) => ({
    kind: "text" as const,
    text: line,
    lordsPrayer: true,
    lordsPrayerFirst: i === 0,
    lordsPrayerLast: i === lines.length - 1,
  }));
}
