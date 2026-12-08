import { adventSunday } from "../calendar/bcp1662";
import type { Bcp1962Observance } from "../calendar/bcp1962";
import type { CalendarDate } from "../calendar/types";
import {
  bcp1962SundayCollectName,
  composeBcp1962ForDate,
  findBcp1962Collect,
} from "./bcp1962.date";
import { officeLordPrayerNodes, titleCaseCollectName } from "./bcp1962.helpers";
import {
  DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
  resolveBcp1962LessonPassages,
} from "./bcp1962.lessons";
import type {
  Bcp1962ComposedDate,
  Bcp1962ComposedOffice,
  Bcp1962OfficeNode,
  Bcp1962OfficeSectionKey,
  Bcp1962ResolvedOffice,
  Bcp1962ResolvedPassage,
} from "./bcp1962.types";
import type { ScriptureSettings } from "./bible";
import type { Bcp1962Office } from "./vendor/bcp1962";
import {
  BCP1962_OFFICE_TEXT,
  getBcp1962Canticle,
  getBcp1962FixedCollects,
  getBcp1962OfficeText,
  getBcp1962PsalmPassage,
  getBcp1962PsalmPassages,
  parseBcp1962PsalmAppointment,
} from "./vendor/bcp1962";

function isInAdventSeason(date: CalendarDate): boolean {
  const advent = adventSunday(date.year);
  const d = Date.UTC(date.year, date.month - 1, date.day);
  const a = Date.UTC(advent.year, advent.month - 1, advent.day);
  return d >= a && d <= Date.UTC(date.year, 11, 24);
}

export async function resolveBcp1962OfficeForDate(
  date: CalendarDate,
  office: Bcp1962Office,
  settings: ScriptureSettings = DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
): Promise<Bcp1962ResolvedOffice> {
  const composed = composeBcp1962ForDate(date);
  const ref = composed.lessons?.[office] ?? null;
  const lessonRefs: string[] = [];
  if (ref?.first) lessonRefs.push(ref.first);
  if (ref?.second) lessonRefs.push(ref.second);
  const lessons: Bcp1962ResolvedPassage[] = [];
  for (const lessonRef of lessonRefs) {
    lessons.push(...(await resolveBcp1962LessonPassages(lessonRef, settings)));
  }
  const raw =
    office === "morning" ? composed.psalms?.mattins : composed.psalms?.evensong;
  const weekday =
    office === "morning"
      ? composed.weekdayPsalms?.mattins
      : composed.weekdayPsalms?.evensong;
  const psalms = raw ? parseBcp1962PsalmAppointment(raw) : undefined;
  return {
    date,
    office,
    source: composed.source,
    name: composed.name,
    lessons,
    psalms:
      psalms ?? (weekday ? parseBcp1962PsalmAppointment(weekday) : undefined),
    psalmsSource: composed.psalmsSource,
    notes: composed.notes,
  };
}

