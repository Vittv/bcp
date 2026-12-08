import {
  addDays,
  easterYear,
  feastsForEasterYear,
  resolve,
  sanctoraleBySlug,
  seasonFor,
  toDays,
} from "../../calendar";
import type { CalendarDate, CalendarEdition } from "../../calendar/types";
import { office } from "../../content";
import {
  composeBcp1662ForDate,
  getBcp1662LessonsForDate,
} from "../../content/bcp1662";
import { composeBcp1962ForDate } from "../../content/bcp1962";
import { entryForDay, entryForEvening } from "../../content/lectionary";
import { psalterDay, psalterDayForDate } from "../../content/psalterDays";
import type {
  DolEntry,
  DolLessonGroup,
  Office,
  OfficeSection,
} from "../../content/types";
import {
  getBcp1962PsalmPassages,
  parseBcp1962PsalmAppointment,
} from "../../content/vendor/bcp1962";
import type { OfficeCustomization } from "../customization";
import type {
  ComposedNode,
  ComposedSection,
  OfficeDocument,
  OfficePrefs,
} from "../types";
import { DEFAULT_PREFS } from "../types";
import { officeChoices } from "./choices";
import { composeInvitatory } from "./invitatory";
import { composeLessons } from "./lessons";
import { composeMenuSection, composeMenuSections } from "./menuSections";
import {
  blessingBlocks,
  menuRegions,
  missionMenuBlocks,
  titledCollectBlocks,
} from "./menus";
import { composeOpening } from "./opening";

import { composePsalms } from "./psalms";
import {
  type ComposeContext,
  HOLY_DAY_COLLECTS,
  isEveningOffice,
  isMorningOffice,
  MENU_OFFICES,
} from "./shared";
import { composeSuffragesB, suffragesChoice } from "./suffrages";

// the collect title for a sanctorale slug; an eve entry takes its feast's
// collect (a prior-evening celebration uses the collect of the feast day).
export function holyDayCollectTitle(slug: string): string | undefined {
  const feast = sanctoraleBySlug(slug)?.eveOf ?? slug;
  return HOLY_DAY_COLLECTS[feast];
}

function entryLessonGroup(
  entry: DolEntry,
  morning: boolean,
): DolLessonGroup | undefined {
  const group = morning ? entry.lessons.morning : entry.lessons.evening;
  if (group) return group;
  // year-table entries carry a single lesson set shared by morning and evening.
  const { first, second, third, gospel, altFirst, altSecond, altGospel } =
    entry.lessons;
  if (first || second || third || gospel) {
    return { first, second, third, gospel, altFirst, altSecond, altGospel };
  }
  return undefined;
}

// the psalms for an office: the lectionary's appointed set, or the 30-day
// psalter's portion for the calendar day.
function sourceLectionaryEntry(
  date: CalendarDate,
  source: CalendarEdition,
): DolEntry | undefined {
  if (source === "1979") return undefined;

  if (source === "1662" || source === "1662ie") {
    const composed = composeBcp1662ForDate(date);
    const morning = getBcp1662LessonsForDate(date, "morning");
    const evening = getBcp1662LessonsForDate(date, "evening");
    const morningPsalms =
      composed.properPsalms?.mattins ??
      composed.monthlyPsalms?.morning ??
      undefined;
    const eveningPsalms =
      composed.properPsalms?.evensong ??
      composed.monthlyPsalms?.evening ??
      undefined;
    const toGroup = (
      lessons:
        | string
        | { first?: string | null; second?: string | null }
        | undefined,
    ): DolLessonGroup | undefined => {
      if (!lessons) return undefined;
      if (typeof lessons === "string") return { first: lessons };
      const first = lessons.first ?? undefined;
      const second = lessons.second ?? undefined;
      if (!first && !second) return undefined;
      return { first, second };
    };
    return {
      day: "Lect",
      psalms: {
        morning: morningPsalms?.map(String),
        evening: eveningPsalms?.map(String),
      },
      lessons: {
        morning: toGroup(morning?.lessons),
        evening: toGroup(evening?.lessons),
      },
    };
  }

  if (source === "1962") {
    const composed = composeBcp1962ForDate(date);
    const toGroup = (
      lesson: { first?: string | null; second?: string | null } | undefined,
    ): DolLessonGroup | undefined => {
      if (!lesson) return undefined;
      const first = lesson.first ?? undefined;
      const second = lesson.second ?? undefined;
      if (!first && !second) return undefined;
      return { first, second };
    };
    return {
      day: "Lect",
      psalms: {
        morning: composed.psalms?.mattins
          ? [composed.psalms.mattins]
          : composed.weekdayPsalms?.mattins
            ? [composed.weekdayPsalms.mattins]
            : undefined,
        evening: composed.psalms?.evensong
          ? [composed.psalms.evensong]
          : composed.weekdayPsalms?.evensong
            ? [composed.weekdayPsalms.evensong]
            : undefined,
      },
      lessons: {
        morning: toGroup(composed.lessons?.morning ?? undefined),
        evening: toGroup(composed.lessons?.evening ?? undefined),
      },
    };
  }

  return undefined;
}

