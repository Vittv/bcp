import type { CalendarDate } from "../calendar/types";
import {
  bcp1962SundayCollectName,
  composeBcp1962ForDate,
  findBcp1962Collect,
} from "./bcp1962.date";
import { titleCaseCollectName } from "./bcp1962.helpers";
import type { Bcp1962LitanyDoc, Bcp1962LitanyNode } from "./bcp1962.types";
import { BCP1962_OFFICE_TEXT, getBcp1962Litany } from "./vendor/bcp1962";

function lordsPrayerNodes(text: string): Array<{
  kind: "text";
  text: string;
  dropCap?: boolean;
  lordsPrayer: true;
  lordsPrayerFirst?: boolean;
  lordsPrayerLast?: boolean;
}> {
  const lines = text
    .split(
      /(?<=\.)\s+(?=Give us this day)|(?<=[.;])\s+(?=And lead us not)|(?<=[.;])\s+(?=For thine is the kingdom)/,
    )
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.map((line, i) => ({
    kind: "text",
    text: line,
    dropCap: i === 0,
    lordsPrayer: true,
    lordsPrayerFirst: i === 0,
    lordsPrayerLast: i === lines.length - 1,
  }));
}

/** compose the 1962 Litany as a standalone office of rubrics and spoken lines. */
export function composeBcp1962Litany(date: CalendarDate): Bcp1962LitanyDoc {
  const lines = getBcp1962Litany().lines;
  const source = composeBcp1962ForDate(date);
  const collectOfDay = findBcp1962Collect([
    source.name,
    bcp1962SundayCollectName(source.observance),
  ]);
  const supplicationStart = lines.findIndex(
    (l) => l.kind === "heading" && l.text === "A Supplication",
  );
  const chrysostomStart = lines.findIndex(
    (l) => l.kind === "heading" && l.text === "A Prayer of Saint Chrysostom",
  );
  const otherPrayersStart = lines.findIndex(
    (l) =>
      l.kind === "rubric" && l.text.startsWith("Other prayers from this Book"),
  );
  // the book prints the supplication after Grace, but its rubric places it before Chrysostom
  const ordered =
    supplicationStart > chrysostomStart && chrysostomStart >= 0
      ? [
          ...lines.slice(0, chrysostomStart),
          ...lines.slice(
            supplicationStart,
            otherPrayersStart > supplicationStart
              ? otherPrayersStart
              : undefined,
          ),
          ...(otherPrayersStart > supplicationStart
            ? lines.slice(otherPrayersStart)
            : []),
          ...lines.slice(chrysostomStart, supplicationStart),
        ]
      : lines;
  return {
    edition: "1962",
    officeName: "The Litany",
    date,
    nodes: ordered.flatMap((line): Bcp1962LitanyNode[] => {
      if (line.kind === "text" && /^2 Corinthians \d/.test(line.text)) {
        return [{ kind: "rubric", text: line.text }];
      }
      if (
        line.kind === "rubric" &&
        line.text === "Then shall follow the Collect of the day."
      ) {
        return [
          { kind: "rubric", text: line.text },
          ...(collectOfDay
            ? [
                {
                  kind: "heading" as const,
                  text: titleCaseCollectName(collectOfDay.name),
                },
                {
                  kind: "text" as const,
                  text: collectOfDay.text,
                  collect: true,
                  dropCap: true,
                },
              ]
            : []),
        ];
      }
      if (
        line.kind === "rubric" &&
        line.text.startsWith("Other prayers from this Book")
      ) {
        return [
          { kind: "rubric", text: line.text, choiceAnchorFor: "litany-prayer" },
          ...(BCP1962_OFFICE_TEXT.common.prayers ?? [])
            .filter((p) => p.id !== "chrysostom")
            .map((p) => ({
              kind: "text" as const,
              text: p.text,
              choiceGroup: "litany-prayer",
              choiceId: p.id,
              choiceLabel: p.title,
            })),
        ];
      }
      if (
        line.kind === "text" &&
        line.text.startsWith("Our Father who art in heaven")
      ) {
        return lordsPrayerNodes(line.text).map((node) => ({
          ...node,
          speaker: undefined,
        }));
      }
      return [{ ...line }];
    }),
  };
}
