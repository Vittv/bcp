// USFM -> our vendored bible JSON format.
// The schema matches src/lib/content/vendor/kjv exactly, so the same
// loaders, types and validation are reusable for any USFM-based vendor.
// Handles the WEBBE and KJV corpora: footnotes (\f...\f*), cross-refs
// (\x...\x*), word wrappers (\w text|attrs\w*, \+w text|attrs\+w*), words of
// Jesus (\wj...\wj*), Hebrew transliterations (\+wh), keywords (\k),
// Selah notes (\qs) and book-title wrappers (\+bk).
// Block markers (\p, \q1, \m...) become per-verse block starts, and words of
// Jesus become [start, end) spans of the cleaned verse text.
// Structural lines (\h, \mt, \d, \s1...) are dropped, so psalm
// superscriptions are excluded to match the vendored KJV.

export type VerseMap = Record<string, string>;
export type ChapterMap = Record<string, VerseMap>;
// verse -> the USFM marker that opens its block (p, q1, q2, m, b, ...)
export type BlockMap = Record<string, Record<string, string>>;
// verse -> [start, end) ranges of the words of Jesus in the cleaned text
export type WordSpanMap = Record<string, Record<string, [number, number][]>>;

export type ParsedBook = {
  chapters: number;
  verses: ChapterMap;
  blocks: BlockMap;
  wordsOfJesus: WordSpanMap;
};

// ranges like \v 28-29 mark a combined verse: the text is kept under the
// first verse number of the range
const verseLine = /^\\v\s+(\d+)(?:[-–—](\d+))?(?:\s(.*))?$/;
const chapterLine = /^\\c\s+(\d+)\s*$/;
const publishedChapterLine = /^\\cp\s+(\d+)\s*$/;
const chapterLabelLine = /^\\cl(?:\s.*)?$/;

// lines that continue the current verse (poetry, prose paragraphs);
// the leading marker is stripped but inline markers stay for cleaning.
const contentLine =
  /^\\(q1|q2|q3|q4|qr|qm|qs|wj|pi1|pi2|pmc|pm|pr|pc|p|m|b|nb|mi|w|add|f|x)(?=[\s*])\s*(.*)$/;

// line-leading markers that open a block: prose paragraphs, poetry lines,
// and explicit breaks. a marker with its own text is a line inside the
// current verse, so only a bare marker opens the next verse's block
const blockLine =
  /^\\(p|m|po|pr|pc|pm|pmc|pmr|pi1|pi2|pi3|q1|q2|q3|q4|qr|qm|qc|qd|b|nb)(?=[\s*]|$)/;

// sentinels that survive text cleaning so words-of-Jesus ranges can be
// measured on the final string
const WOJ_OPEN = "\u0001";
const WOJ_CLOSE = "\u0002";

function stripFootnotesAndRefs(s: string): string {
  // \f + ... \f* and \x ... \x* blocks; replace with a space so words
  // on either side of the removed block don't get glued together
  let out = s;
  out = out.replace(/\\f(?=[\s+])[\s\S]*?\\f\*/g, " ");
  out = out.replace(/\\x(?=[\s])[\s\S]*?\\x\*/g, " ");
  return out;
}

function unwrapMarkers(s: string): string {
  let out = s;
  // \w visible|strong="H123"\w* -> keep the text before the pipe
  out = out.replace(/\\w\s+([^|\\]*)(?:\|[^\\]*)?\\w\*/g, "$1");
  // \+w visible|strong="G123"\+w* -> keep the text before the pipe
  out = out.replace(/\\\+w\s+([^|\\]*)(?:\|[^\\]*)?\\\+w\*/g, "$1");
  // paired markers whose inner text is kept verbatim
  out = out.replace(/\\\+wh([\s\S]*?)\\\+wh\*/g, "$1");
  out = out.replace(/\\\+bk([\s\S]*?)\\\+bk\*/g, "$1");
  out = out.replace(/\\wj([\s\S]*?)\\wj\*/g, "$1");
  out = out.replace(/\\k([\s\S]*?)\\k\*/g, "$1");
  out = out.replace(/\\qs([\s\S]*?)\\qs\*/g, "$1");
  // drop any leftover markers (\fr, \ft, stray closes, unknown codes)
  out = out.replace(/\\[+a-z0-9]+\*?/g, "");
  return out;
}

export type CleanedVerse = { text: string; wordsOfJesus: [number, number][] };

