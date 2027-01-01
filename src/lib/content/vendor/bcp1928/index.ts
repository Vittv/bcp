/**
 * 1928 US BCP vendored content (work in progress).
 * See PROVENANCE.md in this directory for source and rights-basis notes.
 */
import type { PsalmPassage } from "../../types";
import canticlesData from "./office-text/canticles.min.json";
import lectionary1928Data from "./lectionary/1928/lectionary.json";
import lectionary1945Data from "./lectionary/1945/lectionary.json";
import litanyData from "./office-text/litany.min.json";
import officesData from "./office-text/offices.min.json";
import propersData from "./office-text/propers.json";
import psalterCycleData from "./psalter-cycle.min.json";
import psalterData from "./psalter.min.json";

export type Bcp1928Office = "morning" | "evening";

export type Bcp1928OpeningSentence = {
  season: string;
  text: string;
  citation: string | null;
};

export type Bcp1928OfficeData = {
  id: Bcp1928Office;
  name: string;
  exhortation?: string;
  openingSentences: Bcp1928OpeningSentence[];
  openingVersicles: Array<{ speaker: string; text: string }>;
  suffrages: Array<{ speaker: string; text: string }>;
  invitatory?: {
    name: string;
    citation: string;
    text: string;
    antiphons: Array<{ season: string; text: string }>;
  };
  collects: Record<string, { name: string; text: string }>;
  prayers: Record<
    string,
    | { name: string; text: string }
    | Array<{ name: string; text: string }>
  >;
};

export type Bcp1928OfficesJson = {
  meta: {
    edition: "1928";
    title: string;
    status: string;
    sources: Array<{ role: string; ref: string; url: string; note?: string }>;
    caveats: string[];
  };
  common: {
    lordsPrayer: string;
    gloria: string;
    apostlesCreed: string;
    niceneCreed?: string;
    confession: string;
    absolution: string;
    generalThanksgiving: string;
    chrysostom: string;
    grace: { text: string; citation: string };
  };
  offices: Record<Bcp1928Office, Bcp1928OfficeData>;
};

export type Bcp1928CanticlesJson = typeof canticlesData;

export type Bcp1928LectionaryLessons = {
  psalms: string;
  first: string;
  second: string;
};

export type Bcp1928LectionaryDay = {
  morning?: Bcp1928LectionaryLessons;
  evening?: Bcp1928LectionaryLessons;
};

type Bcp1928LectionaryRecord = string[];

export const BCP1928_LECTIONARY_1945 =
  // SAFETY: vendored 1945 lectionary data; records parsed from the 1945 PDF text extract, byDate preserved from prior extract.
  lectionary1945Data as {
    meta: {
      edition: string;
      title: string;
      status?: string;
      source?: string;
      notes?: string[];
    };
    byDate: Record<string, Bcp1928LectionaryDay>;
    records?: Bcp1928LectionaryRecord[];
    named?: Record<string, Bcp1928LectionaryDay>;
  };

export const BCP1928_LECTIONARY_1928 =
  // SAFETY: vendored 1928 original lectionary data; partial named mapping extracted from the 1928 PDF.
  lectionary1928Data as {
    meta: {
      edition: string;
      title: string;
      status?: string;
      source?: string;
      notes?: string[];
    };
    byDate: Record<string, Bcp1928LectionaryDay>;
    records?: Bcp1928LectionaryRecord[];
    named?: Record<string, Bcp1928LectionaryDay>;
  };

const BCP1928_MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
] as const;

export function getBcp1928DailyLessons(
  month: number,
  day: number,
): Bcp1928LectionaryDay | undefined {
  const monthName = BCP1928_MONTHS[month - 1];
  if (!monthName) return undefined;
  return BCP1928_LECTIONARY_1945.byDate[`${monthName}-${day}`];
}

export type Bcp1928ProperCollect = { name: string; text: string };

export const BCP1928_PROPERS =
  // SAFETY: extracted collect texts from 1928commonprayer.org Standard Book propers page.
  propersData as {
    meta: { source: string; source_alt?: string; notes?: string };
    collects: Bcp1928ProperCollect[];
  };

const BCP1928_PROPERS_BY_NAME = new Map<string, Bcp1928ProperCollect>();
for (const c of BCP1928_PROPERS.collects) {
  const key = c.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (key) BCP1928_PROPERS_BY_NAME.set(key, c);
}

export function getBcp1928CollectByName(name: string): Bcp1928ProperCollect | undefined {
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return BCP1928_PROPERS_BY_NAME.get(key);
}

export const BCP1928_OFFICE_TEXT =
  // SAFETY: offices.min.json is vendored static data matching Bcp1928OfficesJson.
  officesData as Bcp1928OfficesJson;
export const BCP1928_CANTICLES = canticlesData;
export const BCP1928_LITANY = litanyData;
type Bcp1928Psalm = {
  parts: Array<{ title?: string | null; verses: Record<string, string> }>;
};

export const BCP1928_PSALTER =
  // SAFETY: vendored 1928 psalter JSON keyed by psalm number strings.
  psalterData as Record<string, Bcp1928Psalm>;

export type Bcp1928MonthlyPsalms = { morning: string[]; evening: string[] };

export const BCP1928_PSALTER_CYCLE =
  // SAFETY: vendored static 30-day psalter cycle table.
  psalterCycleData as {
    meta: { edition: string; title: string; status?: string };
    days: Record<string, Bcp1928MonthlyPsalms>;
  };

/** monthly psalter for a day of month (1-31), day 31 uses day 30. */
export function getBcp1928MonthlyPsalms(dayOfMonth: number): Bcp1928MonthlyPsalms {
  const d = dayOfMonth >= 31 ? 30 : dayOfMonth <= 0 ? 1 : dayOfMonth;
  return BCP1928_PSALTER_CYCLE.days[String(d)] ?? BCP1928_PSALTER_CYCLE.days["1"];
}

function versesOf1928(psalm: Bcp1928Psalm): PsalmPassage["verses"] {
  const out: PsalmPassage["verses"] = [];
  for (const part of psalm.parts) {
    for (const [number, text] of Object.entries(part.verses)) {
      out.push({ number: Number(number), text: String(text) });
    }
  }
  return out;
}

/** resolve a 1928 psalm ref (e.g. "82", "119:1-32") to a psalm passage. */
export function getBcp1928PsalmPassage(ref: string): PsalmPassage | undefined {
  const m = /^(\d{1,3})(?::(\d+)(?:-(\d+))?)?$/.exec(ref.trim());
  if (!m) return undefined;
  const psalmNum = Number(m[1]);
  const psalm = BCP1928_PSALTER[String(psalmNum)];
  if (!psalm) return undefined;
  const all = versesOf1928(psalm);
  if (!m[2]) return { psalm: psalmNum, verses: all };
  const start = Number(m[2]);
  const end = m[3] ? Number(m[3]) : start;
  return {
    psalm: psalmNum,
    verses: all.filter((v) => v.number >= start && v.number <= end),
  };
}

/** resolve a list of 1928 psalm refs/numbers to passages, preserving order. */
export function getBcp1928PsalmPassages(
  refs: Array<string | number>,
): PsalmPassage[] {
  const out: PsalmPassage[] = [];
  for (const r of refs) {
    const passage = getBcp1928PsalmPassage(String(r));
    if (passage) out.push(passage);
  }
  return out;
}
