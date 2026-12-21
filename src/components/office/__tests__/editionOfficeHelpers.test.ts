import { describe, expect, it } from "bun:test";
import { isScriptureCitation } from "../EditionOfficeView.helpers";

describe("isScriptureCitation", () => {
  it("reads a bare reference as a citation", () => {
    for (const text of [
      "St Luke 1. 68",
      "St Luke 2. 29",
      "Psalm 100",
      "Isaiah 60. 1.",
      "2 Corinthians 13:14",
    ]) {
      expect(isScriptureCitation(text), text).toBe(true);
    }
  });

  it("keeps an instruction on its rubric line", () => {
    for (const text of [
      "After the First Lesson shall be sung or said the Hymn Te Deum Laudamus.",
      "Or instead Jubilate Deo, the 100th Psalm, page 457.",
      "The Canticle Benedicite, suitable for use in Lent.",
    ]) {
      expect(isScriptureCitation(text), text).toBe(false);
    }
  });
});
