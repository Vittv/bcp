import type { CalendarDate } from "../../calendar/types";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerTextForForm,
} from "../lordPrayer";
import {
  BCP1962_OFFICE_TEXT,
  getBcp1962Compline,
  getBcp1962FamilyPrayer,
  getBcp1962FixedCollects,
  getBcp1962MidDayOffice,
  getBcp1962PsalmPassage,
} from "../vendor/bcp1962";
import {
  bcp1962SundayCollectName,
  composeBcp1962ForDate,
  findBcp1962Collect,
} from "./date";
import { officeLordPrayerNodes, titleCaseCollectName } from "./helpers";
import type {
  Bcp1962ComposedOffice,
  Bcp1962ComposedSection,
  Bcp1962OfficeId,
  Bcp1962OfficeNode,
} from "./types";

const COMPLINE_READINGS: Record<number, { id: string; label: string }> = {
  11: { id: "jeremiah", label: "Jeremiah 14. 9" },
  13: { id: "matthew", label: "St Matthew 11. 28-30" },
  15: { id: "hebrews", label: "Hebrews 13. 20, 21" },
};
const COMPLINE_COLLECTS: Record<
  number,
  { id: string; label: string; title: string }
> = {
  65: {
    id: "protection",
    label: "Protection",
    title: "The Collect for Protection",
  },
  67: {
    id: "lighten",
    label: "Lighten",
    title: "Lighten our darkness",
  },
};
const COMPLINE_ADDED_PRAYERS: Record<number, { id: string; label: string }> = {
  69: { id: "jesus", label: "O Lord Jesus Christ" },
  70: { id: "look-down", label: "Look down, O Lord" },
  71: { id: "be-present", label: "Be present, O merciful God" },
};

// the printed sentences carry no references; these are the book's texts
const MIDDAY_SCRIPTURE_CITATIONS: Record<number, string> = {
  2: "St John 12. 32",
  4: "Acts 26. 13",
  6: "Acts 10. 9",
};

