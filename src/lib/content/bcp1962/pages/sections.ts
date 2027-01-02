import { adventSunday } from "../../../calendar/bcp1662";
import type { Bcp1962Observance } from "../../../calendar/bcp1962";
import {
  holyDaySlugForKey,
  holyDaySlugForName,
} from "../../../calendar/holyDaySlug";
import type { CalendarDate } from "../../../calendar/types";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerTextForForm,
} from "../../lordPrayer";
import type { Bcp1962Office } from "../../vendor/bcp1962";
import {
  type BCP1962_OFFICE_TEXT,
  getBcp1962Canticle,
  getBcp1962FixedCollects,
  type getBcp1962OfficeText,
  getBcp1962PsalmPassage,
  getBcp1962PsalmPassages,
} from "../../vendor/bcp1962";
import { bcp1962SundayCollectName, findBcp1962Collect } from "../date";
import { officeLordPrayerNodes, titleCaseCollectName } from "../helpers";
import type {
  Bcp1962ComposedDate,
  Bcp1962ComposedSection,
  Bcp1962OfficeNode,
  Bcp1962ResolvedOffice,
} from "../types";
import type { OfficePage } from "./types";

/** everything one printed section may read while it is built. */
export type OfficeSectionContext = {
  date: CalendarDate;
  office: Bcp1962Office;
  page: OfficePage;
  source: Bcp1962ComposedDate;
  resolved: Bcp1962ResolvedOffice;
  officeDef: ReturnType<typeof getBcp1962OfficeText>;
  common: typeof BCP1962_OFFICE_TEXT.common;
  officeName: string;
  title?: string;
  lordsPrayerStyle?: LordsPrayerStyle;
};

export type OfficeSectionBuilder = (
  context: OfficeSectionContext,
) => Bcp1962ComposedSection;

function isInAdventSeason(date: CalendarDate): boolean {
  const advent = adventSunday(date.year);
  const d = Date.UTC(date.year, date.month - 1, date.day);
  const a = Date.UTC(advent.year, advent.month - 1, advent.day);
  return d >= a && d <= Date.UTC(date.year, 11, 24);
}

// the printed citation trails the sentence, so the two can be styled apart
const OPENING_CITATION_RE =
  /\s((?:[123]\s+)?(?:St\s+[A-Z][a-z]+|[A-Z][a-z]+)\s+\d+\.\s*\d+(?:,\s*\d+)*\.?)$/;

// the book's opening sentences are grouped by season; the first sentence of
// the current season is suggested, falling back to the book's first sentence
function bcp1962OpeningLabel(
  observance: Bcp1962Observance,
): string | undefined {
  const bySeason: Record<string, string> = {
    advent: "Advent",
    christmastide: "Christmas",
    "after-christmas": "Christmas",
    epiphany: "Epiphany",
    "pre-lent": "Lent",
    lent: "Lent",
    "holy-week": "Good Friday",
    "easter-week": "Easter",
    easter: "Easter",
    ascension: "Ascension",
    whitsunday: "Whitsunday and Embertide",
    trinity: "Trinity",
    "before-advent": "Trinity",
  };
  return bySeason[observance.season];
}

