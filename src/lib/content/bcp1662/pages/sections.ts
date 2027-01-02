import {
  adventSunday,
  athanasianCreedDay,
  resolveBcp1662Observance,
} from "../../../calendar/bcp1662";
import { sundayOnOrBefore, toDays } from "../../../calendar/date";
import { feastsForEasterYear } from "../../../calendar/feasts";
import { holyDaySlugForName } from "../../../calendar/holyDaySlug";
import { easterYear, seasonFor } from "../../../calendar/season";
import type { CalendarDate } from "../../../calendar/types";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerLines,
  lordsPrayerTextForForm,
} from "../../lordPrayer";
import type { Bcp1662Office } from "../../vendor/bcp1662";
import {
  BCP1662_OFFICE_TEXT,
  getBcp1662Canticle,
  getBcp1662FixedCollects,
  getBcp1662OccasionalPrayers,
  type getBcp1662OfficeText,
  getBcp1662ProperCollect,
  getBcp1662PsalmPassages,
} from "../../vendor/bcp1662";
import type {
  Bcp1662ComposedDate,
  Bcp1662ComposedSection,
  Bcp1662OfficeNode,
  Bcp1662ResolvedOffice,
} from "../types";
import type { OfficePage } from "./types";

/** everything one printed section may read while it is built. */
export type OfficeSectionContext = {
  date: CalendarDate;
  office: Bcp1662Office;
  page: OfficePage;
  source: Bcp1662ComposedDate;
  resolved: Bcp1662ResolvedOffice;
  officeDef: ReturnType<typeof getBcp1662OfficeText>;
  title?: string;
  lordsPrayerStyle?: LordsPrayerStyle;
};

export type OfficeSectionBuilder = (
  context: OfficeSectionContext,
) => Bcp1662ComposedSection;

// the traditional rule prefers Benedicite in Advent and from Septuagesima
// through Holy Week, with Te Deum on the other days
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

function isInAdventSeason(date: CalendarDate): boolean {
  const advent = adventSunday(date.year);
  const d = Date.UTC(date.year, date.month - 1, date.day);
  const a = Date.UTC(advent.year, advent.month - 1, advent.day);
  return d >= a && d <= Date.UTC(date.year, 11, 24);
}

function psalmRefsForResolved(resolved: Bcp1662ResolvedOffice): string[] {
  if (resolved.psalms && resolved.psalms.length > 0) {
    return resolved.psalms.map((n) => `Psalm ${n}`);
  }
  return (resolved.monthlyPsalms ?? []).map((r) =>
    /^\d/.test(r) ? `Psalm ${r}` : r,
  );
}