function bcp1962OfficeName(office: Bcp1962Office): string {
  return office === "morning" ? "Morning Prayer" : "Evening Prayer";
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

/**
 * Compose a full 1962 Morning or Evening Prayer from the vendored fixed texts,
 * canticles and collects together with the date's lessons and psalms.
 */
export function composeBcp1962Office(
  date: CalendarDate,
  office: Bcp1962Office,
  resolved: Bcp1962ResolvedOffice,
  composed?: Bcp1962ComposedDate,
): Bcp1962ComposedOffice {
  const source = composed ?? composeBcp1962ForDate(date);
  const officeDef = getBcp1962OfficeText(office);
  const common = BCP1962_OFFICE_TEXT.common;
  const officeName = officeDef?.name ?? bcp1962OfficeName(office);
  const title = resolved.name ?? source.name;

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
  openingNodes.push(
    ...officeLordPrayerNodes(
      common.lords_prayer_opening ?? common.lords_prayer,
    ),
  );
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
  if (office === "morning") {
    if (officeDef?.invitatory?.rubric) {
      openingNodes.push({ kind: "rubric", text: officeDef.invitatory.rubric });
    }
    if (common.venite) {
      openingNodes.push({ kind: "heading", text: common.venite.title });
      const passage = getBcp1962PsalmPassage("95");
      if (passage) {
        openingNodes.push({
          kind: "psalm",
          refs: ["95"],
          passages: [{ ref: "95", passage }],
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
  if (common.gloria_patri) {
    openingNodes.push({ kind: "text", text: common.gloria_patri });
  }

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
          },
        ]
      : [
          {
            kind: "rubric",
            text: "No psalms appointed for this date.",
          },
        ];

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
    for (let i = 0; i < canticles.length; i++) {
      const canticle = canticles[i];
      lessonsAndCanticles.push({
        kind: "canticle",
        slot,
        id: canticle.id,
        title: canticle.title,
        rubric: canticle.rubric,
        text: canticle.text,
        suggested: i === 0,
      });
    }
  }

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

  const prayersNodes: Bcp1962OfficeNode[] = [];
  if (officeDef?.prayersRubric) {
    prayersNodes.push({ kind: "rubric", text: officeDef.prayersRubric });
  }
  for (const v of officeDef?.preces ?? []) {
    prayersNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
  }
  prayersNodes.push({ kind: "heading", text: "The Lord's Prayer" });
  prayersNodes.push(...officeLordPrayerNodes(common.lords_prayer));
  if (officeDef?.suffragesRubric) {
    prayersNodes.push({ kind: "rubric", text: officeDef.suffragesRubric });
  }

  const suffragesNodes: Bcp1962OfficeNode[] = [];
  if (common.suffrages?.length) {
    suffragesNodes.push({ kind: "section-heading", text: "Suffrages" });
    for (const v of common.suffrages) {
      suffragesNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
    }
  }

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
  const collectOfDay = findBcp1962Collect([
    resolved.name,
    source.name,
    bcp1962SundayCollectName(source.observance),
    title,
  ]);
  if (collectOfDay) {
    collectNodes.push({
      kind: "rubric",
      text: titleCaseCollectName(collectOfDay.name),
      choiceGroup: "collect",
      choiceId: "suggested",
    });
    collectNodes.push({
      kind: "text",
      text: collectOfDay.text,
      collect: true,
      choiceGroup: "collect",
      choiceId: "suggested",
      choiceLabel: "Collect of the Day",
      choiceHeading: "The Collect of the Day",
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
        });
      }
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

  const closingNodes: Bcp1962OfficeNode[] = [];
  const stateRubric =
    office === "morning"
      ? common.state_prayers_rubric_morning
      : common.state_prayers_rubric_evening;
  if (stateRubric) closingNodes.push({ kind: "rubric", text: stateRubric });
  if (common.anthem_rubric) {
    closingNodes.push({ kind: "rubric", text: common.anthem_rubric });
  }
  // the rubric offers one of the sovereign's prayers, then the prayer for the
  // clergy and people; the rule's picker prints only the chosen one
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
  closingNodes.push({ kind: "heading", text: "The Grace" });
  closingNodes.push({ kind: "text", text: common.grace });
  if (officeDef?.endRubric) {
    closingNodes.push({ kind: "rubric", text: officeDef.endRubric });
  }

  return {
    edition: "1962",
    office,
    officeName,
    date,
    title,
    sections: [
      { key: "opening", nodes: openingNodes },
      { key: "psalms", heading: "The Psalms", nodes: psalmNodes },
      { key: "lessons", heading: "The Lessons", nodes: lessonsAndCanticles },
      { key: "creed", heading: "The Apostles' Creed", nodes: creedNodes },
      { key: "prayers", heading: "The Prayers", nodes: prayersNodes },
      { key: "suffrages", nodes: suffragesNodes },
      { key: "collects", nodes: collectNodes },
      { key: "closing", nodes: closingNodes },
    ],
    notes: [...new Set([...source.notes, ...resolved.notes])],
  };
}

async function apply1962LectionaryOverride(
  date: CalendarDate,
  office: Bcp1962Office,
  resolved: Bcp1962ResolvedOffice,
  settings: ScriptureSettings,
  lectionaryEdition?: import("../calendar/types").CalendarEdition,
): Promise<Bcp1962ResolvedOffice> {
  const source = lectionaryEdition ?? "1962";
  if (source === "1962") return resolved;
  if (source === "1979") {
    const { resolve } = await import("../calendar/dol");
    const { entryForDay } = await import("./bcp1979/lectionary");
    const slot = resolve(date);
    const entry = entryForDay(slot);
    const group =
      (office === "morning"
        ? entry?.lessons.morning
        : entry?.lessons.evening) ??
      (entry?.lessons.first || entry?.lessons.second
        ? { first: entry?.lessons.first, second: entry?.lessons.second }
        : undefined);
    const psalms =
      office === "morning" ? entry?.psalms.morning : entry?.psalms.evening;
    const first = typeof group?.first === "string" ? group.first : undefined;
    const second = typeof group?.second === "string" ? group.second : undefined;
    const lessonPair = first ? { first, second: second ?? null } : undefined;
    const { resolveBcp1962LessonPassages } = await import("./bcp1962.lessons");
    const resolvedLessons = lessonPair
      ? await resolveBcp1962LessonPassages(lessonPair, settings)
      : resolved.lessons;
    return {
      ...resolved,
      lessons: resolvedLessons,
      psalms: psalms?.length ? psalms : resolved.psalms,
      psalmsSource: psalms?.length ? "proper" : resolved.psalmsSource,
    };
  }
  if (source === "1662" || source === "1662ie") {
    const { composeBcp1662ForDate, getBcp1662LessonsForDate } = await import(
      "./bcp1662"
    );
    const composed1662 = composeBcp1662ForDate(date);
    const picked = getBcp1662LessonsForDate(
      date,
      office === "morning" ? "morning" : "evening",
    );
    const lessons = picked?.lessons;
    const first = typeof lessons === "string" ? lessons : lessons?.first;
    const second =
      typeof lessons === "string" ? undefined : (lessons?.second ?? undefined);
    const lessonPair = first ? { first, second: second ?? null } : undefined;
    const { resolveBcp1962LessonPassages } = await import("./bcp1962.lessons");
    const resolvedLessons = lessonPair
      ? await resolveBcp1962LessonPassages(lessonPair, settings)
      : resolved.lessons;
    const psalms =
      office === "morning"
        ? (composed1662.properPsalms?.mattins?.map((n) => `Psalm ${n}`) ??
          composed1662.monthlyPsalms?.morning)
        : (composed1662.properPsalms?.evensong?.map((n) => `Psalm ${n}`) ??
          composed1662.monthlyPsalms?.evening);
    return {
      ...resolved,
      lessons: resolvedLessons,
      psalms: psalms?.length ? psalms : resolved.psalms,
      psalmsSource: psalms?.length ? "proper" : resolved.psalmsSource,
    };
  }
  return resolved;
}

function mark1962LectionarySource(
  doc: Bcp1962ComposedOffice,
  lectionaryEdition?: import("../calendar/types").CalendarEdition,
): Bcp1962ComposedOffice {
  const source = lectionaryEdition ?? "1962";
  if (source === "1962") return doc;
  const label = source === "1662ie" ? "1662 IE" : source;
  return {
    ...doc,
    sections: doc.sections.map((section) => {
      if (section.key !== "psalms" && section.key !== "lessons") return section;
      return {
        ...section,
        heading: section.heading
          ? `${section.heading} (${label})`
          : section.heading,
      };
    }),
  };
}

/** Resolve and compose a sectioned 1962 office for a date. */
export async function composeBcp1962OfficeForDate(
  date: CalendarDate,
  office: Bcp1962Office,
  settings: ScriptureSettings = DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
  lectionaryEdition?: import("../calendar/types").CalendarEdition,
): Promise<Bcp1962ComposedOffice> {
  const composed = composeBcp1962ForDate(date);
  const resolved = await resolveBcp1962OfficeForDate(date, office, settings);
  const overridden = await apply1962LectionaryOverride(
    date,
    office,
    resolved,
    settings,
    lectionaryEdition,
  );
  const doc = composeBcp1962Office(date, office, overridden, composed);
  return mark1962LectionarySource(doc, lectionaryEdition);
}

export const BCP1962_OFFICE_SECTION_ORDER: Bcp1962OfficeSectionKey[] = [
  "opening",
  "psalms",
  "lessons",
  "creed",
  "prayers",
  "suffrages",
  "collects",
  "closing",
];

/** Compose one of the 1962 book's fixed short offices from vendored lines. */
// the Compline alternatives are printed as "Or" headings
