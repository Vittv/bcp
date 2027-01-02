/**
 * 1662 International Edition Daily Office composition. Calendar appointments
 * and lesson resolutions reuse the 1662 tables; every spoken line comes from
 * the licensed IE text in vendor/bcp1662ie. See that directory's PROVENANCE.md.
 */
import {
  adventSunday,
  athanasianCreedDay,
  resolveBcp1662Observance,
} from "../../calendar/bcp1662";
import { sundayOnOrBefore, toDays } from "../../calendar/date";
import { feastsForEasterYear } from "../../calendar/feasts";
import { holyDaySlugForName } from "../../calendar/holyDaySlug";
import { easterYear, seasonFor } from "../../calendar/season";
import type { CalendarDate } from "../../calendar/types";
import {
  type Bcp1662ComposedOffice,
  type Bcp1662ComposedSection,
  type Bcp1662OfficeNode,
  type Bcp1662ResolvedOffice,
  composeBcp1662ForDate,
  DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
  resolveBcp1662OfficeForDate,
} from "../bcp1662";
import type { ScriptureSettings } from "../bible";
import type { LitanyDoc, LitanyNode } from "../litany";
import { lordsPrayerNodes } from "../litany";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerLines,
  lordsPrayerTextForForm,
} from "../lordPrayer";
import type { Bcp1662Office } from "../vendor/bcp1662";
import { getBcp1662ProperCollect } from "../vendor/bcp1662";
import {
  BCP1662IE_LITANY,
  BCP1662IE_OFFICES,
  BCP1662IE_PRAYERS,
  getBcp1662ieCanticle,
  getBcp1662ieFixedCollects,
  getBcp1662ieOccasionalPrayers,
  getBcp1662ieOfficeText,
  getBcp1662ieProperCollect,
  getBcp1662ieProperCollectForDate,
  getBcp1662iePsalmPassages,
} from "../vendor/bcp1662ie";

// prepared vendor data for external consumers
export {
  BCP1662IE_OFFICES,
  BCP1662IE_PROPER_COLLECTS,
  BCP1662IE_PSALTER,
  getBcp1662ieProperCollect,
  getBcp1662iePsalmPassage,
  getBcp1662iePsalmPassages,
} from "../vendor/bcp1662ie";

export type Bcp1662ieOffice = Bcp1662Office;
export type Bcp1662ieResolvedOffice = Bcp1662ResolvedOffice;
export type Bcp1662ieComposedOffice = Omit<Bcp1662ComposedOffice, "edition"> & {
  edition: "1662ie";
};

// the IE site appoints Benedicite in Advent and from Septuagesima through
// Holy Week, with Te Deum on the other days
function firstCanticleAfterLesson(
  date: CalendarDate,
): "benedicite" | "te-deum" {
  const season = seasonFor(date);
  if (season === "advent" || season === "lent" || season === "holy-week") {
    return "benedicite";
  }
  if (season === "epiphany") {
    const easter = feastsForEasterYear(easterYear(date)).easter;
    if (toDays(date) >= easter - 63) return "benedicite";
  }
  return "te-deum";
}