export const openingSection: OfficeSectionBuilder = ({
  page,
  source,
  resolved,
  officeDef,
  lordsPrayerStyle,
}) => {
  const openingNodes: Bcp1662OfficeNode[] = [];
  const sentences = BCP1662_OFFICE_TEXT.common.openingSentences ?? [];
  openingNodes.push({
    kind: "rubric",
    text:
      officeDef?.openingRubric ??
      "At the beginning of Morning Prayer the Minister shall read with a loud voice some one or more of these Sentences of the Scriptures that follow. And then he shall say that which is written after the said Sentences.",
  });
  if (sentences.length > 0) {
    for (const sentence of sentences) {
      openingNodes.push({ kind: "text", text: sentence.text });
    }
  }

  // the penitential opening carries one section rule over exhortation,
  // confession, and absolution; the absolution keeps its own rubric
  openingNodes.push({
    kind: "section-heading",
    text: "Confession of Sin",
  });

  if (BCP1662_OFFICE_TEXT.common.exhortation) {
    openingNodes.push({
      kind: "text",
      text: BCP1662_OFFICE_TEXT.common.exhortation,
    });
  }

  openingNodes.push({
    kind: "rubric",
    text:
      BCP1662_OFFICE_TEXT.common.confession_rubric ??
      "A general Confession to be said of the whole Congregation after the Minister, all kneeling.",
  });
  openingNodes.push({
    kind: "text",
    text: BCP1662_OFFICE_TEXT.common.confession,
  });

  openingNodes.push({
    kind: "rubric",
    text:
      BCP1662_OFFICE_TEXT.common.absolution_rubric ??
      "The Absolution, or Remission of sins, to be pronounced by the Priest alone, standing: the people still kneeling.",
  });
  // where no priest is present the book substitutes the collect for Trinity
  // 21; that printed alternative is the default, as in the 1962 office
  const noPriestCollect = getBcp1662ProperCollect(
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
    text: BCP1662_OFFICE_TEXT.common.absolution_priest,
    choiceGroup: "absolution",
    choiceId: "priest",
    choiceLabel: "The Absolution",
    choiceHeading: "The Absolution",
  });
  if (BCP1662_OFFICE_TEXT.common.amen_rubric) {
    openingNodes.push({
      kind: "rubric",
      text: BCP1662_OFFICE_TEXT.common.amen_rubric,
    });
  }
  if (BCP1662_OFFICE_TEXT.common.absolution_note) {
    openingNodes.push({
      kind: "rubric",
      text: BCP1662_OFFICE_TEXT.common.absolution_note,
    });
  }

  // the absolution ends the confession block; the Lord's Prayer and what
  // follows belong to the prayers, so the sticky rule changes here
  openingNodes.push({ kind: "section-heading", text: "The Prayers" });
  openingNodes.push({
    kind: "rubric",
    text:
      officeDef?.lordsPrayerOpeningRubric ??
      "Then the Minister shall kneel, and say the Lord's Prayer with an audible voice; the people also kneeling, and repeating it with him.",
  });
  openingNodes.push({ kind: "heading", text: "The Lord's Prayer" });
  const openingPrayer =
    BCP1662_OFFICE_TEXT.common.lords_prayer_opening ??
    BCP1662_OFFICE_TEXT.common.lords_prayer ??
    "";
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

  if (officeDef?.openingVersicles?.length) {
    if (officeDef.openingVersiclesRubric) {
      openingNodes.push({
        kind: "rubric",
        text: officeDef.openingVersiclesRubric,
      });
    }
    for (let i = 0; i < officeDef.openingVersicles.length; i++) {
      if (i === 4 && officeDef.gloriaStandingRubric) {
        openingNodes.push({
          kind: "rubric",
          text: officeDef.gloriaStandingRubric,
        });
      }
      const v = officeDef.openingVersicles[i];
      openingNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
    }
  }

  const isEasterAnthemsDay =
    source.observance.holyDay === "Easter Day" ||
    source.observance.holyDay === "Monday in Easter Week" ||
    source.observance.holyDay === "Tuesday in Easter Week" ||
    resolved.name === "Easter Day" ||
    resolved.name === "Monday in Easter Week" ||
    resolved.name === "Tuesday in Easter Week";

  if (page.invitatory) {
    if (officeDef?.invitatory?.rubric) {
      openingNodes.push({ kind: "rubric", text: officeDef.invitatory.rubric });
    }
    if (isEasterAnthemsDay && BCP1662_OFFICE_TEXT.common.easterAnthems) {
      const ea = BCP1662_OFFICE_TEXT.common.easterAnthems;
      if (ea.rubric) openingNodes.push({ kind: "rubric", text: ea.rubric });
      openingNodes.push({ kind: "heading", text: ea.title });
      openingNodes.push({ kind: "text", text: ea.text });
    } else if (BCP1662_OFFICE_TEXT.common.venite) {
      openingNodes.push({
        kind: "heading",
        text: BCP1662_OFFICE_TEXT.common.venite.title,
      });
      if (BCP1662_OFFICE_TEXT.common.venite.rubric) {
        openingNodes.push({
          kind: "rubric",
          text: BCP1662_OFFICE_TEXT.common.venite.rubric,
        });
      }
      openingNodes.push({
        kind: "text",
        text: BCP1662_OFFICE_TEXT.common.venite.text,
      });
    } else {
      openingNodes.push({
        kind: "placeholder",
        key: "invitatory",
        text: "Venite, exultemus Domino (Psalm 95) / appointed invitatory text to be vendored.",
      });
    }
  }

  openingNodes.push({
    kind: "rubric",
    text: officeDef?.psalmsRubric ?? "Then shall follow the Psalms.",
  });
  if (BCP1662_OFFICE_TEXT.common.psalms_gloria_rubric) {
    openingNodes.push({
      kind: "rubric",
      text: BCP1662_OFFICE_TEXT.common.psalms_gloria_rubric,
    });
  }
  return { key: "opening", nodes: openingNodes };
};