export const openingSection: OfficeSectionBuilder = ({
  page,
  source,
  officeDef,
  common,
  lordsPrayerStyle,
}) => {
  const openingNodes: Bcp1962OfficeNode[] = [];
  if (officeDef?.openingRubric) {
    openingNodes.push({ kind: "rubric", text: officeDef.openingRubric });
  }
  const sentences = common.openingSentences ?? [];
  const suggestedLabel = bcp1962OpeningLabel(source.observance);
  const suggestedIndex = sentences.findIndex((s) => s.label === suggestedLabel);
  const normalizeLabel = (s: string) => s.replace(/[’']/g, "'").toLowerCase();
  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    const label = sentence.label;
    const prefix = `${label}. `;
    const printed = normalizeLabel(sentence.text).startsWith(
      normalizeLabel(prefix),
    );
    const body = printed ? sentence.text.slice(prefix.length) : sentence.text;
    const citation = body.match(OPENING_CITATION_RE);
    openingNodes.push({
      kind: "text",
      text: citation ? body.slice(0, citation.index).trimEnd() : body,
      citation: citation?.[1],
      seasonLabel: printed ? `${label}.` : undefined,
      group: label,
      suggested: i === (suggestedIndex >= 0 ? suggestedIndex : 0),
    });
  }
  openingNodes.push({ kind: "section-heading", text: "Confession of Sin" });
  if (common.exhortation) {
    openingNodes.push({ kind: "text", text: common.exhortation });
  }
  if (common.confession_rubric) {
    openingNodes.push({ kind: "rubric", text: common.confession_rubric });
  }
  openingNodes.push({ kind: "text", text: common.confession });
  if (common.absolution_rubric) {
    openingNodes.push({ kind: "rubric", text: common.absolution_rubric });
  }
  // where no priest is present the collect for Trinity 21 is read instead of
  // the priest's absolution; the collect is the default, the absolution an option
  const noPriestCollect = findBcp1962Collect([
    "THE TWENTY-FIRST SUNDAY AFTER TRINITY",
  ]);
  if (noPriestCollect) {
    openingNodes.push({
      kind: "text",
      text: noPriestCollect.text,
      choiceGroup: "absolution",
      choiceId: "no-priest",
      choiceLabel: "Collect for the 21st Sunday after Trinity (no priest)",
      choiceHeading: "The Collect for the Twenty-First Sunday after Trinity",
    });
    openingNodes.push({
      kind: "text",
      text: common.absolution_priest,
      choiceGroup: "absolution",
      choiceId: "priest",
      choiceLabel: "Absolution (priest)",
      choiceHeading: "The Absolution",
    });
  } else {
    openingNodes.push({ kind: "text", text: common.absolution_priest });
  }
  if (common.amen_rubric) {
    // the rubric directs the people's response; the response gets its own line
    openingNodes.push({
      kind: "rubric",
      text: common.amen_rubric.replace(/[\s,]*Amen\.?\s*$/, ""),
    });
    openingNodes.push({ kind: "text", text: "Amen.", speaker: "people" });
  }
  // the absolution ends the confession block; the Lord's Prayer and what
  // follows belong to the prayers, so the sticky rule changes here
  openingNodes.push({ kind: "section-heading", text: "The Prayers" });
  if (officeDef?.lordsPrayerOpeningRubric) {
    openingNodes.push({
      kind: "rubric",
      text: officeDef.lordsPrayerOpeningRubric,
    });
  }
  openingNodes.push({ kind: "heading", text: "The Lord's Prayer" });
  const openingPrayer = common.lords_prayer_opening ?? common.lords_prayer;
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
  openingNodes.push(...officeLordPrayerNodes(openingText));
  if (officeDef?.openingVersiclesRubric) {
    openingNodes.push({
      kind: "rubric",
      text: officeDef.openingVersiclesRubric,
    });
  }
  for (let i = 0; i < (officeDef?.openingVersicles?.length ?? 0); i++) {
    const v = officeDef?.openingVersicles?.[i];
    if (v && i === 4 && officeDef?.gloriaStandingRubric) {
      openingNodes.push({
        kind: "rubric",
        text: officeDef.gloriaStandingRubric,
      });
    }
    if (v)
      openingNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
  }
  if (page.venite) {
    if (officeDef?.invitatory?.rubric) {
      openingNodes.push({ kind: "rubric", text: officeDef.invitatory.rubric });
    }
    if (common.venite) {
      openingNodes.push({
        kind: "heading",
        text: `${common.venite.title} (Psalm 95)`,
        spaced: true,
      });
      const passage = getBcp1962PsalmPassage("95");
      if (passage) {
        openingNodes.push({
          kind: "psalm",
          refs: ["95"],
          passages: [{ ref: "95", passage }],
          // the invitatory is sung as a song, not cited as a psalm
          song: true,
        });
        const lines = common.venite.text.split("\n");
        const doxology = lines[lines.length - 1];
        if (doxology?.startsWith("Glory be to the Father")) {
          openingNodes.push({ kind: "text", text: doxology });
        }
      } else {
        openingNodes.push({ kind: "text", text: common.venite.text });
      }
    }
  }
  if (officeDef?.psalmsRubric) {
    openingNodes.push({ kind: "rubric", text: officeDef.psalmsRubric });
  }
  if (common.psalms_gloria_rubric) {
    openingNodes.push({ kind: "rubric", text: common.psalms_gloria_rubric });
  }
  return { key: "opening", nodes: openingNodes };
};

export const psalmsSection: OfficeSectionBuilder = ({ resolved, common }) => {
  const psalmRefs = resolved.psalms ?? [];
  const passages = psalmRefs.flatMap((ref) => {
    const passage = getBcp1962PsalmPassages([ref])?.[0];
    return passage ? [{ ref, passage }] : [];
  });
  const psalmNodes: Bcp1962OfficeNode[] =
    psalmRefs.length > 0
      ? [
          {
            kind: "psalm",
            refs: psalmRefs,
            passages,
            gloriaPatri: common.gloria_patri,
          },
        ]
      : [{ kind: "rubric", text: "No psalms appointed for this date." }];
  return { key: "psalms", heading: "The Psalms", nodes: psalmNodes };
};

export const lessonsSection: OfficeSectionBuilder = ({
  resolved,
  officeDef,
  common,
}) => {
  const lessonsAndCanticles: Bcp1962OfficeNode[] = [];
  if (common.lesson_note) {
    lessonsAndCanticles.push({ kind: "rubric", text: common.lesson_note });
  }
  const slots: Array<
    ["first" | "second", string, "afterFirst" | "afterSecond"]
  > = [
    ["first", "First Lesson", "afterFirst"],
    ["second", "Second Lesson", "afterSecond"],
  ];
  for (let i = 0; i < slots.length; i++) {
    const [slot, label, canticleKey] = slots[i];
    const rubric =
      slot === "first"
        ? officeDef?.firstLessonRubric
        : officeDef?.secondLessonRubric;
    if (rubric) lessonsAndCanticles.push({ kind: "rubric", text: rubric });
    const lesson = resolved.lessons[i];
    if (lesson) {
      lessonsAndCanticles.push({
        kind: "lesson",
        slot,
        label,
        ref: lesson.ref,
        normalized: lesson.normalized,
        passages: lesson.passages,
        error: lesson.error,
      });
    }
    const canticleIds =
      canticleKey === "afterFirst"
        ? (officeDef?.canticles?.afterFirst ?? [])
        : (officeDef?.canticles?.afterSecond ?? []);
    const canticles = canticleIds.flatMap((id) => {
      const canticle = getBcp1962Canticle(id);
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
  return { key: "lessons", heading: "The Lessons", nodes: lessonsAndCanticles };
};

export const creedSection: OfficeSectionBuilder = ({ officeDef, common }) => {
  // the book appoints the Apostles' Creed; Athanasian is an any-day alternative
  const creedNodes: Bcp1962OfficeNode[] = [
    {
      kind: "creed",
      id: "apostles",
      title: "The Apostles' Creed",
      rubric: officeDef?.creedRubric ?? common.creed_rubric,
      text: common.apostles_creed,
      suggested: true,
    },
  ];
  if (common.athanasian_creed) {
    creedNodes.push({
      kind: "creed",
      id: "athanasian",
      title: "The Creed of Saint Athanasius",
      rubric: common.athanasian_creed_rubric,
      text: common.athanasian_creed,
      suggested: false,
    });
  }
  return { key: "creed", heading: "The Creed", nodes: creedNodes };
};

export const prayersSection: OfficeSectionBuilder = ({
  officeDef,
  common,
  lordsPrayerStyle,
}) => {
  const prayersNodes: Bcp1962OfficeNode[] = [];
  if (officeDef?.prayersRubric) {
    prayersNodes.push({ kind: "rubric", text: officeDef.prayersRubric });
  }
  for (const v of officeDef?.preces ?? []) {
    prayersNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
  }
  prayersNodes.push({
    kind: "heading",
    text: "The Lord's Prayer",
    spaced: true,
  });
  const prayer = common.lords_prayer;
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
  prayersNodes.push(...officeLordPrayerNodes(prayerText));
  if (officeDef?.suffragesRubric) {
    prayersNodes.push({ kind: "rubric", text: officeDef.suffragesRubric });
  }
  return { key: "prayers", heading: "The Prayers", nodes: prayersNodes };
};

export const suffragesSection: OfficeSectionBuilder = ({ common }) => {
  const suffragesNodes: Bcp1962OfficeNode[] = [];
  if (common.suffrages?.length) {
    suffragesNodes.push({ kind: "section-heading", text: "Suffrages" });
    for (const v of common.suffrages) {
      suffragesNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
    }
  }
  return { key: "suffrages", nodes: suffragesNodes };
};

export const collectsSection: OfficeSectionBuilder = ({
  date,
  office,
  source,
  resolved,
  officeDef,
  title,
}) => {
  const collectNodes: Bcp1962OfficeNode[] = [];
  const fixedCollects = getBcp1962FixedCollects(office);
  // the collect menu prints the one chosen alternative
  collectNodes.push({
    kind: "section-heading",
    text: "The Collect",
    menu: fixedCollects.length > 0 ? "collect" : undefined,
  });
  if (officeDef?.collectsRubric) {
    collectNodes.push({ kind: "rubric", text: officeDef.collectsRubric });
  }
  const isChristmasSeason =
    source.observance.season === "christmastide" ||
    source.observance.season === "after-christmas";
  const christmasFallback =
    isChristmasSeason && date.month === 12 && date.day >= 26
      ? "THE SUNDAY AFTER CHRISTMAS DAY"
      : isChristmasSeason && date.month === 1 && date.day === 1
        ? "Circumcision of Christ"
        : isChristmasSeason &&
            date.month === 1 &&
            date.day >= 2 &&
            date.day <= 5
          ? "THE SUNDAY AFTER CHRISTMAS DAY"
          : null;
  const dayKeyName = source.observance.dayKey?.replace(/-/g, " ");
  const collectOfDay = findBcp1962Collect([
    resolved.name,
    source.name,
    bcp1962SundayCollectName(source.observance),
    christmasFallback,
    dayKeyName,
    title,
  ]);
  if (collectOfDay) {
    const holyDaySlug =
      holyDaySlugForKey(source.observance.dayKey) ??
      holyDaySlugForName(source.name) ??
      holyDaySlugForName(resolved.name);
    const isHolyDayCollect =
      holyDaySlug !== undefined &&
      (source.name === resolved.name ||
        findBcp1962Collect([source.name])?.text === collectOfDay.text);
    const rubricName = isHolyDayCollect
      ? titleCaseCollectName(source.name ?? collectOfDay.name)
      : titleCaseCollectName(collectOfDay.name);
    collectNodes.push({
      kind: "text",
      text: collectOfDay.text,
      collect: true,
      choiceGroup: "collect",
      choiceId: "collect-of-the-day",
      choiceLabel: "Collect of the Day",
      choiceHeading: "The Collect of the Day",
      choiceRubric: rubricName,
      choiceRubricSlug: isHolyDayCollect ? holyDaySlug : undefined,
    });
    if (isInAdventSeason(date)) {
      const advent1 = findBcp1962Collect(["First Sunday in Advent"]);
      if (advent1 && advent1.text !== collectOfDay.text) {
        collectNodes.push({
          kind: "text",
          text: advent1.text,
          collect: true,
          choiceGroup: "collect",
          choiceId: "suggested",
          choiceLabel: advent1.name
            ? titleCaseCollectName(advent1.name)
            : "First Sunday of Advent",
        });
      }
    }
  } else {
    collectNodes.push({
      kind: "text",
      text: "Collect of the day is not available in the 1962 text.",
      choiceGroup: "collect",
      choiceId: "collect-of-the-day",
      choiceLabel: "Collect of the Day",
      choiceHeading: "The Collect of the Day",
    });
  }
  const holyDaySlug =
    holyDaySlugForKey(source.observance.dayKey) ??
    holyDaySlugForName(source.name);
  const holyDayName = source.name;
  if (holyDaySlug && collectOfDay && holyDayName) {
    const holyCollect = findBcp1962Collect([holyDayName]);
    const normalize = (text: string) =>
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    if (
      holyCollect &&
      normalize(holyCollect.text) !== normalize(collectOfDay.text)
    ) {
      const displayName = titleCaseCollectName(holyDayName);
      collectNodes.push({
        kind: "text",
        text: holyCollect.text,
        collect: true,
        choiceGroup: "collect",
        choiceId: "holy-day-collect",
        choiceLabel: `Collect for ${displayName}`,
        choiceHeading: `The Collect for ${displayName}`,
        choiceRubric: displayName,
        choiceRubricSlug: holyDaySlug,
      });
    }
  }
  for (const c of fixedCollects) {
    collectNodes.push({
      kind: "text",
      text: c.text,
      collect: true,
      choiceGroup: "collect",
      choiceId: c.id,
      choiceLabel: c.title,
      choiceHeading: c.title,
    });
  }
  return { key: "collects", nodes: collectNodes };
};

export const closingSection: OfficeSectionBuilder = ({
  page,
  common,
  officeDef,
}) => {
  const closingNodes: Bcp1962OfficeNode[] = [];
  const stateRubric =
    page.stateRubric === "morning"
      ? common.state_prayers_rubric_morning
      : common.state_prayers_rubric_evening;
  if (stateRubric) closingNodes.push({ kind: "rubric", text: stateRubric });
  if (common.anthem_rubric) {
    closingNodes.push({ kind: "rubric", text: common.anthem_rubric });
  }
  // the royal prayers and the thanksgivings share one closing movement; the
  // rules' pickers print only what the reader chose
  const missionPrayerIds = new Set([
    "queen",
    "queen-commonwealth",
    "queen-authority",
  ]);
  const missionCount = (common.prayers ?? []).filter((p) =>
    missionPrayerIds.has(p.id),
  ).length;
  if (missionCount > 1) {
    closingNodes.push({
      kind: "section-heading",
      text: "Prayers for Mission",
      menu: "mission",
    });
  }
  for (const p of common.prayers ?? []) {
    const node: Extract<Bcp1962OfficeNode, { kind: "occasional" }> = {
      kind: "occasional",
      id: p.id,
      title: p.title,
      text: p.text,
    };
    if (missionPrayerIds.has(p.id)) {
      node.choiceGroup = "mission";
      node.choiceId = p.id;
      node.choiceLabel = p.title;
    }
    closingNodes.push(node);
  }
  closingNodes.push({ kind: "text", text: common.grace });
  if (officeDef?.endRubric) {
    closingNodes.push({ kind: "rubric", text: officeDef.endRubric });
  }
  return { key: "closing", nodes: closingNodes };
};

// the printed order of a 1962 daily office.
export const DAILY_OFFICE_SECTIONS: OfficeSectionBuilder[] = [
  openingSection,
  psalmsSection,
  lessonsSection,
  creedSection,
  prayersSection,
  suffragesSection,
  collectsSection,
  closingSection,
];