export function composeBcp1962FixedOffice(
  office: "noonday" | "compline",
  date: CalendarDate,
  lordsPrayerStyle?: LordsPrayerStyle,
): Bcp1962ComposedOffice {
  const source =
    office === "noonday" ? getBcp1962MidDayOffice() : getBcp1962Compline();
  const officeName =
    office === "noonday" ? "Prayers at Mid-day" : "The Order for Compline";
  const daySource = composeBcp1962ForDate(date);
  const dayCollect = findBcp1962Collect([
    daySource.name,
    bcp1962SundayCollectName(daySource.observance),
  ]);
  const nodes: Bcp1962OfficeNode[] = source.lines.flatMap(
    (entry, i): Bcp1962OfficeNode[] => {
      if (office === "compline") {
        if (
          entry.kind === "heading" &&
          entry.text === "Nunc Dimittis" &&
          source.lines[i + 1]?.kind === "text"
        ) {
          return [
            {
              kind: "canticle",
              slot: "first",
              id: "nunc-dimittis",
              title: "Nunc Dimittis",
              text: source.lines[i + 1].text,
              suggested: true,
            },
          ];
        }
        if (
          entry.kind === "text" &&
          source.lines[i - 1]?.kind === "heading" &&
          source.lines[i - 1].text === "Nunc Dimittis"
        ) {
          return [];
        }
        if (i === 36 && entry.kind === "rubric") {
          return [
            { kind: "section-heading", text: "The Apostles' Creed" },
            { kind: "rubric", text: entry.text },
          ];
        }
        if (i === 8 && entry.kind === "rubric") {
          const psalms = ["4", "31:1-6", "91", "134"].flatMap((ref) => {
            const passage = getBcp1962PsalmPassage(ref);
            return passage ? [{ ref, passage }] : [];
          });
          return [
            {
              kind: "section-heading",
              text: "The Psalms",
              menu: "psalm",
            },
            { kind: "rubric", text: entry.text },
            {
              kind: "psalm",
              refs: psalms.map((p) => p.ref),
              passages: psalms,
              gloriaPatri: BCP1962_OFFICE_TEXT.common.gloria_patri,
            },
          ];
        }
        if (i === 9 && entry.kind === "rubric") {
          return [
            {
              kind: "section-heading",
              text: "The Reading",
              menu: "reading",
            },
            { kind: "rubric", text: entry.text },
          ];
        }
        if (i === 38 && entry.kind === "rubric") {
          return [
            { kind: "section-heading", text: "The Prayers" },
            { kind: "rubric", text: entry.text },
          ];
        }
        if (i === 50 && entry.kind === "rubric") {
          return [
            { kind: "section-heading", text: "The Confession" },
            { kind: "rubric", text: entry.text },
          ];
        }
        if (i === 63 && entry.kind === "rubric") {
          return [
            {
              kind: "section-heading",
              text: "The Collect",
              menu: "collect",
            },
            { kind: "rubric", text: entry.text },
          ];
        }
        if ([10, 12, 14, 64, 66].includes(i) && entry.kind === "heading") {
          return [];
        }
        if (entry.kind === "heading" && entry.text === "Anthem") {
          return [];
        }
        if (
          entry.kind === "text" &&
          entry.text.startsWith("Our Father who art in heaven")
        ) {
          const style = lordsPrayerStyle ?? "default";
          const form = lordsPrayerForm(style, "traditional");
          const lp =
            form === "traditional"
              ? entry.text
              : lordsPrayerTextForForm("contemporary", {
                  doxology:
                    /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                      entry.text,
                    ),
                });
          return [
            { kind: "heading", text: "The Lord's Prayer" },
            ...officeLordPrayerNodes(lp),
          ];
        }
        if (entry.kind === "text" && entry.text.startsWith("Anthem. ")) {
          return [
            {
              kind: "text",
              text: entry.text.slice("Anthem. ".length),
              seasonLabel: "Anthem.",
            },
          ];
        }
        if (entry.kind === "text" && COMPLINE_READINGS[i]) {
          const { id, label } = COMPLINE_READINGS[i];
          // the reading text already ends with its citation; the view prints
          // the label dimmed beside it, so keep only one
          const suffix = entry.text.endsWith(`${label}.`) ? `${label}.` : label;
          const text = entry.text.endsWith(suffix)
            ? entry.text.slice(0, -suffix.length).trimEnd()
            : entry.text;
          return [
            {
              kind: "text",
              text,
              choiceGroup: "compline-reading",
              choiceId: id,
              choiceLabel: label,
            },
          ];
        }
        if (i === 68 && entry.kind === "rubric") {
          const dayCollectNodes: Bcp1962OfficeNode[] =
            dayCollect === undefined
              ? []
              : [
                  { kind: "heading", text: "The Collect of the Day" },
                  {
                    kind: "text",
                    text: dayCollect.text,
                    collect: true,
                    dropCap: true,
                  },
                ];
          return [
            ...dayCollectNodes,
            {
              kind: "rubric",
              text: entry.text,
              choiceAnchorFor: "additional-prayer",
            },
          ];
        }
        if (entry.kind === "text" && COMPLINE_COLLECTS[i]) {
          return [
            {
              kind: "text",
              text: entry.text,
              collect: true,
              choiceGroup: "collect",
              choiceId: COMPLINE_COLLECTS[i].id,
              choiceLabel: COMPLINE_COLLECTS[i].label,
              choiceHeading: COMPLINE_COLLECTS[i].title,
            },
          ];
        }
        if (entry.kind === "text" && COMPLINE_ADDED_PRAYERS[i]) {
          return [
            {
              kind: "text",
              text: entry.text,
              collect: true,
              choiceGroup: "prayer",
              choiceId: COMPLINE_ADDED_PRAYERS[i].id,
              choiceLabel: COMPLINE_ADDED_PRAYERS[i].label,
            },
          ];
        }
      }
      if (office === "noonday") {
        if (i === 0 && entry.kind === "rubric") {
          return [];
        }
        if (i === 1 && entry.kind === "text") {
          const style = lordsPrayerStyle ?? "default";
          const form = lordsPrayerForm(style, "traditional");
          const lp =
            form === "traditional"
              ? entry.text
              : lordsPrayerTextForForm("contemporary", {
                  doxology:
                    /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                      entry.text,
                    ),
                });
          return [
            { kind: "heading", text: "The Lord's Prayer" },
            ...officeLordPrayerNodes(lp),
          ];
        }
        if (i === source.lines.length - 1 && entry.kind === "text") {
          const prayers = [
            ...(BCP1962_OFFICE_TEXT.common.prayers ?? [])
              .filter((p) => p.id !== "chrysostom")
              .map((p) => ({
                id: p.id,
                title: p.title,
                text: p.text,
              })),
            ...getBcp1962FixedCollects("morning").map((c) => ({
              id: c.id,
              title: c.title,
              text: c.text,
            })),
          ];
          return [
            {
              kind: "rubric",
              text: entry.text,
              choiceAnchorFor: "midday-prayer",
            },
            ...prayers.map((p) => ({
              kind: "text" as const,
              text: p.text,
              choiceGroup: "midday-prayer",
              choiceId: p.id,
              choiceLabel: p.title,
            })),
          ];
        }
        if (entry.kind === "heading") {
          return [
            {
              kind: "heading",
              text: entry.text,
              scripture: true,
              citation: MIDDAY_SCRIPTURE_CITATIONS[i],
            },
          ];
        }
        if (entry.kind === "text") {
          return [{ kind: "text", text: entry.text, collect: true }];
        }
      }
      if (entry.kind === "rubric" || entry.kind === "heading") {
        return [{ kind: entry.kind, text: entry.text }];
      }
      if (
        entry.kind === "text" &&
        entry.text.startsWith("Our Father who art in heaven")
      ) {
        const style = lordsPrayerStyle ?? "default";
        const form = lordsPrayerForm(style, "traditional");
        const lp =
          form === "traditional"
            ? entry.text
            : lordsPrayerTextForForm("contemporary", {
                doxology:
                  /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                    entry.text,
                  ),
              });
        return officeLordPrayerNodes(lp);
      }
      return [
        {
          kind: "text",
          text: entry.text,
          speaker: entry.speaker === "answer" ? "people" : entry.speaker,
        },
      ];
    },
  );
  return {
    edition: "1962",
    office,
    officeName,
    date,
    title:
      daySource.holyDay ?? (office === "noonday" ? "For Missions" : undefined),
    sections:
      office === "noonday"
        ? [{ key: "prayers", heading: "The Prayers", nodes }]
        : [{ key: "opening", nodes }],
    notes: [],
  };
}