function officePsalmCitations(
  officeId: Office["id"],
  date: CalendarDate,
  entry: DolEntry | undefined,
  customization: OfficeCustomization | undefined,
  lectionaryOverrideActive = false,
): string[] | undefined {
  const morning = isMorningOffice(officeId);
  const evening = isEveningOffice(officeId);
  if (!(morning || evening)) return undefined;
  // when another lectionary source is selected, use that source's psalms
  if (customization?.psalmCycle === "psalter30" && !lectionaryOverrideActive) {
    const portion = psalterDay(psalterDayForDate(date));
    const citations = morning ? portion?.morning : portion?.evening;
    if (citations && citations.length > 0) return citations;
  }
  if (!entry) return undefined;
  return morning ? entry.psalms.morning : entry.psalms.evening;
}

// compose the daily variable content (psalms, lessons, collect of the day)
// into the fixed office text. the office itself is chosen by the caller.
export function composeOffice(
  date: CalendarDate,
  officeId: Office["id"],
  prefs: OfficePrefs = DEFAULT_PREFS,
): OfficeDocument {
  const found = office(officeId);
  if (!found) throw new Error(`unknown office ${officeId}`);
  const evening = isEveningOffice(officeId);

  // the 1979 Daily Office Lectionary assigns each date its own office, so
  // every part of the day carries that date's entry. the only exceptions are
  // the appointed "Eve of ..." evenings (e.g. Christmas Eve, Eve of Holy
  // Cross), which keep their own printed evening readings and borrow the
  // following day's collect.
  const slot = resolve(date);
  const eveningSpecial = evening ? entryForEvening(slot) : undefined;
  const litDate = evening && slot.evening ? addDays(date, 1) : date;
  const litSlot = resolve(litDate);
  const source = prefs.lectionaryEdition ?? "1979";
  const lectionaryOffice =
    isMorningOffice(officeId) || isEveningOffice(officeId);
  const overrideEntry =
    source !== "1979" && lectionaryOffice
      ? sourceLectionaryEntry(date, source)
      : undefined;
  const entry =
    overrideEntry ??
    eveningSpecial ??
    (found.rite === null ? undefined : entryForDay(slot));

  let psalmNodes: ComposedNode[] | undefined;
  if (source === "1962" && lectionaryOffice) {
    const composed1962 = composeBcp1962ForDate(date);
    const morning = isMorningOffice(officeId);
    const raw = morning
      ? (composed1962.psalms?.mattins ?? composed1962.weekdayPsalms?.mattins)
      : (composed1962.psalms?.evensong ?? composed1962.weekdayPsalms?.evensong);
    const refs = raw ? parseBcp1962PsalmAppointment(raw) : undefined;
    const passages = getBcp1962PsalmPassages(refs ?? []);
    if (passages.length > 0) {
      psalmNodes = passages.map((passage) => ({
        kind: "psalm",
        passage,
        citation: String(passage.psalm),
        optional: false,
      }));
    }
  }

  const ctx: ComposeContext = {
    officeId,
    rite: found.rite ?? prefs.rite,
    date,
    litDate,
    litSlot,
    slot,
    entry,
    season: seasonFor(litDate),
    holyDay: litSlot.holyDay,
    isTrinity: litSlot.day.kind === "special" && litSlot.day.name === "trinity",
    ascensionOrAfter: (() => {
      const f = feastsForEasterYear(easterYear(litDate));
      const d = toDays(litDate);
      return d >= f.ascension && d < f.pentecost;
    })(),
    psalmCitations: officePsalmCitations(
      officeId,
      date,
      entry,
      prefs.customization,
      source !== "1979" && lectionaryOffice,
    ),
    psalmNodes,
    lessonGroup:
      entry && (isMorningOffice(officeId) || evening)
        ? entryLessonGroup(entry, isMorningOffice(officeId))
        : undefined,
    prefs,
  };

  // noonday and compline carry their alternative menus inside their single
  // section; parse the ranges once and share them with choices and composer
  if (MENU_OFFICES.has(officeId) && found.sections.length === 1) {
    ctx.menuRegions = menuRegions(found.sections[0]);
  }
  // morning and evening print three mission prayers; parse them once so the
  // picker and the composer select the same printed alternatives
  if (isMorningOffice(officeId) || evening) {
    const tail = found.sections.find(
      (section) => section.key === "suffrages-b",
    );
    if (tail) {
      ctx.collectBlocks = titledCollectBlocks(tail);
      ctx.missionBlocks = missionMenuBlocks(tail);
      ctx.blessingBlocks = blessingBlocks(tail);
    }
  }

  const choices = officeChoices(found, ctx);
  const sections: ComposedSection[] = [];
  for (const section of found.sections) {
    // suffrages A and B are alternatives sharing one tail. A is kept only
    // when picked; B always runs because its second half is the collects,
    // prayers and closing that follow either set of versicles.
    if (section.key === "suffrages-a" && suffragesChoice(ctx) !== "a") continue;
    if (ctx.menuRegions) {
      sections.push(...composeMenuSections(section, ctx));
      continue;
    }
    const composed = composeSection(section, ctx);
    if (composed.nodes.length === 0) continue;
    if (section.key === "suffrages-a") {
      composed.heading = "Suffrages A";
    }
    if (section.key === "suffrages-b") {
      composed.heading = suffragesChoice(ctx) === "b" ? "Suffrages B" : null;
    }
    sections.push(composed);
  }
  const markedSections =
    source === "1979" || !lectionaryOffice
      ? sections
      : sections.map((section) => {
          if (section.key !== "psalms" && section.key !== "lessons")
            return section;
          const label = source === "1662ie" ? "1662 IE" : source;
          return {
            ...section,
            heading: section.heading
              ? `${section.heading} (${label})`
              : section.heading,
          };
        });
  return {
    office: officeId,
    officeName: found.name,
    rite: found.rite ?? null,
    date,
    slot,
    entryTitle: entry?.title ?? null,
    choices,
    sections: markedSections,
  };
}