function isoDate(date: CalendarDate): string {
  return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

// the prayers the IE prints by default before the Grace; the rest stay pickable
const DEFAULT_MISSION_PRAYER_IDS = new Set([
  "prayer-a-prayer-for-all-those-in-civil-authority",
  "prayer-a-prayer-for-the-clergy-and-people",
  "prayer-a-prayer-of-st-chrysostom",
]);

function normalizeCollectText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// the printed titles are "Collect for Peace" and so on; the app uses the
// book's ordinals as headings, as in the other editions
const FIXED_COLLECT_TITLES: Record<string, string> = {
  "morning-peace": "The Second Collect, for Peace",
  "morning-grace": "The Third Collect, for Grace",
  "evening-peace": "The Second Collect at Evening Prayer",
  "evening-grace": "The Third Collect, for Aid against All Perils",
};

function psalmRefsForResolved(resolved: Bcp1662ieResolvedOffice): string[] {
  if (resolved.psalms && resolved.psalms.length > 0) {
    return resolved.psalms.map((n) => `Psalm ${n}`);
  }
  return (resolved.monthlyPsalms ?? []).map((r) =>
    /^\d/.test(r) ? `Psalm ${r}` : r,
  );
}

function isInAdventSeason(date: CalendarDate): boolean {
  const advent = adventSunday(date.year);
  const d = Date.UTC(date.year, date.month - 1, date.day);
  const a = Date.UTC(advent.year, advent.month - 1, advent.day);
  const christmas = Date.UTC(date.year, 11, 25);
  return d >= a && d < christmas;
}

export function bcp1662ieCollectNameForDate(
  date: CalendarDate,
): string | undefined {
  const composed = composeBcp1662ForDate(date);
  const holyDayName =
    composed.observance.holyDay ?? composed.observance.properHolyDayName;
  const candidates = [
    composed.observance.holyDay,
    composed.observance.properSundayName,
  ].filter((n): n is string => typeof n === "string" && n.length > 0);
  let collect = candidates
    .map((name) => getBcp1662ieProperCollect(name))
    .find((c) => c !== undefined);
  if (!collect) {
    const byDate = getBcp1662ieProperCollectForDate(isoDate(date));
    const holyDay1662 =
      holyDayName === undefined
        ? undefined
        : (getBcp1662ieProperCollect(holyDayName) ??
          (() => {
            const c = getBcp1662ProperCollect(holyDayName);
            return c ? { name: c.name, date: "", text: c.text } : undefined;
          })());
    const byDateIsSunday = /sunday/i.test(byDate?.name ?? "");
    if (
      holyDay1662 &&
      byDateIsSunday &&
      holyDayName &&
      !/sunday/i.test(holyDayName)
    ) {
      collect = holyDay1662;
    } else {
      collect = byDate ?? holyDay1662 ?? undefined;
    }
  }
  if (!collect) {
    collect = getBcp1662ieProperCollectForDate(isoDate(sundayOnOrBefore(date)));
  }
  if (!collect) {
    collect = candidates
      .map((name) => {
        const c = getBcp1662ProperCollect(name);
        return c ? { name: c.name, date: "", text: c.text } : undefined;
      })
      .find((c) => c !== undefined);
  }
  if (!collect) {
    const prevSunday = sundayOnOrBefore(date);
    const sundayObs = resolveBcp1662Observance(prevSunday);
    const sundayNames = [
      sundayObs.holyDay,
      sundayObs.properSundayName,
      sundayObs.properHolyDayName,
    ].filter((n): n is string => typeof n === "string" && n.length > 0);
    collect = sundayNames
      .map((name) => {
        const c = getBcp1662ProperCollect(name);
        return c ? { name: c.name, date: "", text: c.text } : undefined;
      })
      .find((c) => c !== undefined);
  }
  return collect?.name;
}

/** Resolve IE appointments and lessons. The appointed tables are the 1662 ones. */
export function resolveBcp1662ieOfficeForDate(
  date: CalendarDate,
  office: Bcp1662ieOffice,
  settings: ScriptureSettings = DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
): Promise<Bcp1662ieResolvedOffice> {
  return resolveBcp1662OfficeForDate(date, office, settings);
}

/** Build a sectioned IE office document from resolved appointments and text. */
export function composeBcp1662ieOffice(
  date: CalendarDate,
  office: Bcp1662ieOffice,
  resolved: Bcp1662ieResolvedOffice,
  composed = composeBcp1662ForDate(date),
  lordsPrayerStyle?: LordsPrayerStyle,
): Bcp1662ieComposedOffice {
  const common = BCP1662IE_OFFICES.common;
  const officeDef = getBcp1662ieOfficeText(office);
  const officeName =
    officeDef?.name ?? (office === "morning" ? "Matins" : "Evensong");
  const title =
    resolved.name ??
    composed.observance.holyDay ??
    composed.observance.properSundayName;

  const openingNodes: Bcp1662OfficeNode[] = [];
  for (const sentence of common.openingSentences ?? []) {
    openingNodes.push({
      kind: "text",
      text: sentence.text,
      citation: sentence.citation,
    });
  }
  openingNodes.push({ kind: "section-heading", text: "Confession of Sin" });
  if (common.exhortation) {
    openingNodes.push({ kind: "text", text: common.exhortation });
  }
  if (common.confession) {
    // the IE page prints the confession in short lines; one paragraph reads
    // like the 1662 office and keeps every word of the licensed text
    openingNodes.push({
      kind: "text",
      text: common.confession.replace(/\s*\n\s*/g, " "),
    });
  }
  const noPriestCollect = getBcp1662ieProperCollect(
    "Twenty-first Sunday after Trinity",
  );
  if (noPriestCollect) {
    openingNodes.push({
      kind: "text",
      text: noPriestCollect.text,
      choiceGroup: "absolution",
      choiceId: "no-priest",
      choiceLabel: "Collect for the Twenty-first Sunday after Trinity",
      choiceHeading: "The Collect for the Twenty-first Sunday after Trinity",
    });
  }
  openingNodes.push({
    kind: "text",
    text: common.absolution_priest,
    choiceGroup: "absolution",
    choiceId: "priest",
    choiceLabel: "The Absolution",
    choiceHeading: "The Absolution",
  });
  openingNodes.push({ kind: "section-heading", text: "The Prayers" });
  openingNodes.push({ kind: "heading", text: "The Lord's Prayer" });
  const openingPrayer = common.lords_prayer ?? "";
  const openingForm = lordsPrayerForm(
    lordsPrayerStyle ?? "default",
    "traditional",
  );
  const openingText =
    openingForm === "traditional"
      ? openingPrayer
      : lordsPrayerTextForForm("contemporary", {
          doxology:
            /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
              openingPrayer,
            ),
        });
  for (const line of lordsPrayerLines(openingText)) {
    openingNodes.push({ kind: "text", text: line });
  }
  for (const v of officeDef?.openingVersicles ?? []) {
    openingNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
  }
  if (office === "morning" && common.venite) {
    if (common.venite.rubric) {
      openingNodes.push({ kind: "rubric", text: common.venite.rubric });
    }
    openingNodes.push({
      kind: "heading",
      text: common.venite.title,
      spaced: true,
    });
    openingNodes.push({ kind: "text", text: common.venite.text });
    if (common.gloria_patri) {
      openingNodes.push({ kind: "text", text: common.gloria_patri });
    }
  }

  const psalmRefList = psalmRefsForResolved(resolved);
  const psalmInputRefs =
    resolved.psalms && resolved.psalms.length > 0
      ? resolved.psalms.map(String)
      : (resolved.monthlyPsalms ?? []);
  const psalmPassages = psalmInputRefs.flatMap((ref) => {
    const passage = getBcp1662iePsalmPassages([ref])[0];
    return passage ? [{ ref, passage }] : [];
  });
  const psalmNodes: Bcp1662OfficeNode[] =
    psalmRefList.length > 0
      ? [
          {
            kind: "psalm",
            refs: psalmRefList,
            passages: psalmPassages,
            source: resolved.psalmsSource,
            gloriaPatri: common.gloria_patri,
          },
          ...(psalmPassages.length === 0
            ? [
                {
                  kind: "placeholder" as const,
                  key: "psalm-text",
                  text: "Psalm text is not available in the 1662 International Edition for the appointed psalms.",
                },
              ]
            : []),
        ]
      : [
          {
            kind: "placeholder",
            key: "psalm-text",
            text: "No psalms resolved for this date.",
          },
        ];

  const lessonsAndCanticles: Bcp1662OfficeNode[] = [];
  const lessonSlots: Array<
    ["first" | "second", string, "afterFirst" | "afterSecond"]
  > = [
    ["first", "First Lesson", "afterFirst"],
    ["second", "Second Lesson", "afterSecond"],
  ];
  for (let i = 0; i < lessonSlots.length; i++) {
    const [slot, label, canticleKey] = lessonSlots[i];
    const lesson = resolved.lessons[i];
    if (lesson) {
      lessonsAndCanticles.push({
        kind: "lesson",
        slot,
        label,
        ref: lesson.ref ?? undefined,
        normalized: lesson.normalized,
        passages: lesson.passages,
        error: lesson.error,
      });
    } else {
      lessonsAndCanticles.push({
        kind: "rubric",
        text: `${label}: no lesson appointed or resolved.`,
      });
    }
    let ids =
      canticleKey === "afterFirst"
        ? (officeDef?.canticles?.afterFirst ?? [])
        : (officeDef?.canticles?.afterSecond ?? []);
    if (
      canticleKey === "afterFirst" &&
      office === "morning" &&
      ids.includes("benedicite")
    ) {
      const preferred = firstCanticleAfterLesson(date);
      ids = [preferred, ...ids.filter((id) => id !== preferred)];
    }
    const canticles = ids.flatMap((id) => {
      const canticle = getBcp1662ieCanticle(id);
      return canticle ? [canticle] : [];
    });
    for (let j = 0; j < canticles.length; j++) {
      const canticle = canticles[j];
      lessonsAndCanticles.push({
        kind: "canticle",
        slot,
        id: canticle.id,
        title: canticle.title,
        rubric: canticle.rubric,
        text: canticle.text,
        suggested: j === 0,
      });
    }
  }

  const useAthanasian =
    office === "morning" && athanasianCreedDay(composed.observance);
  const creedNodes: Bcp1662OfficeNode[] = [
    {
      kind: "creed",
      id: "apostles",
      title: "The Apostles' Creed",
      text: common.apostles_creed,
      suggested: !useAthanasian,
    },
  ];
  if (common.athanasian_creed) {
    creedNodes.push({
      kind: "creed",
      id: "athanasian",
      title: "The Creed of Saint Athanasius",
      text: common.athanasian_creed,
      suggested: useAthanasian,
    });
  }

  const prayersNodes: Bcp1662OfficeNode[] = [];
  const preces = officeDef?.preces ?? [];
  // the IE page prints one run of versicles with the Lord's Prayer after the
  // Kyrie; suffrages are already in that run, so do not print them twice
  const kyrieEnd = preces.findIndex((v) =>
    v.text.startsWith("O Lord, show thy mercy"),
  );
  const suffragesStart = kyrieEnd >= 0 ? kyrieEnd : preces.length;
  for (const v of preces.slice(0, suffragesStart)) {
    prayersNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
  }
  prayersNodes.push({ kind: "heading", text: "The Lord's Prayer" });
  const prayer = common.lords_prayer_opening ?? common.lords_prayer ?? "";
  const form = lordsPrayerForm(lordsPrayerStyle ?? "default", "traditional");
  const prayerText =
    form === "traditional"
      ? prayer
      : lordsPrayerTextForForm("contemporary", {
          doxology:
            /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
              prayer,
            ),
        });
  for (const line of lordsPrayerLines(prayerText)) {
    prayersNodes.push({ kind: "text", text: line });
  }
  // the IE prints no separate rule here; the heading is an app aid, as in the
  // other editions, and the versicles below are the ones the IE supplies
  prayersNodes.push({ kind: "section-heading", text: "Suffrages" });
  for (const v of preces.slice(suffragesStart)) {
    prayersNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
  }

  const holyDayName =
    composed.observance.holyDay ?? composed.observance.properHolyDayName;
  const candidates = [
    title,
    resolved.name,
    composed.observance.holyDay,
    composed.observance.properSundayName,
  ].filter((n): n is string => typeof n === "string" && n.length > 0);
  let collect = candidates
    .map((name) => getBcp1662ieProperCollect(name))
    .find((c) => c !== undefined);
  if (!collect) {
    const byDate = getBcp1662ieProperCollectForDate(isoDate(date));
    const holyDay1662 =
      holyDayName === undefined
        ? undefined
        : (getBcp1662ieProperCollect(holyDayName) ??
          (() => {
            const c = getBcp1662ProperCollect(holyDayName);
            return c ? { name: c.name, date: "", text: c.text } : undefined;
          })());
    const byDateIsSunday = /sunday/i.test(byDate?.name ?? "");
    if (
      holyDay1662 &&
      byDateIsSunday &&
      holyDayName &&
      !/sunday/i.test(holyDayName)
    ) {
      collect = holyDay1662;
    } else {
      collect = byDate ?? holyDay1662 ?? undefined;
    }
  }
  if (!collect) {
    collect = getBcp1662ieProperCollectForDate(isoDate(sundayOnOrBefore(date)));
  }
  if (!collect) {
    collect = candidates
      .map((name) => {
        const c = getBcp1662ProperCollect(name);
        return c ? { name: c.name, date: "", text: c.text } : undefined;
      })
      .find((c) => c !== undefined);
  }
  if (!collect) {
    const prevSunday = sundayOnOrBefore(date);
    const sundayObs = resolveBcp1662Observance(prevSunday);
    const sundayNames = [
      sundayObs.holyDay,
      sundayObs.properSundayName,
      sundayObs.properHolyDayName,
    ].filter((n): n is string => typeof n === "string" && n.length > 0);
    collect = sundayNames
      .map((name) => {
        const c = getBcp1662ProperCollect(name);
        return c ? { name: c.name, date: "", text: c.text } : undefined;
      })
      .find((c) => c !== undefined);
  }

  const collectNodes: Bcp1662OfficeNode[] = [
    { kind: "section-heading", text: "The Collect", menu: "collect" },
  ];
  if (collect) {
    const holyDaySlug = holyDayName
      ? (holyDaySlugForName(collect.name) ?? holyDaySlugForName(holyDayName))
      : undefined;
    collectNodes.push({
      kind: "text",
      text: collect.text,
      choiceGroup: "collect",
      choiceId: "collect-of-the-day",
      choiceLabel: "Collect of the Day",
      choiceHeading: "The Collect of the Day",
      choiceRubric: collect.name,
      choiceRubricSlug: holyDaySlug,
    });
    if (isInAdventSeason(date)) {
      const advent1 = getBcp1662ieProperCollect("First Sunday of Advent");
      if (advent1 && advent1.text !== collect.text) {
        collectNodes.push({
          kind: "text",
          text: advent1.text,
          choiceGroup: "collect",
          choiceId: "advent-collect",
          choiceLabel: advent1.name ?? "First Sunday of Advent",
        });
      }
    }
  } else {
    collectNodes.push({
      kind: "placeholder",
      key: "collect-day",
      text: "Collect of the day is not available in the 1662 International Edition text.",
      choiceGroup: "collect",
      choiceId: "collect-of-the-day",
    });
  }
  if (holyDayName && collect?.name !== holyDayName) {
    const holyCollect =
      getBcp1662ieProperCollect(holyDayName) ??
      getBcp1662ProperCollect(holyDayName);
    const sameText =
      !!holyCollect &&
      !!collect &&
      normalizeCollectText(holyCollect.text) ===
        normalizeCollectText(collect.text);
    if (holyCollect && !sameText) {
      const holyDaySlug = holyDaySlugForName(holyDayName);
      collectNodes.push({
        kind: "text",
        text: holyCollect.text,
        choiceGroup: "collect",
        choiceId: "holy-day-collect",
        choiceLabel: `Collect for ${holyDayName}`,
        choiceHeading: `The Collect for ${holyDayName}`,
        choiceRubric: holyDayName,
        choiceRubricSlug: holyDaySlug,
      });
    }
  }
  // the book prints these in sequence after the collect of the day, so they
  // are not alternatives in a picker
  for (const c of getBcp1662ieFixedCollects(office)) {
    collectNodes.push({
      kind: "text",
      text: c.text,
      choiceGroup: "collect",
      choiceId: c.id,
      choiceLabel: c.title,
      choiceHeading: FIXED_COLLECT_TITLES[c.id] ?? c.title,
    });
  }

  const closingNodes: Bcp1662OfficeNode[] = [];
  closingNodes.push({
    kind: "section-heading",
    text: "Prayers and Intercessions",
    menu: "mission",
  });
  if (BCP1662IE_PRAYERS.rubric) {
    closingNodes.push({ kind: "rubric", text: BCP1662IE_PRAYERS.rubric });
  }
  // mission prayers only; the IE does not present the general thanksgiving here
  for (const p of getBcp1662ieOccasionalPrayers()) {
    if (p.group !== "Prayers") continue;
    closingNodes.push({
      kind: "occasional",
      id: p.id,
      title: p.title,
      text: p.text,
      group: p.group,
      suggested: DEFAULT_MISSION_PRAYER_IDS.has(p.id),
    });
  }
  closingNodes.push({
    kind: "text",
    text: common.grace,
    citation: "2 Corinthians 13:14",
  });

  const sections: Bcp1662ComposedSection[] = [
    { key: "opening", nodes: openingNodes },
    { key: "psalms", heading: "Psalms", nodes: psalmNodes },
    {
      key: "lessons",
      heading: "The Lessons",
      nodes: lessonsAndCanticles,
    },
    {
      key: "creed",
      heading: "The Creed",
      nodes: creedNodes,
    },
    { key: "prayers", heading: "The Prayers", nodes: prayersNodes },
    { key: "collects", nodes: collectNodes },
    { key: "closing", nodes: closingNodes },
  ];

  return {
    edition: "1662ie",
    office,
    officeName,
    date,
    observance: composed.observance,
    title,
    sections,
    // the shared tables' appointment notes describe the older book's rubrics,
    // so the IE office prints no footer notes
    notes: [],
  };
}

