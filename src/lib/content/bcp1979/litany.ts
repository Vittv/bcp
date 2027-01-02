import { resolve } from "../../calendar";
import type { CalendarDate } from "../../calendar/types";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerLinesForForm,
} from "../lordPrayer";
import { litanySchema } from "../schemas";
import type { LitanyLine } from "../types";
import litanyData from "../vendor/bcp1979/litany.min.json";
import { entryForDay } from "./lectionary";

// every edition's Litany maps its vendored lines onto this shape, so the
// shared renderer stays edition-agnostic
export type LitanyNode =
  | {
      kind: "rubric";
      text: string;
      choiceAnchorFor?: string;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
    }
  | {
      kind: "heading";
      text: string;
      /** a title inside a section, not a section of its own */
      subheading?: boolean;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
    }
  | {
      kind: "text";
      text: string;
      speaker?: "minister" | "officiant" | "people" | "all";
      citation?: string;
      dropCap?: boolean;
      lordsPrayer?: boolean;
      lordsPrayerFirst?: boolean;
      lordsPrayerLast?: boolean;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
    };

export type LitanyDoc = {
  officeName: string;
  date: CalendarDate;
  /** the day's proper, when the edition names one */
  title?: string;
  nodes: LitanyNode[];
};

const LITANY: { lines: LitanyLine[] } = litanySchema.parse(litanyData);

export function get1979LitanyLines(): LitanyLine[] {
  return LITANY.lines;
}

// the book prints the Lord's Prayer as one paragraph; one petition per line
// matches the way the daily offices render it
export function lordsPrayerNodes(text: string): LitanyNode[] {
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

export type Bcp1979LitanyDoc = LitanyDoc & {
  edition: "1979";
  officeName: "The Litany";
};

/** compose the 1979 Great Litany as a standalone office of fixed text. */
export function composeBcp1979Litany(
  date: CalendarDate,
  opts?: { lordsPrayerStyle?: LordsPrayerStyle },
): Bcp1979LitanyDoc {
  const nodes: LitanyNode[] = [];
  const graceTail: LitanyNode[] = [];
  LITANY.lines.forEach((line, i) => {
    if (i === 99) {
      // the ending is one choice under the Conclusion, not two sections
      nodes.push({ kind: "heading", text: "Conclusion" });
      nodes.push({ kind: "rubric", text: line.text });
      nodes.push({
        kind: "rubric",
        text: "",
        choiceAnchorFor: "litany-ending",
      });
      return;
    }
    // the Grace is a prayer, not a heading
    if (i === 103) return;
    let mapped: LitanyNode[];
    if (
      line.kind === "text" &&
      line.text.startsWith("Our Father, who art in heaven")
    ) {
      const style = opts?.lordsPrayerStyle ?? "default";
      const lines =
        style === "default"
          ? line.text
              .split(
                /(?<=\.)\s+(?=Give us this day)|(?<=[.;])\s+(?=And lead us not)|(?<=[.;])\s+(?=For thine is the kingdom)/,
              )
              .map((part) => part.trim())
              .filter(Boolean)
          : lordsPrayerLinesForForm(lordsPrayerForm(style, "traditional"), {
              doxology:
                /for th(e|ine) (is the )?kingdom|the kingdom, the power/i.test(
                  line.text,
                ),
            }).map((part) => part.replace(/\s*\n\s*/g, " ").trim());
      mapped = lines.map((part, index) => ({
        kind: "text",
        text: part,
        dropCap: index === 0,
        lordsPrayer: true,
        lordsPrayerFirst: index === 0,
        lordsPrayerLast: index === lines.length - 1,
      }));
    } else if (
      line.kind === "text" &&
      line.speaker === "officiant" &&
      line.text.startsWith("Let us pray. ")
    ) {
      const rest = line.text.slice("Let us pray. ".length).trimStart();
      const split: LitanyNode[] = [
        { kind: "text", text: "Let us pray.", speaker: "officiant" },
      ];
      if (rest) split.push({ kind: "text", text: rest, dropCap: true });
      mapped = split;
    } else {
      mapped = [{ ...line }];
    }

    const choice =
      i >= 100 && i <= 101
        ? {
            choiceGroup: "litany-ending",
            choiceId: "collect",
            choiceLabel: "Collect",
          }
        : i >= 105 && i <= 122
          ? {
              choiceGroup: "litany-ending",
              choiceId: "supplication",
              choiceLabel: "Supplication for Times of Trouble",
            }
          : undefined;

    // the ending titles read under the Conclusion, not as sections
    if (i === 100 || i === 105) {
      mapped = mapped.map((node) =>
        node.kind === "heading" ? { ...node, subheading: true } : node,
      );
    }

    const target = i >= 102 && i <= 104 ? graceTail : nodes;
    for (const node of mapped) {
      target.push(choice ? { ...node, ...choice } : node);
    }
  });
  nodes.push(...graceTail);

  return {
    edition: "1979",
    officeName: "The Litany",
    date,
    title: entryForDay(resolve(date))?.title,
    nodes,
  };
}
