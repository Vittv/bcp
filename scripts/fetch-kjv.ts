#!/usr/bin/env bun
/**
 * Fetch the King James Version from the eBible.org USFM source and convert it
 * to our JSON format using tools/usfm/parse.ts.
 *
 * Usage: bun scripts/fetch-kjv.ts
 */

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { KjvBook } from "../src/lib/content/types";
import { parseUsfmText } from "../tools/usfm/parse";
import { ensureKjvUsfmSource } from "./shared";

const OUT_DIR = join(import.meta.dir, "../src/lib/content/vendor/kjv");

// Our book metadata, abbrev and testament
const BOOKS: {
  book: string;
  abbrev: string;
  testament: "OT" | "NT";
}[] = [
  // OT
  { book: "Genesis", abbrev: "Gen", testament: "OT" },
  { book: "Exodus", abbrev: "Exod", testament: "OT" },
  { book: "Leviticus", abbrev: "Lev", testament: "OT" },
  { book: "Numbers", abbrev: "Num", testament: "OT" },
  { book: "Deuteronomy", abbrev: "Deut", testament: "OT" },
  { book: "Joshua", abbrev: "Josh", testament: "OT" },
  { book: "Judges", abbrev: "Judg", testament: "OT" },
  { book: "Ruth", abbrev: "Ruth", testament: "OT" },
  { book: "1 Samuel", abbrev: "1 Sam", testament: "OT" },
  { book: "2 Samuel", abbrev: "2 Sam", testament: "OT" },
  { book: "1 Kings", abbrev: "1 Kgs", testament: "OT" },
  { book: "2 Kings", abbrev: "2 Kgs", testament: "OT" },
  { book: "1 Chronicles", abbrev: "1 Chr", testament: "OT" },
  { book: "2 Chronicles", abbrev: "2 Chr", testament: "OT" },
  { book: "Ezra", abbrev: "Ezra", testament: "OT" },
  { book: "Nehemiah", abbrev: "Neh", testament: "OT" },
  { book: "Esther", abbrev: "Esth", testament: "OT" },
  { book: "Job", abbrev: "Job", testament: "OT" },
  { book: "Psalms", abbrev: "Ps", testament: "OT" },
  { book: "Proverbs", abbrev: "Prov", testament: "OT" },
  { book: "Ecclesiastes", abbrev: "Eccl", testament: "OT" },
  { book: "Song of Solomon", abbrev: "Song", testament: "OT" },
  { book: "Isaiah", abbrev: "Isa", testament: "OT" },
  { book: "Jeremiah", abbrev: "Jer", testament: "OT" },
  { book: "Lamentations", abbrev: "Lam", testament: "OT" },
  { book: "Ezekiel", abbrev: "Ezek", testament: "OT" },
  { book: "Daniel", abbrev: "Dan", testament: "OT" },
  { book: "Hosea", abbrev: "Hos", testament: "OT" },
  { book: "Joel", abbrev: "Joel", testament: "OT" },
  { book: "Amos", abbrev: "Amos", testament: "OT" },
  { book: "Obadiah", abbrev: "Obad", testament: "OT" },
  { book: "Jonah", abbrev: "Jonah", testament: "OT" },
  { book: "Micah", abbrev: "Mic", testament: "OT" },
  { book: "Nahum", abbrev: "Nah", testament: "OT" },
  { book: "Habakkuk", abbrev: "Hab", testament: "OT" },
  { book: "Zephaniah", abbrev: "Zeph", testament: "OT" },
  { book: "Haggai", abbrev: "Hag", testament: "OT" },
  { book: "Zechariah", abbrev: "Zech", testament: "OT" },
  { book: "Malachi", abbrev: "Mal", testament: "OT" },
  // NT
  { book: "Matthew", abbrev: "Matt", testament: "NT" },
  { book: "Mark", abbrev: "Mark", testament: "NT" },
  { book: "Luke", abbrev: "Luke", testament: "NT" },
  { book: "John", abbrev: "John", testament: "NT" },
  { book: "Acts", abbrev: "Acts", testament: "NT" },
  { book: "Romans", abbrev: "Rom", testament: "NT" },
  { book: "1 Corinthians", abbrev: "1 Cor", testament: "NT" },
  { book: "2 Corinthians", abbrev: "2 Cor", testament: "NT" },
  { book: "Galatians", abbrev: "Gal", testament: "NT" },
  { book: "Ephesians", abbrev: "Eph", testament: "NT" },
  { book: "Philippians", abbrev: "Phil", testament: "NT" },
  { book: "Colossians", abbrev: "Col", testament: "NT" },
  { book: "1 Thessalonians", abbrev: "1 Thess", testament: "NT" },
  { book: "2 Thessalonians", abbrev: "2 Thess", testament: "NT" },
  { book: "1 Timothy", abbrev: "1 Tim", testament: "NT" },
  { book: "2 Timothy", abbrev: "2 Tim", testament: "NT" },
  { book: "Titus", abbrev: "Titus", testament: "NT" },
  { book: "Philemon", abbrev: "Phlm", testament: "NT" },
  { book: "Hebrews", abbrev: "Heb", testament: "NT" },
  { book: "James", abbrev: "Jas", testament: "NT" },
  { book: "1 Peter", abbrev: "1 Pet", testament: "NT" },
  { book: "2 Peter", abbrev: "2 Pet", testament: "NT" },
  { book: "1 John", abbrev: "1 John", testament: "NT" },
  { book: "2 John", abbrev: "2 John", testament: "NT" },
  { book: "3 John", abbrev: "3 John", testament: "NT" },
  { book: "Jude", abbrev: "Jude", testament: "NT" },
  { book: "Revelation", abbrev: "Rev", testament: "NT" },
];