export const psalmsSection: OfficeSectionBuilder = ({ resolved }) => {
  const psalmRefs = psalmRefsForResolved(resolved);
  const psalmInputRefs =
    resolved.psalms && resolved.psalms.length > 0
      ? resolved.psalms.map(String)
      : (resolved.monthlyPsalms ?? []);
  const psalmPassages = psalmInputRefs.flatMap((ref) => {
    const passage = getBcp1662PsalmPassages([ref])[0];
    return passage ? [{ ref, passage }] : [];
  });

  const psalmNodes: Bcp1662OfficeNode[] =
    psalmRefs.length > 0
      ? [
          {
            kind: "psalm",
            refs: psalmRefs,
            passages: psalmPassages,
            source: resolved.psalmsSource,
            gloriaPatri: BCP1662_OFFICE_TEXT.common.gloria_patri,
          },
          ...(psalmPassages.length === 0
            ? [
                {
                  kind: "placeholder" as const,
                  key: "psalm-text",
                  text: "Psalm text (Coverdale, 1662) not available for appointed psalms.",
                },
              ]
            : []),
        ]
      : [
          {
            kind: "placeholder",
            key: "psalm-text",
            text: "No psalms resolved; vendored psalter text/appointments required.",
          },
        ];
  return { key: "psalms", heading: "Psalms", nodes: psalmNodes };
};

export const lessonsSection: OfficeSectionBuilder = ({
  date,
  page,
  resolved,
  officeDef,
}) => {
  const lessonsAndCanticles: Bcp1662OfficeNode[] = [];
  const lessonSlots: Array<["first" | "second", string, string]> = [
    ["first", "First Lesson", "afterFirst"],
    ["second", "Second Lesson", "afterSecond"],
  ];
  if (BCP1662_OFFICE_TEXT.common.lesson_note) {
    lessonsAndCanticles.push({
      kind: "rubric",
      text: BCP1662_OFFICE_TEXT.common.lesson_note,
    });
  }
  for (let i = 0; i < lessonSlots.length; i++) {
    const [slot, label, canticleKey] = lessonSlots[i];
    if (slot === "first" && officeDef?.firstLessonRubric) {
      lessonsAndCanticles.push({
        kind: "rubric",
        text: officeDef.firstLessonRubric,
      });
    }
    if (slot === "second" && officeDef?.secondLessonRubric) {
      lessonsAndCanticles.push({
        kind: "rubric",
        text: officeDef.secondLessonRubric,
      });
    }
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
    let canticleIds =
      canticleKey === "afterFirst"
        ? (officeDef?.canticles?.afterFirst ?? [])
        : (officeDef?.canticles?.afterSecond ?? []);
    if (
      canticleKey === "afterFirst" &&
      page.benedicitePreference &&
      canticleIds.includes("benedicite")
    ) {
      const preferred = firstCanticleAfterLesson(date);
      canticleIds = [
        preferred,
        ...canticleIds.filter((id) => id !== preferred),
      ];
    }
    const canticles = canticleIds.flatMap((id) => {
      const canticle = getBcp1662Canticle(id);
      return canticle ? [canticle] : [];
    });
    if (canticles.length === 0) {
      lessonsAndCanticles.push({
        kind: "placeholder",
        key: `canticle-${slot}`,
        text: "Canticle text to be vendored/selected.",
      });
    }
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
  return {
    key: "lessons",
    heading: "The Lessons",
    nodes: lessonsAndCanticles,
  };
};

export const creedSection: OfficeSectionBuilder = ({
  source,
  page,
  officeDef,
}) => {
  const useAthanasian =
    page.athanasianCreed === true && athanasianCreedDay(source.observance);
  const creedNodes: Bcp1662OfficeNode[] = [
    {
      kind: "creed",
      id: "apostles",
      title: "The Apostles' Creed",
      rubric: officeDef?.creedRubric ?? BCP1662_OFFICE_TEXT.common.creed_rubric,
      text: BCP1662_OFFICE_TEXT.common.apostles_creed,
      suggested: !useAthanasian,
    },
  ];
  if (BCP1662_OFFICE_TEXT.common.athanasian_creed) {
    creedNodes.push({
      kind: "creed",
      id: "athanasian",
      title: "The Creed of Saint Athanasius",
      rubric: BCP1662_OFFICE_TEXT.common.athanasian_creed_rubric,
      text: BCP1662_OFFICE_TEXT.common.athanasian_creed,
      suggested: useAthanasian,
    });
  }
  return {
    key: "creed",
    heading: "The Creed",
    nodes: creedNodes,
  };
};

export const prayersSection: OfficeSectionBuilder = ({
  officeDef,
  lordsPrayerStyle,
}) => {
  const prayersNodes: Bcp1662OfficeNode[] = [];
  if (officeDef?.prayersRubric) {
    prayersNodes.push({ kind: "rubric", text: officeDef.prayersRubric });
  }
  if (officeDef?.preces?.length) {
    for (const v of officeDef.preces) {
      prayersNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
    }
  }
  prayersNodes.push({
    kind: "rubric",
    text:
      officeDef?.lordsPrayerRubric ??
      "Then the Minister, Clerks, and people shall say the Lord's Prayer with a loud voice.",
  });
  prayersNodes.push({ kind: "heading", text: "The Lord's Prayer" });
  const prayer = BCP1662_OFFICE_TEXT.common.lords_prayer ?? "";
  const form = lordsPrayerForm(lordsPrayerStyle ?? "default", "traditional");
  const text =
    form === "traditional"
      ? prayer
      : lordsPrayerTextForForm("contemporary", {
          doxology:
            /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
              prayer,
            ),
        });
  for (const line of lordsPrayerLines(text)) {
    prayersNodes.push({ kind: "text", text: line });
  }
  if (BCP1662_OFFICE_TEXT.common.suffrages?.length) {
    prayersNodes.push({ kind: "section-heading", text: "Suffrages" });
    prayersNodes.push({
      kind: "rubric",
      text:
        officeDef?.suffragesRubric ?? "Then the Priest standing up shall say,",
    });
    for (const v of BCP1662_OFFICE_TEXT.common.suffrages) {
      prayersNodes.push({ kind: "text", text: v.text, speaker: v.speaker });
    }
  } else {
    prayersNodes.push({
      kind: "placeholder",
      key: "suffrages",
      text: "Versicles and responses to be vendored/expanded.",
    });
  }
  return { key: "prayers", heading: "The Prayers", nodes: prayersNodes };
};