export function composeBcp1962Noonday(
  date: CalendarDate,
  lordsPrayerStyle?: LordsPrayerStyle,
): Bcp1962ComposedOffice {
  return composeBcp1962FixedOffice("noonday", date, lordsPrayerStyle);
}

export function composeBcp1962Compline(
  date: CalendarDate,
  lordsPrayerStyle?: LordsPrayerStyle,
): Bcp1962ComposedOffice {
  return composeBcp1962FixedOffice("compline", date, lordsPrayerStyle);
}

/**
 * Family Prayer is the 1962 book's equivalent of the 1979 daily devotions.
 * The book prints a Morning and an Evening form; the noonday and compline
 * tabs use the nearer of the two.
 */
export function composeBcp1962FamilyPrayer(
  tab: Bcp1962OfficeId,
  date: CalendarDate,
  lordsPrayerStyle?: LordsPrayerStyle,
): Bcp1962ComposedOffice {
  const form = tab === "morning" || tab === "noonday" ? "morning" : "evening";
  const lines = getBcp1962FamilyPrayer(form);
  const source = composeBcp1962ForDate(date);
  const properCollect = findBcp1962Collect([
    source.name,
    bcp1962SundayCollectName(source.observance),
  ]);
  const collectOptions = [
    ...(properCollect
      ? [
          {
            id: "proper",
            label: titleCaseCollectName(properCollect.name),
            text: properCollect.text,
          },
        ]
      : []),
    ...getBcp1962FixedCollects(form).map((c, i) => ({
      id: `fixed-${i}`,
      label: titleCaseCollectName(c.title),
      text: c.text,
    })),
  ];
  let graceCitation: string | undefined;
  const nodes: Bcp1962OfficeNode[] = lines.flatMap(
    (entry, i): Bcp1962OfficeNode[] => {
      const allResponse =
        entry.kind === "text" &&
        lines[i - 1]?.kind === "rubric" &&
        /said by all/i.test(lines[i - 1].text);
      if (
        entry.kind === "heading" &&
        (entry.text === "Morning" ||
          entry.text === "Evening" ||
          entry.text === "Commendation")
      ) {
        return [];
      }
      if (entry.kind === "rubric" || entry.kind === "heading") {
        if (
          entry.kind === "rubric" &&
          entry.text.startsWith("Here may follow the Collect")
        ) {
          return [
            {
              kind: "rubric",
              text: entry.text,
              choiceAnchorFor: "family-collect",
            },
            ...collectOptions.map((c) => ({
              kind: "text" as const,
              text: c.text,
              collect: true,
              choiceGroup: "family-collect",
              choiceId: c.id,
              choiceLabel: c.label,
            })),
          ];
        }
        return [
          entry.kind === "heading"
            ? { kind: "heading", text: entry.text, spaced: true }
            : { kind: "rubric", text: entry.text },
        ];
      }
      if (entry.kind === "text" && /^2 Corinthians \d/.test(entry.text)) {
        graceCitation = entry.text;
        return [];
      }
      if (entry.text.startsWith("The grace of our Lord")) {
        return [{ kind: "text", text: entry.text, citation: graceCitation }];
      }
      if (entry.text.startsWith("Our Father who art in heaven")) {
        const style = lordsPrayerStyle ?? "default";
        const form = lordsPrayerForm(style, "traditional");
        const lp =
          form === "traditional"
            ? entry.text
            : lordsPrayerTextForForm("contemporary", {
                doxology:
                  /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                    entry.text,
                  ),
              });
        return [
          { kind: "heading", text: "The Lord's Prayer" },
          ...officeLordPrayerNodes(lp),
        ];
      }
      if (entry.text.startsWith("WE will lay us down")) {
        // the commendation prints as a prayer with a large initial, not an
        // "All" response
        return [{ kind: "text", text: entry.text, dropCap: true }];
      }
      return [
        {
          kind: "text",
          text: entry.text,
          speaker: allResponse
            ? "all"
            : entry.speaker === "answer"
              ? "people"
              : entry.speaker,
        },
      ];
    },
  );
  return {
    edition: "1962",
    office: tab,
    officeName: `Family Prayers, ${form === "morning" ? "Morning" : "Evening"}`,
    date,
    title: source.holyDay,
    // the opening sentence is a scripture sentence, not a prayer, so it gets
    // no drop cap and stays in its own lead block; the rest is The Prayers
    sections: familySections(nodes),
    notes: [],
  };
}

function familySections(nodes: Bcp1962OfficeNode[]): Bcp1962ComposedSection[] {
  const firstText = nodes.findIndex((node) => node.kind === "text");
  if (firstText !== -1) {
    const node = nodes[firstText];
    if (node.kind === "text") nodes[firstText] = { ...node, dropCap: false };
  }
  const openingEnd = firstText === -1 ? nodes.length : firstText + 1;
  return [
    { key: "opening", nodes: nodes.slice(0, openingEnd) },
    { key: "prayers", heading: "The Prayers", nodes: nodes.slice(openingEnd) },
  ];
}
