import { describe, expect, test } from "bun:test";
import { composeOffice } from "../compose";
import { TOKEN, tokenGroup } from "../tokens";
import type { OfficeDocument } from "../types";

const date = { year: 2026, month: 12, day: 17 };
const OFFICE_IDS = [
  "morning-rite-one",
  "morning-rite-two",
  "noonday",
  "owe",
  "evening-rite-one",
  "evening-rite-two",
  "compline",
] as const;

function tokensOf(doc: OfficeDocument): (string | undefined)[] {
  return doc.sections.flatMap((section) => [
    section.token,
    ...section.nodes.map((node) => node.token),
  ]);
}

describe("office tokens", () => {
  test("no token repeats within an office", () => {
    for (const office of OFFICE_IDS) {
      const tokens = tokensOf(composeOffice(date, office)).filter(
        (token): token is string => token !== undefined,
      );
      expect(new Set(tokens).size).toBe(tokens.length);
    }
  });

  test("every non-empty section is anchored by a row", () => {
    for (const office of OFFICE_IDS) {
      for (const section of composeOffice(date, office).sections) {
        if (section.nodes.length === 0) continue;
        const anchored =
          section.token !== undefined ||
          section.nodes.some((node) => node.token !== undefined);
        expect(anchored).toBe(true);
      }
    }
  });

  test("every token belongs to a known movement", () => {
    for (const office of OFFICE_IDS) {
      const groups = tokensOf(composeOffice(date, office))
        .filter((token): token is string => token !== undefined)
        .map(tokenGroup);
      for (const group of groups) {
        expect(["opening", "word", "prayers"]).toContain(group);
      }
    }
  });

  test("Morning Prayer carries the book's movements", () => {
    const doc = composeOffice(date, "morning-rite-two");
    const tokens = new Set(tokensOf(doc));
    for (const token of [
      TOKEN.openingSentence,
      TOKEN.confession,
      TOKEN.invitatory,
      TOKEN.psalter,
      TOKEN.lessons,
      TOKEN.creed,
      TOKEN.lordsPrayer,
      TOKEN.suffrages,
      TOKEN.collect,
      TOKEN.mission,
    ]) {
      expect(tokens.has(token)).toBe(true);
    }
  });

  test("the movement order follows the book", () => {
    const doc = composeOffice(date, "morning-rite-two");
    const order = tokensOf(doc).filter(
      (token): token is string => token !== undefined,
    );
    const index = (token: string) => order.indexOf(token);
    expect(index(TOKEN.openingSentence)).toBeLessThan(index(TOKEN.invitatory));
    expect(index(TOKEN.invitatory)).toBeLessThan(index(TOKEN.psalter));
    expect(index(TOKEN.psalter)).toBeLessThan(index(TOKEN.lessons));
    expect(index(TOKEN.lessons)).toBeLessThan(index(TOKEN.creed));
    expect(index(TOKEN.creed)).toBeLessThan(index(TOKEN.lordsPrayer));
    expect(index(TOKEN.lordsPrayer)).toBeLessThan(index(TOKEN.collect));
    expect(index(TOKEN.collect)).toBeLessThan(index(TOKEN.mission));
  });
});
