import type { OfficeItem, OfficeSection } from "../../content/types";
import type { ComposedNode } from "../types";
import { keepSeasonGroup } from "./collects";
import { type ComposeContext, convert } from "./shared";

export function isOpeningSentenceSection(section: OfficeSection): boolean {
  return (
    section.key === "opening" &&
    section.items.some(
      (item) =>
        item.kind === "rubric" && /sentences of Scripture/i.test(item.text),
    )
  );
}

export type SentenceGroup = { season: string; texts: string[] };

export function sentenceGroups(section: OfficeSection): {
  groups: SentenceGroup[];
  leading: OfficeItem[];
} {
  const groups: SentenceGroup[] = [];
  const leading: OfficeItem[] = [];
  let current: SentenceGroup | undefined;
  for (const item of section.items) {
    if (item.kind === "season") {
      current = { season: item.text, texts: [] };
      groups.push(current);
      continue;
    }
    if (current) {
      if (
        item.kind === "text" &&
        !item.text.startsWith("*") &&
        item.text.trim().length > 0
      ) {
        current.texts.push(item.text);
      }
    } else {
      leading.push(item);
    }
  }
  // Evening Prayer prints one flat list with no season headings. It behaves
  // like a single group, whose first sentence is the default.
  if (groups.length === 0) {
    const texts = leading
      .filter(
        (item): item is Extract<OfficeItem, { kind: "text" }> =>
          item.kind === "text" &&
          !item.text.startsWith("*") &&
          item.text.trim().length > 0,
      )
      .map((item) => item.text);
    const rubrics = leading.filter((item) => item.kind !== "text");
    return {
      groups: [{ season: "At any Time", texts }],
      leading: rubrics,
    };
  }
  return { groups, leading };
}

export function composeOpeningSentence(
  section: OfficeSection,
  ctx: ComposeContext,
): ComposedNode[] {
  const nodes: ComposedNode[] = [];
  const { groups, leading } = sentenceGroups(section);
  for (const item of leading) {
    const node = convert(item, ctx.prefs);
    if (node) nodes.push(node);
  }
  const override = ctx.prefs.customization?.opening;
  let chosen: string[] = [];
  if (ctx.prefs.fullText) {
    // the reference page's Full text mode prints the whole menu
    chosen = groups.flatMap((group) => group.texts);
  } else if (override === "all") {
    for (const group of groups) {
      if (!keepSeasonGroup(group.season, ctx)) continue;
      chosen.push(...group.texts);
    }
  } else if (typeof override === "string") {
    const match = groups
      .flatMap((group) => group.texts)
      .find((text) => text === override);
    if (match) chosen = [match];
  }
  if (chosen.length === 0) {
    const suggested = suggestedOpeningText(groups, ctx);
    if (suggested) chosen = [suggested];
  }
  for (const text of chosen) {
    nodes.push({ kind: "text", text, speaker: undefined });
  }
  return nodes;
}

// the sentence that renders with no override: the current season's first
// sentence, or the first of the "At any Time" list when no season matches.
export function suggestedOpeningText(
  groups: readonly SentenceGroup[],
  ctx: ComposeContext,
): string | undefined {
  const specific = groups.find(
    (group) =>
      group.season !== "At any Time" &&
      keepSeasonGroup(group.season, ctx) &&
      group.texts.length > 0,
  );
  const anyTime = groups.find((group) => group.season === "At any Time");
  return (specific ?? anyTime)?.texts[0];
}

// the book directs a deacon or lay person to substitute the first person
// plural in the absolution; derive it from the printed priest form
export function deaconAbsolution(text: string): string {
  return text.replace(/\byour\b/gi, "our").replace(/\byou\b/gi, "us");
}
