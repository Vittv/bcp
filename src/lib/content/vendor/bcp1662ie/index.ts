/**
 * 1662 International Edition Daily Office text access. see PROVENANCE.md in
 * this directory for the grant, its scope and the removal runbook. the text is
 * licensed by permission and is not covered by the repository MIT license.
 */
import canticlesData from "./office-text/canticles.min.json";
import collectsProperData from "./office-text/collects-proper.min.json";
import collectsData from "./office-text/collects.min.json";
import litanyData from "./office-text/litany.min.json";
import officesData from "./office-text/offices.min.json";
import prayersData from "./office-text/prayers-thanksgivings.min.json";
import cycleData from "./psalter-cycle.min.json";
import psalterData from "./psalter.min.json";
import type { PsalmPassage } from "../../types";

type Bcp1662iePsalm = {
  parts: { title: string | null; verses: Record<string, string> }[];
};

type Bcp1662ieMeta = {
  edition: string;
  title: string;
  source: string;
  retrieved: string;
  sources: string[];
  caveats: string[];
};

type Bcp1662ieProperCollect = { name: string; date: string; text: string };

export type Bcp1662ieOffice = "morning" | "evening";
export type Bcp1662ieVersicle = { speaker: string; text: string };
export type Bcp1662ieOfficeText = {
  id: Bcp1662ieOffice;
  name: string;
  openingVersicles?: Bcp1662ieVersicle[];
  preces?: Bcp1662ieVersicle[];
  canticles?: { afterFirst?: string[]; afterSecond?: string[] };
};
export type Bcp1662ieCommon = {
  exhortation?: string;
  confession: string;
  absolution_priest: string;
  lords_prayer: string;
  lords_prayer_opening?: string;
  apostles_creed: string;
  athanasian_creed?: string;
  grace: string;
  gloria_patri?: string;
  openingSentences?: Array<{ label: string; text: string; citation?: string }>;
  suffrages?: Bcp1662ieVersicle[];
  venite?: { title: string; rubric?: string; text: string };
  prayers?: Array<{ id: string; title: string; text: string }>;
};
export type Bcp1662ieCanticle = {
  id: string;
  title: string;
  rubric?: string;
  text: string;
};
export type Bcp1662ieFixedCollect = {
  id: string;
  office: Bcp1662ieOffice;
  title: string;
  text: string;
};
export type Bcp1662ieOccasionalPrayer = {
  id: string;
  title: string;
  text: string;
  group: "Prayers" | "Thanksgivings";
};

export const BCP1662IE_PSALTER =
  // SAFETY: the vendored psalter table has numeric psalm entries and one meta entry, validated by scripts/check-bcp1662ie-vendor.ts.
  psalterData as Record<string, Bcp1662iePsalm | Bcp1662ieMeta>;

export const BCP1662IE_PROPER_COLLECTS =
  // SAFETY: the vendored proper-collect table has a collects array, validated by scripts/check-bcp1662ie-vendor.ts.
  collectsProperData as { collects: Bcp1662ieProperCollect[] };

export const BCP1662IE_OFFICES =
  // SAFETY: vendored static IE office-text JSON matching the declared shape; validated by scripts/check-bcp1662ie-vendor.ts.
  officesData as {
    meta: Bcp1662ieMeta;
    common: Bcp1662ieCommon;
    offices: Bcp1662ieOfficeText[];
  };
export const BCP1662IE_CANTICLES =
  // SAFETY: vendored static IE canticles JSON matching the declared shape; validated by scripts/check-bcp1662ie-vendor.ts.
  canticlesData as { meta: Bcp1662ieMeta; canticles: Bcp1662ieCanticle[] };
export const BCP1662IE_FIXED_COLLECTS =
  // SAFETY: vendored static IE collects JSON matching the declared shape; validated by scripts/check-bcp1662ie-vendor.ts.
  collectsData as { meta: Bcp1662ieMeta; collects: Bcp1662ieFixedCollect[] };
