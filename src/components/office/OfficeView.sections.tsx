import type { OfficeDocumentNode } from "../../lib/content/officeDocument";
import {
  type OfficeSectionEntry,
  officeNodeKey,
} from "../../lib/office/officeSections";
import type { ComposedNode, ComposedSection } from "../../lib/office/types";
import type { OfficeNodeFlags } from "./OfficeSectionList";
import { sectionKeys } from "./OfficeView.shared";

/**
 * the 1979 section as printed entries: psalms narrow to the chosen citation,
 * the creed and the Lord's Prayer merge their continuation lines, and every
 * entry keeps a stable key.
 */
export function sectionEntries(
  section: ComposedSection,
  psalmChoice?: string,
): OfficeSectionEntry[] {
  const filtered =
    section.key === "psalms" && psalmChoice
      ? section.nodes.filter(
          (node) => node.kind !== "psalm" || node.citation === psalmChoice,
        )
      : section.nodes;
  const nodes: ComposedNode[] = [];
  for (let i = 0; i < filtered.length; i++) {
    const node = filtered[i];
    if (
      section.key === "creed" &&
      node.kind === "text" &&
      /^i believe in god/i.test(node.text.trimStart())
    ) {
      let merged = node.text.replace(/\s*\n\s*/g, " ").trim();
      let j = i + 1;
      while (j < filtered.length) {
        const next = filtered[j];
        if (next.kind !== "text") break;
        merged =
          `${merged} ${next.text.replace(/\s*\n\s*/g, " ").trim()}`.trim();
        j++;
      }
      nodes.push({ ...node, text: merged });
      i = j - 1;
      continue;
    }
    if (
      node.kind === "text" &&
      /^our father\b/i.test(node.text.trimStart()) &&
      !/deliver us from evil/i.test(node.text)
    ) {
      let merged = node.text.replace(/\s*\n\s*/g, " ").trim();
      let j = i + 1;
      while (j < filtered.length) {
        const next = filtered[j];
        if (next.kind !== "text") break;
        merged =
          `${merged} ${next.text.replace(/\s*\n\s*/g, " ").trim()}`.trim();
        j++;
        if (/deliver us from evil/i.test(next.text)) break;
      }
      if (j > i + 1) {
        nodes.push({ ...node, text: merged });
        i = j - 1;
        continue;
      }
    }
    nodes.push(node);
  }
  const keys = sectionKeys(nodes);
  return nodes.map((node, index) => ({ node, index, key: keys[index] }));
}

/**
 * the 1979 drop caps: the first confessional paragraph, the Lord's Prayer, the
 * mission prayer, an added prayer, the creed, and the two named thanksgivings.
 */
export function dropCapFlags(
  section: ComposedSection,
  entries: OfficeSectionEntry[],
): Map<number, OfficeNodeFlags> {
  const dropCapKeys = new Set<string>();
  const keys = entries.map(
    (entry) => entry.key ?? officeNodeKey(section.key, entry.index),
  );
  const isDropCapText = (node: OfficeDocumentNode) =>
    node.kind === "text" &&
    !node.speaker &&
    !node.text.includes(" * ") &&
    node.text.length >= 60;
  if (section.key === "confession") {
    let firstTextSeen = false;
    for (let i = 0; i < entries.length; i++) {
      const node = entries[i].node;
      if (isDropCapText(node) && node.kind === "text") {
        if (!firstTextSeen || node.text.startsWith("Almighty God")) {
          dropCapKeys.add(keys[i]);
        }
        firstTextSeen = true;
      }
    }
  }
  for (let i = 0; i < entries.length; i++) {
    const node = entries[i].node;
    if (
      isDropCapText(node) &&
      node.kind === "text" &&
      node.text.startsWith("Our Father")
    ) {
      dropCapKeys.add(keys[i]);
    }
  }
  if (
    section.menu === "mission" ||
    section.heading?.toLowerCase().includes("prayers for mission")
  ) {
    for (let j = 0; j < entries.length; j++) {
      const next = entries[j].node;
      if (
        next.kind === "section-heading" ||
        next.kind === "heading" ||
        next.kind === "rubric" ||
        next.kind === "menu"
      )
        continue;
      if (isDropCapText(next)) {
        dropCapKeys.add(keys[j]);
        break;
      }
    }
  }
  for (let i = 0; i < entries.length; i++) {
    const node = entries[i].node;
    if (
      node.kind === "section-heading" &&
      node.text.toLowerCase().includes("mission")
    ) {
      for (let j = i + 1; j < entries.length; j++) {
        const next = entries[j].node;
        if (next.kind === "section-heading" || next.kind === "heading") break;
        if (next.kind === "rubric" || next.kind === "menu") continue;
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
      }
    }
  }
  for (let i = 0; i < entries.length; i++) {
    const node = entries[i].node;
    if (node.kind === "menu" && node.menu === "added-prayer") {
      for (let j = i + 1; j < entries.length; j++) {
        const next = entries[j].node;
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
        if (next.kind === "heading" || next.kind === "section-heading") break;
      }
    }
  }
  if (section.key === "creed") {
    for (let i = 0; i < entries.length; i++) {
      if (isDropCapText(entries[i].node)) {
        dropCapKeys.add(keys[i]);
        break;
      }
    }
  }
  for (let i = 0; i < entries.length; i++) {
    const node = entries[i].node;
    if (
      (node.kind === "rubric" || node.kind === "heading") &&
      (node.text === "The General Thanksgiving" ||
        node.text === "A Prayer of St. Chrysostom")
    ) {
      for (let j = i + 1; j < entries.length; j++) {
        const next = entries[j].node;
        if (next.kind !== "text") break;
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
      }
    }
  }
  return new Map(
    entries.map((_, index) => [
      index,
      { dropCap: dropCapKeys.has(keys[index]) },
    ]),
  );
}

/** the key of the document's final header, computed over the raw sections. */
export function lastHeaderKeyFor(
  sections: ComposedSection[],
): string | undefined {
  const keys: string[] = [];
  for (const section of sections) {
    if (section.heading) keys.push(`section:${section.key}`);
    const nodeKeys = sectionKeys(section.nodes);
    section.nodes.forEach((node, i) => {
      if (node.kind === "section-heading") {
        keys.push(`node:${section.key}:${nodeKeys[i]}`);
      }
    });
  }
  return keys.at(-1);
}