// clean one verse and, on the same pass, measure where the words of Jesus
// land in the cleaned text. sentinels stand in for \wj ... \wj* while the
// text is unwrapped and collapsed, then are removed while recording offsets
export function cleanVerseWithSpans(raw: string): CleanedVerse {
  const marked = raw
    .replace(/\\wj\*/g, WOJ_CLOSE)
    // the space after the open marker goes with it, so removing the
    // sentinel later does not leave a double space
    .replace(/\\wj\s?/g, WOJ_OPEN);
  const cleaned = unwrapMarkers(stripFootnotesAndRefs(marked))
    .replace(/\s+/g, " ")
    // a stripped footnote or cross-ref leaves a space before the
    // punctuation that followed it
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
  const spans: [number, number][] = [];
  const open: number[] = [];
  let text = "";
  for (const ch of cleaned) {
    if (ch === WOJ_OPEN) {
      open.push(text.length);
    } else if (ch === WOJ_CLOSE) {
      const start = open.pop();
      if (start !== undefined && text.length > start) {
        spans.push([start, text.length]);
      }
    } else {
      // a removed marker can leave two spaces where the source had one
      if (ch === " " && text.endsWith(" ")) continue;
      text += ch;
    }
  }
  // an unbalanced open runs to the end of the verse rather than dropping out
  for (const start of open) {
    if (text.length > start) spans.push([start, text.length]);
  }
  // removing the sentinels can expose edge spaces the earlier trim could not
  // see; trim again and move the spans onto the final string
  const lead = text.length - text.trimStart().length;
  const finalText = text.trim();
  const shift = (n: number) =>
    Math.max(0, Math.min(finalText.length, n - lead));
  const finalSpans = spans
    .map(([a, b]): [number, number] => [shift(a), shift(b)])
    .filter(([a, b]) => b > a);
  return { text: finalText, wordsOfJesus: finalSpans };
}

export function cleanVerseText(raw: string): string {
  return cleanVerseWithSpans(raw).text;
}

export function parseUsfmText(usfm: string): ParsedBook {
  const verses: ChapterMap = {};
  const blocks: BlockMap = {};
  const wordsOfJesus: WordSpanMap = {};
  let chapter: number | null = null;
  let chapterHasVerse = false;
  let verseNum: number | null = null;
  let verseParts: string[] = [];
  // the block marker a bare line opened for the next verse
  let pendingBlock: string | null = null;

  const flushVerse = () => {
    if (verseNum !== null && chapter !== null) {
      const cleaned = cleanVerseWithSpans(verseParts.join("\n"));
      if (cleaned.text.length > 0) {
        const chapterKey = String(chapter);
        const verseKey = String(verseNum);
        if (!verses[chapterKey]) verses[chapterKey] = {};
        verses[chapterKey][verseKey] = cleaned.text;
        if (cleaned.wordsOfJesus.length > 0) {
          if (!wordsOfJesus[chapterKey]) wordsOfJesus[chapterKey] = {};
          wordsOfJesus[chapterKey][verseKey] = cleaned.wordsOfJesus;
        }
        chapterHasVerse = true;
      }
    }
    verseNum = null;
    verseParts = [];
  };

  const startChapter = (num: number) => {
    flushVerse();
    chapter = num;
    chapterHasVerse = false;
  };

  for (const rawLine of usfm.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "") continue;

    const vMatch = verseLine.exec(line);
    if (vMatch) {
      flushVerse();
      if (chapter === null) chapter = 1;
      verseNum = parseInt(vMatch[1], 10);
      verseParts = [vMatch[3] ?? ""];
      if (pendingBlock !== null) {
        const chapterKey = String(chapter);
        if (!blocks[chapterKey]) blocks[chapterKey] = {};
        blocks[chapterKey][String(verseNum)] = pendingBlock;
        pendingBlock = null;
      }
      chapterHasVerse = true;
      continue;
    }

    const cMatch = chapterLine.exec(line);
    if (cMatch) {
      startChapter(parseInt(cMatch[1], 10));
      continue;
    }

    const cpMatch = publishedChapterLine.exec(line);
    if (cpMatch) {
      // use the published number (e.g. Psalm 151) unless verses were already placed
      if (!chapterHasVerse) startChapter(parseInt(cpMatch[1], 10));
      continue;
    }

    if (chapterLabelLine.test(line)) continue;

    const cLine = contentLine.exec(line);
    const bMatch = blockLine.exec(line);
    if (bMatch && !(cLine && cLine[2].trim() !== "")) {
      // a bare marker opens the next verse's block; a marker with its own
      // text is a line inside the current verse
      pendingBlock = bMatch[1];
    }
    if (cLine && verseNum !== null) {
      verseParts.push(cLine[2]);
      continue;
    }

    if (cLine === null && !line.startsWith("\\") && verseNum !== null) {
      // plain continuation text without any leading marker
      verseParts.push(line);
    }

    // any remaining backslash line is a structural heading (\s1, \d,
    // \mt1, \sp, ...) and is dropped
  }

  flushVerse();
  // metadata only ever describes verses that survived cleaning
  for (const [chapterKey, chapterBlocks] of Object.entries(blocks)) {
    for (const verseKey of Object.keys(chapterBlocks)) {
      if (verses[chapterKey]?.[verseKey] === undefined) {
        delete chapterBlocks[verseKey];
      }
    }
    if (Object.keys(chapterBlocks).length === 0) delete blocks[chapterKey];
  }
  return {
    chapters: Object.keys(verses).length,
    verses,
    blocks,
    wordsOfJesus,
  };
}