export const BCP1662IE_PRAYERS =
  // SAFETY: vendored static IE prayers JSON matching the declared shape; validated by scripts/check-bcp1662ie-vendor.ts.
  prayersData as {
    meta: Bcp1662ieMeta;
    rubric?: string;
    prayers: Array<{ id: string; title: string; text: string }>;
    thanksgivings: Array<{ id: string; title: string; text: string }>;
  };
export const BCP1662IE_LITANY = litanyData;
export const BCP1662IE_PSALTER_CYCLE = cycleData;

function versesOf(psalm: Bcp1662iePsalm): PsalmPassage["verses"] {
  const out: PsalmPassage["verses"] = [];
  for (const part of psalm.parts) {
    for (const [number, text] of Object.entries(part.verses)) {
      out.push({ number: Number(number), text });
    }
  }
  return out.sort((a, b) => a.number - b.number);
}

/** resolve an IE psalm ref (e.g. "82", "119:1-32") to a psalm passage. */
export function getBcp1662iePsalmPassage(
  ref: string,
): PsalmPassage | undefined {
  const m = /^(\d{1,3})(?::(\d+)(?:-(\d+))?)?$/.exec(ref.trim());
  if (!m) return undefined;
  const psalmNum = Number(m[1]);
  const entry = BCP1662IE_PSALTER[String(psalmNum)];
  if (!entry || !("parts" in entry)) return undefined;
  const all = versesOf(entry);
  if (!m[2]) return { psalm: psalmNum, verses: all };
  const start = Number(m[2]);
  const end = m[3] ? Number(m[3]) : start;
  return {
    psalm: psalmNum,
    verses: all.filter((v) => v.number >= start && v.number <= end),
  };
}

/** resolve a list of IE psalm refs/numbers to passages, preserving order. */
export function getBcp1662iePsalmPassages(
  refs: Array<string | number>,
): PsalmPassage[] {
  const out: PsalmPassage[] = [];
  for (const ref of refs) {
    const passage = getBcp1662iePsalmPassage(String(ref));
    if (passage) out.push(passage);
  }
  return out;
}

export function getBcp1662ieOfficeText(office: Bcp1662ieOffice) {
  return BCP1662IE_OFFICES.offices.find((o) => o.id === office);
}

export function getBcp1662ieCanticle(id: string) {
  return BCP1662IE_CANTICLES.canticles.find((c) => c.id === id);
}

export function getBcp1662ieFixedCollects(office: Bcp1662ieOffice) {
  return BCP1662IE_FIXED_COLLECTS.collects.filter((c) => c.office === office);
}

export function getBcp1662ieProperCollect(name: string) {
  return BCP1662IE_PROPER_COLLECTS.collects.find((c) => c.name === name);
}

/** the IE table is keyed by the exact date it was harvested for */
export function getBcp1662ieProperCollectForDate(isoDate: string) {
  return BCP1662IE_PROPER_COLLECTS.collects.find((c) => c.date === isoDate);
}

export function getBcp1662ieOccasionalPrayers(): Bcp1662ieOccasionalPrayer[] {
  // the book prints the thanksgiving before the prayer of St Chrysostom
  const chrysostom = BCP1662IE_PRAYERS.prayers.filter((p) =>
    p.title.includes("Chrysostom"),
  );
  return [
    ...BCP1662IE_PRAYERS.prayers
      .filter((p) => !p.title.includes("Chrysostom"))
      .map((p) => ({
        ...p,
        id: `prayer-${p.id}`,
        group: "Prayers" as const,
      })),
    ...BCP1662IE_PRAYERS.thanksgivings.map((p) => ({
      ...p,
      id: `thanksgiving-${p.id}`,
      group: "Thanksgivings" as const,
    })),
    ...chrysostom.map((p) => ({
      ...p,
      id: `prayer-${p.id}`,
      group: "Prayers" as const,
    })),
  ];
}
