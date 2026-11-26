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

export const BCP1662IE_PSALTER =
  // SAFETY: the vendored psalter table has numeric psalm entries and one meta entry, validated by scripts/check-bcp1662ie-vendor.ts.
  psalterData as Record<string, Bcp1662iePsalm | Bcp1662ieMeta>;

export const BCP1662IE_PROPER_COLLECTS =
  // SAFETY: the vendored proper-collect table has a collects array, validated by scripts/check-bcp1662ie-vendor.ts.
  collectsProperData as { collects: Bcp1662ieProperCollect[] };

export const BCP1662IE_OFFICES = officesData;
export const BCP1662IE_CANTICLES = canticlesData;
export const BCP1662IE_FIXED_COLLECTS = collectsData;
export const BCP1662IE_PRAYERS = prayersData;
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
