import { describe, expect, it } from "bun:test";
import { cleanVerseText, cleanVerseWithSpans, parseUsfmText } from "./parse";

describe("cleanVerseText footnote stripping", () => {
  it("removes the space a stripped footnote leaves before punctuation", () => {
    const rq = String.fromCharCode(0x201d); // right double quote
    const raw = `incomprehensible\\f + \\fr 13:18 \\ft or, wonderful\\f*?${rq}`;
    expect(cleanVerseText(raw)).toBe(`incomprehensible?${rq}`);
  });

  it("removes the space a stripped cross-ref leaves before punctuation", () => {
    expect(cleanVerseText("word\\x + \\xo 1:2 \\xt ref\\x*, and")).toBe(
      "word, and",
    );
  });

  it("keeps a single space when the footnote sits between words", () => {
    expect(cleanVerseText("Give\\f + \\fr 3:33 \\ft note\\f* thanks")).toBe(
      "Give thanks",
    );
  });

  it("leaves plain text unchanged", () => {
    expect(cleanVerseText("In the beginning, God created")).toBe(
      "In the beginning, God created",
    );
  });
});

describe("cleanVerseWithSpans", () => {
  it("measures words-of-Jesus offsets on the cleaned text", () => {
    const cleaned = cleanVerseWithSpans(
      "And he said, \\wj Truly I tell you\\wj*, this day.",
    );
    expect(cleaned.text).toBe("And he said, Truly I tell you, this day.");
    expect(cleaned.wordsOfJesus).toEqual([[13, 29]]);
    expect(cleaned.text.slice(13, 29)).toBe("Truly I tell you");
  });

  it("keeps offsets stable across a footnote inside the span", () => {
    const cleaned = cleanVerseWithSpans(
      "\\wj Verily\\f + \\ft a note\\f* I say\\wj* unto you.",
    );
    expect(cleaned.text).toBe("Verily I say unto you.");
    expect(cleaned.wordsOfJesus).toEqual([[0, 12]]);
  });

  it("runs an unbalanced open to the end of the verse", () => {
    const cleaned = cleanVerseWithSpans("He said, \\wj Watch therefore");
    expect(cleaned.text).toBe("He said, Watch therefore");
    expect(cleaned.wordsOfJesus).toEqual([[9, 24]]);
  });

  it("does not leave two spaces where a removed marker sat", () => {
    const cleaned = cleanVerseWithSpans("him, \\wj  Verily\\wj*.");
    expect(cleaned.text).toBe("him, Verily.");
    expect(cleaned.wordsOfJesus).toEqual([[5, 11]]);
  });
});

describe("parseUsfmText metadata", () => {
  it("records a bare block marker for the verse that follows it", () => {
    const parsed = parseUsfmText(
      [
        "\\c 1",
        "\\p",
        "\\v 1 First verse.",
        "\\v 2 Second verse.",
        "\\q1",
        "\\v 3 Third verse.",
      ].join("\n"),
    );
    expect(parsed.blocks).toEqual({ "1": { "1": "p", "3": "q1" } });
  });

  it("does not open a block from a poetry line inside a verse", () => {
    const parsed = parseUsfmText(
      [
        "\\c 1",
        "\\q1",
        "\\v 1 First line, ",
        "\\q2 second line.",
        "\\v 2 Next verse.",
      ].join("\n"),
    );
    expect(parsed.blocks).toEqual({ "1": { "1": "q1" } });
    expect(parsed.verses["1"]["1"]).toBe("First line, second line.");
  });

  it("records words-of-Jesus spans per verse", () => {
    const parsed = parseUsfmText(
      [
        "\\c 1",
        "\\p",
        "\\v 1 He answered, \\wj I am the way\\wj*.",
        "\\v 2 And no one comes.",
      ].join("\n"),
    );
    expect(parsed.wordsOfJesus).toEqual({ "1": { "1": [[13, 25]] } });
    expect(parsed.verses["1"]["1"].slice(13, 25)).toBe("I am the way");
  });

  it("drops a block marker whose verse is empty", () => {
    const parsed = parseUsfmText(
      [
        "\\c 1",
        "\\p",
        "\\v 1 First verse.",
        "\\p",
        "\\v 2",
        "\\p",
        "\\v 3 Third verse.",
      ].join("\n"),
    );
    expect(parsed.blocks).toEqual({ "1": { "1": "p", "3": "p" } });
  });
});