export type Bcp1662ieLitanyDoc = LitanyDoc & {
  edition: "1662ie";
  officeName: "The Litany";
};

// the IE page prints no headings, so these app aids follow the 1662 litany
const LITANY_HEADINGS: Array<{ title: string; at: (text: string) => boolean }> =
  [
    {
      title: "The Invocations",
      at: (text) => text.startsWith("O God the Father of heaven"),
    },
    {
      title: "The Deprecation",
      at: (text) => text.startsWith("From all evil and mischief"),
    },
    {
      title: "The Supplication",
      at: (text) => text.startsWith("We sinners do beseech thee"),
    },
    {
      title: "The Lord's Prayer",
      at: (text) => text.startsWith("Our Father, who art in heaven"),
    },
    {
      title: "The Collects and Versicles",
      at: (text) => text === "Let us pray.",
    },
    {
      title: "A Prayer of Saint Chrysostom",
      at: (text) => text.startsWith("Almighty God, who hast given us grace"),
    },
  ];

/** compose the IE Litany as a standalone office of fixed text. */
export function composeBcp1662ieLitany(
  date: CalendarDate,
  opts?: { lordsPrayerStyle?: LordsPrayerStyle },
): Bcp1662ieLitanyDoc {
  const nodes: LitanyNode[] = [];
  const addedHeadings = new Set<string>();
  for (const line of BCP1662IE_LITANY.lines) {
    for (const heading of LITANY_HEADINGS) {
      if (!addedHeadings.has(heading.title) && heading.at(line.text)) {
        nodes.push({ kind: "heading", text: heading.title });
        addedHeadings.add(heading.title);
      }
    }
    if (line.text.startsWith("Our Father, who art in heaven")) {
      const style = opts?.lordsPrayerStyle ?? "default";
      if (style === "default") {
        nodes.push(...lordsPrayerNodes(line.text));
      } else {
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
        nodes.push(
          ...lordsPrayerLines(prayerText).map((part, i, arr) => ({
            kind: "text" as const,
            text: part,
            dropCap: i === 0,
            lordsPrayer: true,
            lordsPrayerFirst: i === 0,
            lordsPrayerLast: i === arr.length - 1,
          })),
        );
      }
    } else if (
      line.text.startsWith("We humbly beseech thee, O Father, mercifully")
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (
      line.text.startsWith("O God, merciful Father,") &&
      line.text.includes("despisest not the sighing")
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (
      line.text.startsWith(
        "Almighty God, who hast given us grace at this time with one accord",
      )
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (line.kind === "rubric") {
      nodes.push({
        kind: line.text === "Let us pray." ? "rubric" : "text",
        text: line.text,
      });
    } else {
      nodes.push({
        kind: "text",
        text: line.text,
        speaker: line.kind === "supplication" ? "minister" : "people",
      });
    }
  }
  const composed = composeBcp1662ForDate(date);
  return {
    edition: "1662ie",
    officeName: "The Litany",
    date,
    title: composed.observance.holyDay ?? composed.observance.properSundayName,
    nodes,
  };
}

/** Resolve and compose a sectioned IE office for a date. */
export async function composeBcp1662ieOfficeForDate(
  date: CalendarDate,
  office: Bcp1662ieOffice,
  settings: ScriptureSettings = DEFAULT_BCP1662_SCRIPTURE_SETTINGS,
  lectionaryEdition?: import("../../calendar/types").CalendarEdition,
  lordsPrayerStyle?: LordsPrayerStyle,
): Promise<Bcp1662ieComposedOffice> {
  const composed = composeBcp1662ForDate(date);
  const resolved = await resolveBcp1662ieOfficeForDate(date, office, settings);
  const { apply1662LectionaryOverride, mark1662LectionarySource } =
    await import("../bcp1662");
  const overridden = await apply1662LectionaryOverride(
    date,
    office,
    resolved,
    settings,
    lectionaryEdition,
  );
  const doc = composeBcp1662ieOffice(
    date,
    office,
    overridden,
    composed,
    lordsPrayerStyle,
  );
  const marked = mark1662LectionarySource(doc, lectionaryEdition);
  return { ...marked, edition: "1662ie" };
}
