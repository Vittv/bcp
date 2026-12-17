import {
  addDays,
  DEFAULT_EDITION,
  easterYear,
  feastsForEasterYear,
  resolve,
  sanctoraleBySlug,
  seasonFor,
  toDays,
} from "../../calendar";
import type { CalendarDate } from "../../calendar/types";
import { office } from "../../content";
import {
  defaultLectionarySource,
  lectionarySourceFor,
} from "../../content/lectionarySources";
import { psalterDay, psalterDayForDate } from "../../content/psalterDays";
import type {
  DolEntry,
  DolLessonGroup,
  Office,
  OfficeSection,
} from "../../content/types";
import type { OfficeCustomization } from "../customization";
import type { ComposedSection, OfficeDocument, OfficePrefs } from "../types";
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
import { assignTokens } from "./tokens";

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

  // the Daily Office Lectionary assigns each date its own office, so
  // every part of the day carries that date's entry. the only exceptions are
  // the appointed "Eve of ..." evenings (e.g. Christmas Eve, Eve of Holy
  // Cross), which keep their own printed evening readings and borrow the
  // following day's collect.
  const slot = resolve(date);
  const litDate = evening && slot.evening ? addDays(date, 1) : date;
  const litSlot = resolve(litDate);
  const morning = isMorningOffice(officeId);
  const lectionaryOffice = morning || isEveningOffice(officeId);
  // every office has a source, the office's own included. offices without a
  // lectionary of their own (noonday, compline) always read the default one.
  const source = lectionarySourceFor(
    prefs.lectionaryEdition ?? DEFAULT_EDITION,
  );
  const activeSource = lectionaryOffice ? source : defaultLectionarySource;
  const sourceContext = { date, slot, office: found, morning, evening };
  const entry = activeSource.entry(sourceContext);
  // an override supplies lessons and psalms, but the day keeps its own printed
  // title: the Third Sunday of Advent stays the Third Sunday of Advent
  const dayTitle = activeSource.isDefault
    ? undefined
    : defaultLectionarySource.entry(sourceContext)?.title;
  const psalmNodes = activeSource.psalmNodes?.(sourceContext);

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
      !activeSource.isDefault,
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
  const markedSections = activeSource.isDefault
    ? sections
    : sections.map((section) => {
        if (section.key !== "psalms" && section.key !== "lessons")
          return section;
        const label = activeSource.label;
        return {
          ...section,
          heading: section.heading
            ? `${section.heading} (${label})`
            : section.heading,
        };
      });
  return assignTokens({
    office: officeId,
    officeName: found.name,
    rite: found.rite ?? null,
    date,
    slot,
    entryTitle: dayTitle ?? entry?.title ?? null,
    choices,
    sections: markedSections,
  });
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