const BOOK_BY_NAME = new Map(BOOKS.map((b) => [b.book, b]));

async function main() {
  console.log("Fetching and parsing KJV USFM...\n");
  const extractedDir = await ensureKjvUsfmSource();
  await mkdir(OUT_DIR, { recursive: true });

  const books: typeof BOOKS = [];
  for (const file of await readdir(extractedDir)) {
    if (!file.endsWith("eng-kjv.usfm")) continue;
    const usfm = await readFile(join(extractedDir, file), "utf8");
    const name = usfm.match(/^\\h\s+(.+)$/m)?.[1]?.trim();
    const info = name ? BOOK_BY_NAME.get(name) : undefined;
    if (!info) continue;
    const parsed = parseUsfmText(usfm);

    // the source carries a print pilcrow at paragraph starts; blocks already
    // record those breaks, so the character is dropped from the text
    const verses: KjvBook["verses"] = {};
    for (const [ch, chapter] of Object.entries(parsed.verses)) {
      verses[ch] = {};
      for (const [v, text] of Object.entries(chapter)) {
        verses[ch][v] = text.replace(/¶\s*/g, "").trim();
      }
    }

    const book: KjvBook = {
      book: info.book,
      abbrev: info.abbrev,
      testament: info.testament,
      chapters: parsed.chapters,
      verses,
    };
    if (Object.keys(parsed.blocks).length > 0) book.blocks = parsed.blocks;
    if (Object.keys(parsed.wordsOfJesus).length > 0) {
      book.wordsOfJesus = parsed.wordsOfJesus;
    }

    const filename = `${info.abbrev.toLowerCase().replace(/\s+/g, "")}.json`;
    await writeFile(join(OUT_DIR, filename), `${JSON.stringify(book)}\n`);
    books.push(info);
    console.log(`  ✓ ${info.book} → ${filename} (${parsed.chapters} chapters)`);
  }

  if (books.length !== BOOKS.length) {
    throw new Error(`expected ${BOOKS.length} books, got ${books.length}`);
  }

  // generate lazy loaders (per-book chunks) and a lightweight barrel
  // prefix with b_ to make valid JS identifiers (can't start with number)
  const toId = (abbrev: string) =>
    `b_${abbrev.toLowerCase().replace(/\s+/g, "")}`;
  const filenameOf = (abbrev: string) =>
    abbrev.toLowerCase().replace(/\s+/g, "");

  const loaderEntries = books
    .map(
      (b) =>
        `  "${toId(b.abbrev)}": () => import("./${filenameOf(b.abbrev)}.json"),`,
    )
    .join("\n");

  const loaders = `// Auto-generated by scripts/fetch-kjv.ts, do not edit manually
export const loaders: Record<string, () => Promise<any>> = {
${loaderEntries}
};
`;

  await writeFile(join(OUT_DIR, "loaders.ts"), loaders);

  const bundledImports = books
    .map(
      (b) => `import ${toId(b.abbrev)} from "./${filenameOf(b.abbrev)}.json";`,
    )
    .join("\n");
  const bundledEntries = books
    .map((b) => `  "${toId(b.abbrev)}": ${toId(b.abbrev)},`)
    .join("\n");
  const bundled = `// Auto-generated by scripts/fetch-kjv.ts, do not edit manually
${bundledImports}

import type { KjvBook } from "../../types";

type BundledKjvBook = Omit<KjvBook, "testament"> & { testament: string };

export const books: Record<string, BundledKjvBook> = {
${bundledEntries}
};
`;
  await writeFile(join(OUT_DIR, "bundled.ts"), bundled);

  const barrel = `// Auto-generated by scripts/fetch-kjv.ts, do not edit manually
export { loaders } from "./loaders";
`;

  await writeFile(join(OUT_DIR, "index.ts"), barrel);
  console.log(
    `\n✓ Generated loaders, bundled, and barrel with ${BOOKS.length} books`,
  );
  console.log(`✓ Done!`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
