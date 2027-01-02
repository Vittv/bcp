import type { CalendarDate } from "../../calendar/types";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerTextForForm,
} from "../lordPrayer";
import { BCP1962_OFFICE_TEXT, getBcp1962Litany } from "../vendor/bcp1962";
import {
  bcp1962SundayCollectName,
  composeBcp1962ForDate,
  findBcp1962Collect,
} from "./date";
import { titleCaseCollectName } from "./helpers";
import type { Bcp1962LitanyDoc, Bcp1962LitanyNode } from "./types";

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
      /(?<=\.)\s+(?=Give us (?:this day|today))|(?<=[.;])\s+(?=(?:And lead us not|Save us from the time of trial))|(?<=[.;])\s+(?=For (?:thine is the kingdom|the kingdom, the power))/,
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
export function composeBcp1962Litany(
  date: CalendarDate,
  opts?: { lordsPrayerStyle?: LordsPrayerStyle },
): Bcp1962LitanyDoc {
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
  let graceCitation: string | undefined;
  return {
    edition: "1962",
    officeName: "The Litany",
    date,
    title: source.holyDay,
    nodes: ordered.flatMap((line): Bcp1962LitanyNode[] => {
      // the Grace is a prayer, not a title
      if (line.kind === "heading" && line.text === "The Grace") return [];
      if (line.kind === "text" && /^2 Corinthians \d/.test(line.text)) {
        graceCitation = line.text;
        return [];
      }
      if (
        line.kind === "text" &&
        line.text.startsWith("The grace of our Lord Jesus Christ")
      ) {
        return [
          {
            kind: "text",
            text: line.text,
            speaker: line.speaker,
            citation: graceCitation,
          },
        ];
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
        const style = opts?.lordsPrayerStyle ?? "default";
        const form = lordsPrayerForm(style, "traditional");
        const prayerText =
          form === "traditional"
            ? line.text
            : lordsPrayerTextForForm("contemporary", {
                doxology:
                  /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                    line.text,
                  ),
              });
        return lordsPrayerNodes(prayerText).map((node) => ({
          ...node,
          speaker: undefined,
        }));
      }
      return [{ ...line }];
    }),
  };
}
