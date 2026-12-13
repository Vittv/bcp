import type { CanticleEntry, CanticleSource } from "../canticle";
import { CANTICLE_COUNT, canticleExists, canticlePassage } from "./canticles";

// canticles fall into two wordings, matching the 1979 BCP's S-280 table:
// 1-7 traditional, 8-21 contemporary.
const RITE_GROUPS: { label: string; numbers: number[] }[] = [
  { label: "Traditional", numbers: [1, 2, 3, 4, 5, 6, 7] },
  {
    label: "Contemporary",
    numbers: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21],
  },
];

function entryFor(number: number): CanticleEntry | undefined {
  const passage = canticlePassage(number);
  if (!passage) return undefined;
  return {
    key: String(number),
    title: passage.title ?? "",
    latin: passage.latin ?? undefined,
    source: passage.source ?? undefined,
    note: passage.note ?? undefined,
    sections: passage.sections.map((section) => ({
      title: section.title ?? undefined,
      verses: section.verses,
    })),
  };
}

export const canticleSource: CanticleSource = {
  list() {
    const out: CanticleEntry[] = [];
    for (let n = 1; n <= CANTICLE_COUNT; n++) {
      if (!canticleExists(n)) continue;
      const entry = entryFor(n);
      if (entry) out.push(entry);
    }
    return out;
  },
  byKey: (key) => {
    const number = Number(key);
    return Number.isInteger(number) ? entryFor(number) : undefined;
  },
  groups: () =>
    RITE_GROUPS.map((group) => ({
      label: group.label,
      keys: group.numbers.filter(canticleExists).map(String),
    })).filter((group) => group.keys.length > 0),
};
