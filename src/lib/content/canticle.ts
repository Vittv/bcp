/**
 * one canticle as an edition prints it, in the shared reference vocabulary.
 * Editions adapt their own tables to this contract; the Canticles page never
 * names an edition.
 */
export type CanticleSectionText = {
  title?: string;
  verses: string[];
};

export type CanticleEntry = {
  /** stable key within the edition: the printed number or the table id. */
  key: string;
  title: string;
  latin?: string;
  source?: string;
  note?: string;
  sections: CanticleSectionText[];
};

export type CanticleGroup = { label: string; keys: string[] };

export type CanticleSource = {
  list(): CanticleEntry[];
  byKey(key: string): CanticleEntry | undefined;
  /** printed groupings, when the edition has them. */
  groups?(): CanticleGroup[];
};

/** split a printed block of text into unnumbered verse lines. */
export function versesFromText(text: string, split: RegExp = /\n/): string[] {
  return text
    .split(split)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

type PrintedCanticle = {
  id: string;
  title: string;
  text: string;
};

/**
 * a source over a table of plain printed canticles (the older books). Office
 * rubrics in the tables are composition directions, not reference content,
 * so only the printed text reaches the page.
 */
export function canticleSourceFrom(
  rows: PrintedCanticle[],
  split: RegExp = /\n/,
): CanticleSource {
  const entries: CanticleEntry[] = rows.map((row) => ({
    key: row.id,
    title: row.title,
    sections: [{ verses: versesFromText(row.text, split) }],
  }));
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  return {
    list: () => entries,
    byKey: (key) => byKey.get(key),
  };
}

export function verseCount(entry: CanticleEntry): number {
  return entry.sections.reduce(
    (sum, section) => sum + section.verses.length,
    0,
  );
}
