import { describe, expect, test } from "bun:test";
import { composeOffice } from "../../../../lib/office/compose";
import { assignEditionTokens } from "../../../../lib/office/editionTokens";
import { TOKEN } from "../../../../lib/office/tokens";
import type { OfficeDocument } from "../../../../lib/office/types";
import { railControlKey, railEntries } from "../railEntries";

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

function documentTokens(doc: OfficeDocument): string[] {
  return doc.sections
    .filter((section) => section.nodes.length > 0)
    .flatMap((section) => [
      ...(section.token ? [section.token] : []),
      ...section.nodes.flatMap((node) => (node.token ? [node.token] : [])),
    ]);
}

describe("railEntries", () => {
  test("one row per document token, in document order", () => {
    for (const office of OFFICE_IDS) {
      const doc = composeOffice(date, office);
      expect(railEntries(doc).map((row) => row.token)).toEqual(
        documentTokens(doc),
      );
    }
  });

  test("a control lives in exactly one row", () => {
    for (const office of OFFICE_IDS) {
      const seen = new Set<string>();
      for (const row of railEntries(composeOffice(date, office))) {
        for (const control of row.controls) {
          const key = railControlKey(control);
          expect(seen.has(key)).toBe(false);
          seen.add(key);
        }
      }
    }
  });

  test("every picker node resolves to a row (guard)", () => {
    for (const office of OFFICE_IDS) {
      const doc = composeOffice(date, office);
      const seen = new Set(
        railEntries(doc).flatMap((row) => row.controls.map(railControlKey)),
      );
      for (const section of doc.sections) {
        for (const node of section.nodes) {
          if (node.kind === "menu") {
            expect(seen.has(`menu:${node.menu}`)).toBe(true);
          }
          if (node.kind === "canticle") {
            expect(seen.has(`canticle:${node.slot}`)).toBe(true);
          }
          if (node.kind === "section-heading" && node.menu) {
            expect(seen.has(`menu:${node.menu}`)).toBe(true);
          }
        }
      }
    }
  });

  test("canticle pickers stack under the lessons row", () => {
    const rows = railEntries(composeOffice(date, "morning-rite-two"));
    const canticles = (
      rows.find((row) => row.token === TOKEN.lessons)?.controls ?? []
    ).flatMap((control) => (control.kind === "canticle" ? [control] : []));
    expect(canticles.map((control) => control.slot)).toEqual([1, 2]);
    expect(canticles.map((control) => control.caption)).toEqual([
      "First Canticle",
      "Second Canticle",
    ]);
    expect(rows.some((row) => row.token.startsWith("word.canticle"))).toBe(
      false,
    );
  });

  test("keeps the collect, mission and blessing pickers on their rows", () => {
    const rows = railEntries(composeOffice(date, "morning-rite-two"));
    const controls = (token: string) =>
      rows.find((row) => row.token === token)?.controls ?? [];
    expect(controls(TOKEN.collect)).toContainEqual({
      kind: "menu",
      menu: "collect",
    });
    expect(controls(TOKEN.mission)).toContainEqual({
      kind: "menu",
      menu: "mission",
    });
    // a menu node is a picker, not a rule: it joins the row above it
    expect(controls(TOKEN.mission)).toContainEqual({
      kind: "menu",
      menu: "blessing",
    });
  });

  test("the psalms row carries the source switch", () => {
    const rows = railEntries(composeOffice(date, "morning-rite-two"));
    expect(
      rows.find((row) => row.token === TOKEN.psalter)?.controls,
    ).toContainEqual({ kind: "psalm-cycle" });
  });

  test("the invitatory row holds one picker, not two", () => {
    const rows = railEntries(composeOffice(date, "morning-rite-two"));
    const invitatory = rows.find((row) => row.token === TOKEN.invitatory);
    expect(invitatory?.controls).toEqual([
      { kind: "section", sectionKey: "invitatory" },
    ]);
  });

  test("edition documents outline without 1979 section pickers", () => {
    const doc = assignEditionTokens({
      edition: "1662",
      officeName: "Morning Prayer",
      date,
      sections: [
        {
          key: "lessons",
          heading: "The Lessons",
          nodes: [
            {
              kind: "reading",
              lesson: { number: 1, label: "First Lesson", ref: "Isa 9" },
            },
            {
              kind: "canticle",
              slot: "first",
              suggested: true,
              id: "te-deum",
              title: "Te Deum",
            },
          ],
        },
      ],
      notes: [],
    });
    const rows = railEntries(doc);
    expect(rows.map((row) => row.token)).toEqual([TOKEN.lessons]);
    expect(rows[0].controls).toEqual([
      {
        kind: "canticle",
        slot: 1,
        caption: "First Canticle",
      },
    ]);
  });

  test("every edition picker is acknowledged once", () => {
    const doc = assignEditionTokens({
      edition: "1662",
      officeName: "Morning Prayer",
      date,
      sections: [
        {
          key: "confession",
          heading: "The Confession",
          nodes: [
            {
              kind: "text",
              text: "Almighty and most merciful Father.",
              choiceGroup: "absolution",
              choiceId: "no-priest",
              choiceLabel: "No priest",
            },
          ],
        },
        {
          key: "psalms",
          heading: "The Psalms",
          nodes: [{ kind: "psalm", refs: ["50", "95"], passages: [] }],
        },
      ],
      controls: {
        absolution: {
          anchor: "absolution",
          options: [
            { id: "no-priest", label: "No priest" },
            { id: "priest", label: "Priest" },
          ],
        },
        psalm: {
          anchor: "psalm",
          options: [
            { id: "50", label: "50" },
            { id: "95", label: "95" },
          ],
        },
      },
      notes: [],
    });
    const rows = railEntries(doc);
    const keys = rows.flatMap((row) => row.controls.map(railControlKey));
    expect(keys.filter((key) => key === "choice:absolution")).toHaveLength(1);
    expect(keys.filter((key) => key === "choice:psalm")).toHaveLength(1);
    expect(
      rows.find((row) => row.token === TOKEN.confession)?.controls,
    ).toContainEqual({
      kind: "choice",
      anchor: "absolution",
      caption: "Absolution",
    });
    expect(
      rows.find((row) => row.token === TOKEN.psalter)?.controls,
    ).toContainEqual({
      kind: "choice",
      anchor: "psalm",
      caption: "Psalm",
    });
  });

  test("the real 1662 office acknowledges every registered picker", async () => {
    const { composeBcp1662OfficeForDate, officeDocument } = await import(
      "../../../../lib/content/bcp1662"
    );
    const doc = officeDocument(
      await composeBcp1662OfficeForDate(date, "morning"),
    );
    const keys = new Set(
      railEntries(doc).flatMap((row) => row.controls.map(railControlKey)),
    );
    for (const anchor of Object.keys(doc.controls ?? {})) {
      const key =
        anchor === "canticleFirst"
          ? "canticle:1"
          : anchor === "canticleSecond"
            ? "canticle:2"
            : `choice:${anchor}`;
      expect(keys.has(key) || keys.has(`menu:${anchor}`)).toBe(true);
    }
  });
});