export const collectsSection: OfficeSectionBuilder = ({
  date,
  office,
  source,
  resolved,
  officeDef,
  title,
}) => {
  const collectCandidates = [
    resolved.name,
    source.observance.holyDay,
    source.observance.properSundayName,
    title,
  ].filter((n): n is string => typeof n === "string" && n.length > 0);
  let collectOfDay = collectCandidates
    .map((name) => {
      const c = getBcp1662ProperCollect(name);
      return c ? { name, text: c.text } : undefined;
    })
    .find((c) => c !== undefined);
  if (!collectOfDay) {
    const prevSunday = sundayOnOrBefore(date);
    const sundayObs = resolveBcp1662Observance(prevSunday);
    const sundayCandidates = [
      sundayObs.holyDay,
      sundayObs.properSundayName,
    ].filter((n): n is string => typeof n === "string" && n.length > 0);
    collectOfDay = sundayCandidates
      .map((name) => {
        const c = getBcp1662ProperCollect(name);
        return c ? { name, text: c.text } : undefined;
      })
      .find((c) => c !== undefined);
  }

  const collectNodes: Bcp1662OfficeNode[] = [];
  const fixedCollects = getBcp1662FixedCollects(office);
  // the collect menu prints the one chosen alternative
  collectNodes.push({
    kind: "section-heading",
    text: "The Collect",
    menu: fixedCollects.length > 0 ? "collect" : undefined,
  });
  if (officeDef?.collectsRubric) {
    collectNodes.push({ kind: "rubric", text: officeDef.collectsRubric });
  }
  if (collectOfDay) {
    const holyDayName =
      source.observance.holyDay ?? source.observance.properHolyDayName;
    const holyDaySlug = holyDayName
      ? (holyDaySlugForName(collectOfDay.name) ??
        holyDaySlugForName(holyDayName))
      : undefined;
    const rubric = collectOfDay.name;
    collectNodes.push({
      kind: "text",
      text: collectOfDay.text,
      choiceGroup: "collect",
      choiceId: "collect-of-the-day",
      choiceLabel: "Collect of the Day",
      choiceHeading: "The Collect of the Day",
      choiceRubric: rubric,
      choiceRubricSlug: holyDaySlug,
    });
    if (isInAdventSeason(date)) {
      const advent1 = getBcp1662ProperCollect("First Sunday in Advent");
      if (advent1 && advent1.text !== collectOfDay.text) {
        collectNodes.push({
          kind: "text",
          text: advent1.text,
          choiceGroup: "collect",
          choiceId: "suggested",
          choiceLabel: advent1.name ?? "First Sunday of Advent",
        });
      }
    }
  } else {
    collectNodes.push({
      kind: "placeholder",
      key: "collect-day",
      text: "Collect of the day (Sunday/holy-day proper) to be resolved from vendored propers.",
      choiceGroup: "collect",
      choiceId: "suggested",
    });
  }
  const holyDayName =
    source.observance.holyDay ?? source.observance.properHolyDayName;
  if (holyDayName && collectOfDay?.name !== holyDayName) {
    const holyCollect = getBcp1662ProperCollect(holyDayName);
    const normalize = (text: string) =>
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    const sameText =
      !!holyCollect &&
      !!collectOfDay &&
      normalize(holyCollect.text) === normalize(collectOfDay.text);
    if (holyCollect && !sameText) {
      const holyDaySlug = holyDaySlugForName(holyDayName);
      const displayName = holyDayName;
      collectNodes.push({
        kind: "text",
        text: holyCollect.text,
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
      choiceGroup: "collect",
      choiceId: c.id,
      choiceLabel: c.title,
      choiceHeading: c.title,
    });
  }
  return { key: "collects", nodes: collectNodes };
};

export const closingSection: OfficeSectionBuilder = ({ page, officeDef }) => {
  const closingNodes: Bcp1662OfficeNode[] = [];
  if (BCP1662_OFFICE_TEXT.common.anthem_rubric) {
    closingNodes.push({
      kind: "rubric",
      text: BCP1662_OFFICE_TEXT.common.anthem_rubric,
    });
  }
  const statePrayersRubric =
    page.stateRubric === "morning"
      ? BCP1662_OFFICE_TEXT.common.state_prayers_rubric_morning
      : BCP1662_OFFICE_TEXT.common.state_prayers_rubric_evening;
  if (statePrayersRubric) {
    closingNodes.push({ kind: "rubric", text: statePrayersRubric });
  }
  if (BCP1662_OFFICE_TEXT.common.prayers?.length) {
    for (const p of BCP1662_OFFICE_TEXT.common.prayers) {
      // the occasional prayers belong before the two final prayers, so they
      // land ahead of Chrysostom and the Grace
      if (p.id === "chrysostom") {
        closingNodes.push({
          kind: "section-heading",
          text: "Prayers and Thanksgivings",
          menu: "mission",
        });
        for (const occ of getBcp1662OccasionalPrayers()) {
          closingNodes.push({
            kind: "occasional",
            id: occ.id,
            title: occ.title,
            text: occ.text,
            group: occ.group,
          });
        }
      }
      closingNodes.push({
        kind: "heading",
        text: p.title,
        spaced:
          p.id === "king" ||
          p.id === "royal-family" ||
          p.id === "clergy-people",
      });
      closingNodes.push({ kind: "text", text: p.text });
    }
  } else {
    closingNodes.push({
      kind: "placeholder",
      key: "closing-prayers",
      text: "Additional prayers/anthem as appointed (to be vendored).",
    });
  }
  closingNodes.push({ kind: "text", text: BCP1662_OFFICE_TEXT.common.grace });
  if (officeDef?.endRubric) {
    closingNodes.push({ kind: "rubric", text: officeDef.endRubric });
  }
  return { key: "closing", heading: "The Royal Prayers", nodes: closingNodes };
};

// the printed order of a 1662 daily office.
export const DAILY_OFFICE_SECTIONS: OfficeSectionBuilder[] = [
  openingSection,
  psalmsSection,
  lessonsSection,
  creedSection,
  prayersSection,
  collectsSection,
  closingSection,
];
