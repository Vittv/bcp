import type { Bcp1962OfficeNode } from "./bcp1962.types";
import { lordsPrayerLines } from "./lordPrayer";

// 1979 prints the Lord's Prayer one petition per line, with the doxology on
// its own line where the edition includes it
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
