import { seasonFor } from "../../calendar";
import { addDays, weekday } from "../../calendar/date";
import { gregorianEaster } from "../../calendar/easter";
import { holyDaySlugForName } from "../../calendar/holyDaySlug";
import type { CalendarDate } from "../../calendar/types";
import { assignEditionTokens } from "../../office/editionTokens";
import { resolveLessonPassages } from "../lessonPassages";
import type {
  EditionOfficeDocument,
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../officeDocument";
import type { Bcp1928Office } from "../vendor/bcp1928";
import {
  BCP1928_CANTICLES,
  BCP1928_LECTIONARY_1945,
  BCP1928_OFFICE_TEXT,
  getBcp1928CollectByName,
  getBcp1928DailyLessons,
  getBcp1928MonthlyPsalms,
  getBcp1928PsalmPassages,
} from "../vendor/bcp1928";

function text(
  value: string,
  extra: Partial<Extract<OfficeDocumentNode, { kind: "text" }>> = {},
): OfficeDocumentNode {
  return { kind: "text", text: value, ...extra };
}

function rubric(value: string): OfficeDocumentNode {
  return { kind: "rubric", text: value };
}

function heading(text: string): OfficeDocumentNode {
  return { kind: "heading", text };
}

function sectionHeading(text: string): OfficeDocumentNode {
  return { kind: "section-heading", text };
}

function section(
  key: EditionOfficeSection["key"],
  nodes: OfficeDocumentNode[],
  headingText?: string,
): EditionOfficeSection {
  return headingText ? { key, heading: headingText, nodes } : { key, nodes };
}

function canticleNode(
  id: string,
  slot: "first" | "second",
  suggested: boolean,
): OfficeDocumentNode | null {
  // SAFETY: vendored 1928 canticles are a static id-keyed object matching this shape.
  const canticles = BCP1928_CANTICLES.canticles as Record<
    string,
    { name: string; text: string }
  >;
  const c = canticles[id];
  if (!c) return null;
  return {
    kind: "canticle",
    slot,
    suggested,
    id,
    title: c.name,
    text: c.text,
  };
}

const CANTICLE_CHOICES: Record<
  Bcp1928Office,
  { first: string[]; second: string[] }
> = {
  morning: {
    first: ["te_deum", "benedictus_es", "benedicite"],
    second: ["benedictus", "jubilate"],
  },
  evening: {
    first: ["magnificat", "cantate_domino"],
    second: ["nunc_dimittis", "deus_misereatur"],
  },
};

function canticleControls(office: Bcp1928Office) {
  // SAFETY: vendored 1928 canticles are a static id-keyed object matching this shape.
  const canticles = BCP1928_CANTICLES.canticles as Record<
    string,
    { name: string; text: string }
  >;
  const choices = CANTICLE_CHOICES[office];
  const make = (ids: string[]) => ({
    anchor: "canticle",
    options: ids.flatMap((id) => {
      const c = canticles[id];
      return c ? [{ id, label: c.name }] : [];
    }),
  });
  return {
    canticleFirst: make(choices.first),
    canticleSecond: make(choices.second),
  };
}

function openingControls(office: Bcp1928Office, date: CalendarDate) {
  const officeDef = BCP1928_OFFICE_TEXT.offices[office];
  const sentences = officeDef.openingSentences ?? [];
  if (sentences.length === 0) return undefined;
  const label = (s: {
    text: string;
    citation: string | null;
    season: string;
  }) => (s.citation ? `${s.text} ${s.citation}` : s.text);
  const openingSeason = openingSentenceSeason(date);
  const suggested =
    sentences.find((s) => s.season === openingSeason) ?? sentences[0];
  return {
    anchor: "opening",
    options: [
      {
        id: "suggested",
        label: suggested ? label(suggested) : "Suggested",
        group: "Suggested",
      },
      ...sentences.map((s) => ({
        id: s.text,
        label: label(s),
        group: s.season,
      })),
      { id: "all", label: "All sentences", group: "Other" },
    ],
  };
}

function buildOpening(
  office: Bcp1928Office,
  date: CalendarDate,
): OfficeDocumentNode[] {
  const officeDef = BCP1928_OFFICE_TEXT.offices[office];
  const common = BCP1928_OFFICE_TEXT.common;
  const nodes: OfficeDocumentNode[] = [
    rubric(
      "The Minister shall begin the Morning or Evening Prayer by reading one or more of the following Sentences of Scripture.",
    ),
  ];
  const openingSeason = openingSentenceSeason(date);
  let suggestedOpening = -1;
  officeDef.openingSentences.forEach((s, i) => {
    if (suggestedOpening < 0 && s.season === openingSeason)
      suggestedOpening = i;
  });
  if (suggestedOpening < 0) suggestedOpening = 0;
  officeDef.openingSentences.forEach((s, i) => {
    nodes.push({
      kind: "text",
      text: s.text,
      citation: s.citation ?? undefined,
      seasonLabel: s.season === "Any Time" ? undefined : s.season,
      group: s.season,
      suggested: i === suggestedOpening,
      dropCap: false,
    });
  });
  nodes.push(sectionHeading("Confession of Sin"));
  const exhortation = officeDef.exhortation;
  if (exhortation) {
    nodes.push(rubric("Then the Minister shall say,"));
    nodes.push(text(exhortation, { dropCap: true }));
  }
  nodes.push(rubric("A General Confession."));
  nodes.push(
    rubric(
      "To be said by the whole Congregation, after the Minister, all kneeling.",
    ),
  );
  nodes.push(text(common.confession, { dropCap: true }));
  nodes.push(heading("The Declaration of Absolution"));
  nodes.push(
    rubric(
      "To be said by the Priest alone, standing; the People still kneeling.",
    ),
  );
  nodes.push(text(common.absolution, { dropCap: true }));
  nodes.push(sectionHeading("The Prayers"));
  nodes.push(heading("The Lord's Prayer"));
  nodes.push(
    text(common.lordsPrayer, {
      lordsPrayer: true,
      lordsPrayerFirst: true,
      lordsPrayerLast: true,
      dropCap: true,
    }),
  );
  for (const v of officeDef.openingVersicles) {
    nodes.push(text(v.text, { speaker: v.speaker }));
  }
  return nodes;
}

function openingSentenceSeason(date: CalendarDate): string {
  const season = seasonFor(date);
  switch (season) {
    case "advent":
      return "Advent";
    case "christmas":
      return "Christmas";
    case "epiphany":
      return "Epiphany";
    case "lent":
    case "holy-week":
      return "Lent";
    case "easter":
      return "Easter";
    default:
      return "Any Time";
  }
}

function invitatoryAntiphonId(date: CalendarDate): string {
  if (date.month === 2 && date.day === 2) return "purification-annunciation";
  if (date.month === 3 && date.day === 25) return "purification-annunciation";
  const season = seasonFor(date);
  switch (season) {
    case "advent":
      return "advent";
    case "christmas":
      return "christmas";
    case "epiphany":
      return "epiphany";
    case "lent":
    case "holy-week":
      return "other-festivals";
    case "easter":
      return "easter";
    default:
      return "trinity";
  }
}

function antiphonChoiceId(season: string): string {
  const key = season.toLowerCase();
  if (key.includes("advent")) return "advent";
  if (key.includes("christmas")) return "christmas";
  if (key.includes("epiphany")) return "epiphany";
  if (key.includes("easter")) return "easter";
  if (key.includes("ascension")) return "ascension";
  if (key.includes("whitsun")) return "whitsunday";
  if (key.includes("trinity")) return "trinity";
  if (key.includes("purification") || key.includes("annunciation"))
    return "purification-annunciation";
  return "other-festivals";
}

function buildInvitatory(
  office: Bcp1928Office,
  date: CalendarDate,
): OfficeDocumentNode[] {
  if (office !== "morning") return [];
  const invitatory = BCP1928_OFFICE_TEXT.offices.morning.invitatory;
  if (!invitatory) return [];
  const nodes: OfficeDocumentNode[] = [
    rubric(
      "Then shall follow a Portion of the PSALMS, according to the Use of this Church. And at the end of every Psalm, and likewise at the end of the Venite, Benedicite, Jubilate, Benedictus, Cantate Domino, Bonum est confiteri, Deus misereatur, Benedic, anima mea, MAY be sung or said the Gloria Patri.",
    ),
  ];
  nodes.push(heading(invitatory.name));
  nodes.push(text(invitatory.text, { dropCap: false }));
  if (invitatory.antiphons?.length) {
    const suggested = invitatoryAntiphonId(date);
    nodes.push({
      kind: "rubric",
      text: "Then shall be said or sung the following Antiphons.",
      choiceAnchorFor: "invitatory-antiphon",
    });
    for (const antiphon of invitatory.antiphons) {
      const id = antiphonChoiceId(antiphon.season);
      nodes.push({
        kind: "text",
        text: antiphon.text,
        seasonLabel: antiphon.season,
        choiceGroup: "invitatory-antiphon",
        choiceId: id,
        suggested: id === suggested,
      });
    }
  }
  return nodes;
}

function buildPsalms(
  office: Bcp1928Office,
  date: CalendarDate,
): OfficeDocumentNode[] {
  const nodes: OfficeDocumentNode[] = [];
  if (office === "evening") {
    nodes.push(
      rubric(
        "Then shall follow a Portion of the PSALMS, according to the Use of this Church. And at the end of every Psalm, and likewise at the end of the Magnificat, Cantate Domino, Bonum est confiteri, Nunc dimittis, Deus misereatur, Benedic, anima mea, MAY be sung or said the Gloria Patri.",
      ),
    );
  }
  const monthly = getBcp1928MonthlyPsalms(date.day);
  const refs = office === "morning" ? monthly.morning : monthly.evening;
  const passages = getBcp1928PsalmPassages(refs).map((passage) => ({
    ref: String(passage.psalm),
    passage,
  }));
  if (passages.length > 0) {
    nodes.push({
      kind: "psalm",
      refs,
      passages,
    });
  } else {
    nodes.push(
      rubric("The appointed Psalms are not yet wired to the 1928 lectionary."),
    );
  }
  return nodes;
}

const BCP1928_FIXED_NAMES: Record<string, string> = {
  "1-1": "CIRCUMCISION",
  "1-5": "Epiphany Eve",
  "1-6": "EPIPHANY",
  "12-24": "Christmas Eve",
  "12-25": "CHRISTMAS DAY",
  "12-26": "ST. STEPHEN",
  "12-27": "ST. JOHN EVANGELIST",
  "12-28": "HOLY INNOCENTS",
};

function resolveBcp1928LessonDay(
  date: CalendarDate,
  office: Bcp1928Office,
  lectionary: "1945" | "1928",
) {
  if (lectionary !== "1945") return undefined;
  const byDate = getBcp1928DailyLessons(date.month, date.day);
  if (byDate?.[office]?.first || byDate?.[office]?.second)
    return byDate[office];
  const fixed = BCP1928_FIXED_NAMES[`${date.month}-${date.day}`];
  if (fixed) {
    const named = BCP1928_LECTIONARY_1945.named[fixed];
    if (named?.[office]?.first || named?.[office]?.second) return named[office];
  }
  return byDate?.[office];
}

async function buildLessons(
  office: Bcp1928Office,
  date: CalendarDate,
  lectionary: "1945" | "1928" = "1945",
): Promise<OfficeDocumentNode[]> {
  const lesson = resolveBcp1928LessonDay(date, office, lectionary);
  const firstRef = lesson?.first || undefined;
  const secondRef = lesson?.second || undefined;
  const resolved =
    firstRef || secondRef
      ? await resolveLessonPassages(
          { first: firstRef ?? null, second: secondRef ?? null },
          { translation: "kjv", apocrypha: "kjva" },
        )
      : [];

  const nodes: OfficeDocumentNode[] = [
    rubric(
      "Then shall be read the First Lesson, according to the Table or Calendar.",
    ),
  ];
  if (resolved[0]) {
    const r = resolved[0];
    nodes.push({
      kind: "lesson",
      slot: "first",
      label: "First Lesson",
      ref: r.ref,
      normalized: r.normalized,
      passages: r.passages,
      error: r.error,
    });
  } else {
    nodes.push(
      rubric(
        lectionary === "1928"
          ? "The appointed First Lesson is not yet wired for the 1928 original lectionary."
          : "The appointed First Lesson is not yet wired to the 1928 lectionary.",
      ),
    );
  }
  nodes.push(
    rubric(
      "And after that, shall be said or sung the following Hymn, or one of the Canticles appointed at the end of this Office.",
    ),
  );
  const choices = CANTICLE_CHOICES[office];
  choices.first.forEach((id, i) => {
    const node = canticleNode(id, "first", i === 0);
    if (node) nodes.push(node);
  });
  nodes.push(
    rubric(
      "Then shall be read the Second Lesson, according to the Table or Calendar.",
    ),
  );
  if (resolved[1]) {
    const r = resolved[1];
    nodes.push({
      kind: "lesson",
      slot: "second",
      label: "Second Lesson",
      ref: r.ref,
      normalized: r.normalized,
      passages: r.passages,
      error: r.error,
    });
  } else {
    nodes.push(
      rubric(
        lectionary === "1928"
          ? "The appointed Second Lesson is not yet wired for the 1928 original lectionary."
          : "The appointed Second Lesson is not yet wired to the 1928 lectionary.",
      ),
    );
  }
  nodes.push(
    rubric(
      "And after that, shall be said or sung the following, or one of the Canticles appointed at the end of this Office.",
    ),
  );
  choices.second.forEach((id, i) => {
    const node = canticleNode(id, "second", i === 0);
    if (node) nodes.push(node);
  });
  return nodes;
}

function buildCreed(): OfficeDocumentNode[] {
  const common = BCP1928_OFFICE_TEXT.common;
  return [
    rubric(
      "Then shall be said the Apostles' Creed by the Minister and the People, standing.",
    ),
    text(common.apostlesCreed),
  ];
}

function buildPrayers(office: Bcp1928Office): OfficeDocumentNode[] {
  const officeDef = BCP1928_OFFICE_TEXT.offices[office];
  const common = BCP1928_OFFICE_TEXT.common;
  const nodes: OfficeDocumentNode[] = [];
  nodes.push(
    rubric(
      "Here, if it hath not already been said, shall follow the Lord's Prayer.",
    ),
  );
  nodes.push(heading("The Lord's Prayer"));
  nodes.push(
    text(common.lordsPrayer, {
      lordsPrayer: true,
      lordsPrayerFirst: true,
      lordsPrayerLast: true,
      dropCap: true,
    }),
  );
  for (const v of officeDef.suffrages) {
    nodes.push(text(v.text, { speaker: v.speaker }));
  }
  return nodes;
}

function sundayOnOrBefore(d: CalendarDate): CalendarDate {
  return addDays(d, -weekday(d));
}
function sundayOnOrAfter(d: CalendarDate): CalendarDate {
  const w = weekday(d);
  return w === 0 ? d : addDays(d, 7 - w);
}
function sameDay(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}
function dateNum(d: CalendarDate): number {
  return d.year * 10000 + d.month * 100 + d.day;
}
function before(a: CalendarDate, b: CalendarDate): boolean {
  return dateNum(a) < dateNum(b);
}
function after(a: CalendarDate, b: CalendarDate): boolean {
  return dateNum(a) > dateNum(b);
}
function onOrAfter(a: CalendarDate, b: CalendarDate): boolean {
  return dateNum(a) >= dateNum(b);
}
function adventSunday(year: number): CalendarDate {
  const nov27 = { year, month: 11, day: 27 };
  for (let i = 0; i < 7; i++) {
    const d = addDays(nov27, i);
    if (weekday(d) === 0) return d;
  }
  return nov27;
}
function nthSundayAfter(from: CalendarDate, date: CalendarDate): number {
  return Math.floor(
    (new Date(Date.UTC(date.year, date.month - 1, date.day)).getTime() -
      new Date(Date.UTC(from.year, from.month - 1, from.day)).getTime()) /
      86400000 /
      7,
  );
}

const BCP1928_FIXED_COLLECTS: Record<string, string> = {
  "1-1": "The Circumcision of Christ",
  "1-6": "The Epiphany",
  "1-25": "The Conversion of Saint Paul",
  "2-2": "The Presentation of Christ in the Temple",
  "2-24": "Saint Matthias the Apostle",
  "3-25": "The Annunciation",
  "4-25": "Saint Mark the Evangelist",
  "5-1": "Saint Philip and Saint James, Apostles",
  "6-11": "Saint Barnabas the Apostle",
  "6-24": "Saint John Baptist",
  "6-29": "Saint Peter the Apostle",
  "7-4": "Independence Day",
  "7-25": "Saint James the Apostle",
  "8-6": "The Transfiguration of Christ",
  "8-24": "Saint Bartholomew the Apostle",
  "9-21": "Saint Matthew, Apostle and Evangelist",
  "9-29": "Saint Michael and All Angels",
  "10-18": "Saint Luke the Evangelist",
  "10-28": "Saint Simon and Saint Jude, Apostles",
  "11-1": "All Saints’ Day",
  "11-30": "Saint Andrew the Apostle",
  "12-21": "Saint Thomas the Apostle",
  "12-25": "Christmas Day",
  "12-26": "Saint Stephen the Martyr",
  "12-27": "Saint John the Evangelist",
  "12-28": "The Holy Innocents",
};

function bcp1928SundayCollectName(date: CalendarDate): string | undefined {
  const y = date.year;
  const e = gregorianEaster(y);
  const ash = addDays(e, -46);
  const lent1 = sundayOnOrAfter(ash);
  const palm = addDays(e, -7);
  const goodFriday = addDays(e, -2);
  const easterEven = addDays(e, -1);
  const ascension = addDays(e, 39);
  const whitsun = addDays(e, 49);
  const trinity = addDays(e, 56);
  const adv = adventSunday(y);
  const christmas = { year: y, month: 12, day: 25 };
  const epiphany = { year: y, month: 1, day: 6 };
  const epiphany1 = sundayOnOrAfter(addDays(epiphany, 1));

  if (sameDay(date, ash)) return "Ash Wednesday";
  if (sameDay(date, palm)) return "Palm Sunday";
  if (sameDay(date, addDays(e, -6))) return "Monday before Easter";
  if (sameDay(date, addDays(e, -5))) return "Tuesday before Easter";
  if (sameDay(date, addDays(e, -4))) return "Wednesday before Easter";
  if (sameDay(date, addDays(e, -3))) return "Maundy Thursday";
  if (sameDay(date, goodFriday)) return "Good Friday";
  if (sameDay(date, easterEven)) return "Easter Even";
  if (sameDay(date, e)) return "Easter Day";
  if (sameDay(date, addDays(e, 1))) return "Monday in Easter Week";
  if (sameDay(date, addDays(e, 2))) return "Tuesday in Easter Week";
  if (sameDay(date, ascension)) return "The Ascension Day";
  if (sameDay(date, whitsun)) return "Pentecost, commonly called Whitsunday";
  if (sameDay(date, addDays(whitsun, 1))) return "Monday in Whitsun Week";
  if (sameDay(date, addDays(whitsun, 2))) return "Tuesday in Whitsun Week";
  if (sameDay(date, trinity)) return "Trinity Sunday";

  if (weekday(date) === 0) {
    if (onOrAfter(date, adv) && before(date, christmas)) {
      const n = nthSundayAfter(adv, date) + 1;
      return [
        "",
        "The First Sunday in Advent",
        "The Second Sunday in Advent",
        "The Third Sunday in Advent",
        "The Fourth Sunday in Advent",
      ][n];
    }
    // christmas season
    if (
      sameDay(date, sundayOnOrBefore({ year: y, month: 12, day: 31 })) &&
      date.month === 12 &&
      date.day >= 26
    )
      return "The First Sunday after Christmas Day";
    if (date.month === 1 && date.day <= 5 && weekday(date) === 0)
      return "The Second Sunday after Christmas Day";
    // epiphany season
    if (onOrAfter(date, epiphany1) && before(date, ash)) {
      const n = nthSundayAfter(epiphany1, date) + 1;
      const names = [
        "",
        "The First Sunday after the Epiphany",
        "The Second Sunday after the Epiphany",
        "The Third Sunday after the Epiphany",
        "The Fourth Sunday after Epiphany",
        "The Fifth Sunday after the Epiphany",
        "The Sixth Sunday after Epiphany",
      ];
      // normalize to vendored name variants
      if (n === 4) return "The Fourth Sunday after Epiphany";
      return names[n];
    }
    // pre-lent
    if (sameDay(date, addDays(e, -63)))
      return "The Sunday called Septuagesima, or the third Sunday before Lent";
    if (sameDay(date, addDays(e, -56)))
      return "The Sunday called Sexagesima, or the second Sunday before Lent";
    if (sameDay(date, addDays(e, -49))) return "Sunday next before Lent";
    // lent
    if (onOrAfter(date, lent1) && before(date, palm)) {
      const n = nthSundayAfter(lent1, date) + 1;
      return [
        "",
        "The First Sunday in Lent",
        "The Second Sunday in Lent",
        "The Third Sunday in Lent",
        "The Fourth Sunday in Lent",
        "Passion Sunday",
      ][n];
    }
    // easter season
    if (after(date, e) && before(date, ascension)) {
      const n = nthSundayAfter(e, date);
      return [
        "",
        "The First Sunday after Easter",
        "The Second Sunday after Easter",
        "The Third Sunday after Easter",
        "The Fourth Sunday after Easter",
        "The Fifth Sunday after Easter",
      ][n];
    }
    if (sameDay(date, addDays(e, 42))) return "The Sunday after Ascension Day";
    // trinity season
    if (after(date, trinity) && before(date, adv)) {
      const n = nthSundayAfter(trinity, date) + 1;
      const names = [
        "",
        "The First Sunday after Trinity",
        "The Second Sunday after Trinity",
        "The Third Sunday after Trinity",
        "The Fourth Sunday after Trinity",
        "The Fifth Sunday after Trinity",
        "The Sixth Sunday after Trinity",
        "The Seventh Sunday after Trinity",
        "The Eighth Sunday after Trinity",
        "The Ninth Sunday after Trinity",
        "The Tenth Sunday after Trinity",
        "The Eleventh Sunday after Trinity",
        "The Twelfth Sunday after Trinity",
        "The Thirteenth Sunday after Trinity",
        "The Fourteenth Sunday after Trinity",
        "The Fifteenth Sunday after Trinity",
        "The Sixteenth Sunday after Trinity",
        "The Seventeenth Sunday after Trinity",
        "The Eighteenth Sunday after Trinity",
        "The Nineteenth Sunday after Trinity",
        "The Twentieth Sunday after Trinity",
        "The Twenty-first Sunday after Trinity",
        "The Twenty-second Sunday after Trinity",
        "The Twenty-third Sunday after Trinity",
        "The Twenty-fourth Sunday after Trinity",
        "The Twenty-fifth Sunday after Trinity",
        "The Sunday next before Advent",
      ];
      return names[n];
    }
  }

  return undefined;
}

export function bcp1928CollectName(date: CalendarDate): string | undefined {
  const fixed = BCP1928_FIXED_COLLECTS[`${date.month}-${date.day}`];
  if (fixed) return fixed;

  const sundayCollect = bcp1928SundayCollectName(date);
  if (sundayCollect) return sundayCollect;

  // weekdays: use the sunday collect for the week (1928 rubric), not a holy-day
  // collect that happened to fall on that Sunday
  const sun = sundayOnOrBefore(date);
  if (!sameDay(sun, date)) return bcp1928SundayCollectName(sun);
  return undefined;
}
export function buildBcp1928CollectOfDayNodes(
  date: CalendarDate,
): OfficeDocumentNode[] {
  const nodes: OfficeDocumentNode[] = [];
  const collectName = bcp1928CollectName(date);
  const collect = collectName
    ? getBcp1928CollectByName(collectName)
    : undefined;
  if (collect) {
    const collectSlug = holyDaySlugForName(collect.name);
    const collectNode: OfficeDocumentNode = {
      kind: "text",
      text: collect.text,
      choiceGroup: "collect",
      choiceId: "collect-of-the-day",
      choiceLabel: "Collect of the Day",
      choiceHeading: "The Collect of the Day",
      choiceRubric: collect.name,
      collect: true,
      dropCap: true,
    };
    if (collectSlug) collectNode.choiceRubricSlug = collectSlug;
    nodes.push(collectNode);
  } else {
    nodes.push({
      kind: "text",
      text: collectName
        ? `${collectName} (1928 collect text not found in vendored propers).`
        : "The Collect of the Day is not yet wired to the 1928 propers/calendar.",
      choiceGroup: "collect",
      choiceId: "collect-of-the-day",
      choiceLabel: "Collect of the Day",
      choiceHeading: "The Collect of the Day",
    });
  }

  // day-specific extra proper collects (default-selected where the 1928 book appoints more than one)
  const extraCollectNames: string[] = [];
  if (collectName === "Good Friday") {
    extraCollectNames.push(
      "Good Friday (For the Whole Church)",
      "Good Friday (For All)",
    );
  } else if (collectName === "Easter Day") {
    extraCollectNames.push("Easter Day (At the First Communion)");
  } else if (collectName === "Christmas Day") {
    extraCollectNames.push("Christmas Day (Second Celebration)");
  }

  // 1928 rubric: advent 1 collect repeated every day in advent after the other collects
  const season = seasonFor(date);
  if (season === "advent" && collectName !== "The First Sunday in Advent") {
    extraCollectNames.push("The First Sunday in Advent");
  }
  for (const name of extraCollectNames) {
    const extra = getBcp1928CollectByName(name);
    if (!extra) continue;
    const extraSlug = holyDaySlugForName(extra.name);
    const extraNode: OfficeDocumentNode = {
      kind: "text",
      text: extra.text,
      choiceGroup: "collect",
      choiceId: extra.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
      choiceLabel: extra.name,
      choiceHeading: extra.name,
      collect: true,
      dropCap: true,
    };
    if (extraSlug) extraNode.choiceRubricSlug = extraSlug;
    nodes.push(extraNode);
  }
  return nodes;
}

function buildCollects(
  office: Bcp1928Office,
  date: CalendarDate,
): OfficeDocumentNode[] {
  const officeDef = BCP1928_OFFICE_TEXT.offices[office];
  const nodes: OfficeDocumentNode[] = [];
  nodes.push(
    rubric(
      "Then shall follow the Collect for the day, except when the Communion Service is read; and then the Collects for Peace and Grace/Aid.",
    ),
  );
  nodes.push(...buildBcp1928CollectOfDayNodes(date));
  for (const c of Object.values(officeDef.collects)) {
    nodes.push({
      kind: "text",
      text: c.text,
      choiceGroup: "collect",
      choiceId: c.name,
      choiceLabel: c.name,
      choiceHeading: c.name,
      collect: true,
      dropCap: true,
    });
  }
  return nodes;
}

function buildClosing(office: Bcp1928Office): OfficeDocumentNode[] {
  const officeDef = BCP1928_OFFICE_TEXT.offices[office];
  const common = BCP1928_OFFICE_TEXT.common;
  const nodes: OfficeDocumentNode[] = [];
  // SAFETY: vendored 1928 office prayers are either a single prayer or a named list.
  const prayers = officeDef.prayers as Record<
    string,
    { name: string; text: string } | Array<{ name: string; text: string }>
  >;
  const optional: Array<{ name: string; text: string }> = [];
  const seen = new Set<string>();
  for (const val of Object.values(prayers)) {
    const items = Array.isArray(val) ? val : [val];
    for (const p of items) {
      const key = p.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
      if (seen.has(key)) continue;
      seen.add(key);
      optional.push(p);
    }
  }
  optional.forEach((p, i) => {
    nodes.push({
      kind: "text",
      text: p.text,
      choiceGroup: "prayer-option",
      choiceId: p.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
      choiceLabel: p.name,
      choiceHeading: p.name,
      suggested: i === 0,
      collect: true,
      dropCap: true,
    });
  });
  nodes.push(heading("A Prayer of General Thanksgiving"));
  nodes.push(
    text(common.generalThanksgiving, { collect: true, dropCap: true }),
  );
  nodes.push(heading("A Prayer of St. Chrysostom"));
  nodes.push(text(common.chrysostom, { collect: true, dropCap: true }));
  nodes.push(
    text(common.grace.text, {
      citation: common.grace.citation,
    }),
  );
  return nodes;
}

export async function composeBcp1928Office(
  date: CalendarDate,
  office: Bcp1928Office,
  lectionary: "1945" | "1928" = "1945",
): Promise<EditionOfficeDocument> {
  const officeDef = BCP1928_OFFICE_TEXT.offices[office];
  const invitatoryNodes = buildInvitatory(office, date);
  const psalmNodes = buildPsalms(office, date);
  const sections: EditionOfficeSection[] = [
    section("opening", buildOpening(office, date)),
    ...(invitatoryNodes.length > 0
      ? [
          section(
            "psalms",
            [...invitatoryNodes, ...psalmNodes],
            "The Invitatory and Psalter",
          ),
        ]
      : [section("psalms", psalmNodes, "The Psalms")]),
    section(
      "lessons",
      await buildLessons(office, date, lectionary),
      "The Lessons",
    ),
    section("creed", buildCreed(), "The Apostles' Creed"),
    section("suffrages", buildPrayers(office), "The Prayers"),
    section("collects", buildCollects(office, date), "The Collect"),
    section("closing", buildClosing(office), "The Prayers and Thanksgivings"),
  ];
  const controls: Record<
    string,
    {
      anchor: string;
      options: Array<{ id: string; label: string; group?: string }>;
    }
  > = {
    ...canticleControls(office),
  };
  const opening = openingControls(office, date);
  if (opening) controls.opening = opening;
  const monthly = getBcp1928MonthlyPsalms(date.day);
  const psalmRefs = office === "morning" ? monthly.morning : monthly.evening;
  if (psalmRefs.length > 0) {
    controls.psalm = {
      anchor: "psalm",
      options: psalmRefs.map((ref) => ({
        id: ref,
        label: `Psalm ${ref}`,
        group: "Psalms",
      })),
    };
  }

  const title = bcp1928CollectName(date);

  return assignEditionTokens({
    edition: "1928",
    office,
    officeName: officeDef.name,
    date,
    title,
    sections,
    controls,
    notes: [
      lectionary === "1945"
        ? "1928 office text is partial; 1945 daily-lectionary lessons are wired for extracted month/day rows only (calendar/movable-day resolution pending)."
        : "1928 office text is partial; 1928 original lectionary is not vendored/wired yet (toggle is in place).",
    ],
  });
}

export async function composeBcp1928OfficeForDate(
  date: CalendarDate,
  office: Bcp1928Office,
  lectionary: "1945" | "1928" = "1945",
): Promise<EditionOfficeDocument> {
  return composeBcp1928Office(date, office, lectionary);
}

export { BCP1928_OFFICE_TEXT };