// whether a stored readings choice rules today: digits only where the day
// shares at least one position with the stored set. the picker shows the
// whole day on the days the choice degrades

// the suggestions and option lists
// the suggestions and option lists the inline controls need. computed from
// the same context the sections use, but never from the reader's overrides.
function composeSection(
  section: OfficeSection,
  ctx: ComposeContext,
): ComposedSection {
  const base = { key: section.key, heading: section.heading ?? null };
  switch (section.key) {
    case "opening":
      // noonday and compline keep their whole service in one section with
      // printed menus for psalms, readings and collects
      if (ctx.menuRegions) {
        return { ...base, nodes: composeMenuSection(section, ctx) };
      }
      return { ...base, nodes: composeOpening(section, ctx) };
    case "invitatory":
      return { ...base, nodes: composeInvitatory(section, ctx) };
    case "psalms":
      return { ...base, nodes: composePsalms(section, ctx) };
    case "lessons":
      return { ...base, nodes: composeLessons(section, ctx) };
    case "suffrages-b":
      return { ...base, nodes: composeSuffragesB(section, ctx) };
    default:
      return { ...base, nodes: composeOpening(section, ctx) };
  }
}

// the opening-sentence menu is the only opening section with an "At any
// Time" season group.
// generalized section composer (opening sentences, confession, creed,
// suffrages-a, and the single opening section of Noonday and Compline, which
// carries the whole service):
//   - season items keep only the current season's opening-sentence group
//   - option menus ("or this"/"or the following") collapse to the first
//     alternative
//   - collect menus trim to the first collect plus the day-appropriate one
