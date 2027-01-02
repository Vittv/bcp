import {
  defaultLordsPrayerForm,
  lordsPrayerForm,
  lordsPrayerLinesForForm,
} from "../../content/lordPrayer";
import type {
  OfficeItem,
  OfficeSection,
  OfficeSectionKey,
  PsalmPassage,
} from "../../content/types";
import type { OfficeCustomization } from "../customization";
import type {
  ComposedNode,
  ComposedSection,
  MenuKey,
  OfficeMenus,
} from "../types";
import { collectNode } from "./collects";
import { buildOfficeMenus, chosenOf } from "./menus";
import { type ComposeContext, convert } from "./shared";

export function officeMenus(ctx: ComposeContext): OfficeMenus | undefined {
  return buildOfficeMenus(ctx, Boolean(collectNode(ctx)));
}

// noonday and compline are composed as one printed page, then split at the
// three menus so each part reads under its own smallcaps heading with its picker
const MENU_SECTION: Record<
  MenuKey,
  { key: OfficeSectionKey; heading: string }
> = {
  psalm: { key: "psalms", heading: "The Psalms" },
  reading: { key: "lessons", heading: "The Reading and Prayers" },
  collect: { key: "prayers", heading: "The Collect" },
  // morning and evening keep their mission picker inline in the suffrages tail
  mission: { key: "suffrages-b", heading: "Prayers for Mission" },
  blessing: { key: "suffrages-b", heading: "The Closing Blessing" },
  "added-prayer": { key: "prayers", heading: "The Collect" },
  "prayer-option": { key: "prayers", heading: "The Prayers and Thanksgivings" },
};

export function composeMenuSections(
  section: OfficeSection,
  ctx: ComposeContext,
): ComposedSection[] {
  const nodes = composeMenuSection(section, ctx);
  const parts: ComposedSection[] = [];
  let current: ComposedSection = {
    key: "opening",
    heading: null,
    nodes: [],
  };
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (
      node.kind === "text" &&
      node.text === "Let us confess our sins to God."
    ) {
      current.nodes.push(node);
      if (current.nodes.length) parts.push(current);
      current = { key: "confession", heading: "Confession of Sin", nodes: [] };
      continue;
    }
    if (node.kind === "menu") {
      if (node.menu === "added-prayer") {
        current.nodes.push(node);
        continue;
      }
      if (current.nodes.length) parts.push(current);
      const meta = MENU_SECTION[node.menu];
      current = {
        key: meta.key,
        heading: meta.heading,
        menu: node.menu,
        nodes: [],
      };
      continue;
    }
    current.nodes.push(node);
  }
  if (current.nodes.length) parts.push(current);
  return parts;
}

// noonday and compline: the single section carries the whole service, and the
// three printed menus recompose around the reader's choices; full text prints
// the entire book page instead, with no pickers
export function composeMenuSection(
  section: OfficeSection,
  ctx: ComposeContext,
): ComposedNode[] {
  const regions = ctx.menuRegions ?? {
    psalms: [],
    readings: [],
    collects: [],
    addedPrayers: [],
  };
  const prefs = ctx.prefs;
  const customization: OfficeCustomization | undefined = prefs.customization;
  const fullText = prefs.fullText === true;

  const chosenPsalm = fullText
    ? ""
    : chosenOf(regions.psalms, customization?.psalmMenu, "suggested");
  const chosenReading = fullText
    ? ""
    : chosenOf(
        regions.readings,
        customization?.readingMenu,
        regions.readings[0]?.id ?? "",
      );
  const dayCollect =
    !fullText &&
    regions.collectRubric !== undefined &&
    ctx.officeId === "noonday"
      ? collectNode(ctx)
      : undefined;
  const chosenCollect = fullText
    ? ""
    : customization?.collectMenu === "day" && dayCollect
      ? "day"
      : chosenOf(
          regions.collects,
          customization?.collectMenu,
          regions.collects[0]?.id ?? "",
        );
  const chosenAddedPrayer = fullText
    ? ""
    : customization?.addedPrayerMenu === "none"
      ? "none"
      : chosenOf(
          regions.addedPrayers ?? [],
          customization?.addedPrayerMenu,
          regions.addedPrayers?.[0]?.id ?? "",
        );

  const nodes: ComposedNode[] = [];
  const items = section.items;
  let inPrayerMenu = false;
  let skipOptionText = false;
  let region: "main" | "psalms" | "readings" | "collects" | "added-prayers" =
    "main";
  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    // a menu ends at its first item outside the alternatives. the terminating
    // rubric returns to the main flow and is handled there
    if (region === "readings" && i >= (regions.readingEnd ?? items.length)) {
      region = "main";
    }
    if (region === "collects" && i >= (regions.collectEnd ?? items.length)) {
      region = "main";
    }
    if (
      region === "added-prayers" &&
      i >= (regions.addedPrayerEnd ?? items.length)
    ) {
      region = "main";
    }

    if (region === "main") {
      if (item.kind === "rubric") {
        skipOptionText = false;
        if (i === regions.psalmRubric) {
          region = "psalms";
          const node = convert(item, prefs);
          if (node) nodes.push(node);
          if (!fullText) nodes.push({ kind: "menu", menu: "psalm" });
          continue;
        }
        if (i === regions.readingRubric) {
          region = "readings";
          const node = convert(item, prefs);
          if (node) nodes.push(node);
          if (!fullText) nodes.push({ kind: "menu", menu: "reading" });
          continue;
        }
        if (i === regions.collectRubric) {
          region = "collects";
          const node = convert(item, prefs);
          if (node) nodes.push(node);
          if (!fullText) nodes.push({ kind: "menu", menu: "collect" });
          if (chosenCollect === "day" && dayCollect !== undefined) {
            nodes.push({ kind: "heading", text: "The Collect of the Day" });
            nodes.push(dayCollect);
          }
          continue;
        }
        if (i === regions.addedPrayerRubric) {
          region = "added-prayers";
          const node = convert(item, prefs);
          if (node) nodes.push(node);
          if (!fullText) nodes.push({ kind: "menu", menu: "added-prayer" });
          continue;
        }
        if (/one of the following prayers?/i.test(item.text)) {
          inPrayerMenu = true;
        } else {
          inPrayerMenu = false;
        }
        // compline closes with the Song of Simeon and its antiphon; the rubric
        // names the antiphon and canticle, so label the canticle before its verses
        if (
          ctx.officeId === "compline" &&
          /service concludes with the Song of Simeon/i.test(item.text)
        ) {
          const node = convert(item, prefs);
          if (node) nodes.push(node);
          continue;
        }
        const node = convert(item, prefs);
        if (node) nodes.push(node);
        continue;
      }
      if (item.kind === "option") {
        // full text prints the whole page, so the compline prayer pair keeps
        // both alternatives
        if (inPrayerMenu && !fullText) skipOptionText = true;
        continue;
      }
      if (skipOptionText) continue;
      // label the Nunc dimittis canticle itself before its verses
      if (
        ctx.officeId === "compline" &&
        item.kind === "text" &&
        item.text.startsWith("Lord, you now have set your servant free")
      ) {
        nodes.push({ kind: "heading", text: "Nunc dimittis" });
      }
      if (item.kind === "heading" && /^the lord'?s prayer$/i.test(item.text)) {
        const node = convert(item, prefs);
        if (node) nodes.push(node);
        const original: string[] = [];
        let j = i + 1;
        while (j < items.length && items[j].kind === "text") {
          original.push(items[j].text);
          j++;
        }
        const style = ctx.prefs.lordsPrayerStyle ?? "default";
        const lines =
          style === "default"
            ? original
            : lordsPrayerLinesForForm(
                lordsPrayerForm(style, defaultLordsPrayerForm(ctx.officeId)),
                {
                  doxology: original.some((line) =>
                    /for th(e|ine) (is the )?kingdom|the kingdom, the power/i.test(
                      line,
                    ),
                  ),
                },
              );
        for (const line of lines) {
          nodes.push({ kind: "text", text: line });
        }
        i = j - 1;
        continue;
      }
      const node = convert(item, prefs);
      if (node) nodes.push(node);
      continue;
    }

    if (region === "psalms") {
      if (item.kind === "rubric") {
        // the Glory rubric ends the psalm menu; the Glory text follows in main
        region = "main";
        const node = convert(item, prefs);
        if (node) nodes.push(node);
        continue;
      }
      if (item.kind === "heading") {
        const block = regions.psalms.find((b) => b.heading === i);
        if (block) {
          const keep =
            fullText || chosenPsalm === "suggested" || chosenPsalm === block.id;
          if (keep) {
            const verseItems = items
              .slice(block.from, block.to + 1)
              .filter((it): it is Extract<OfficeItem, { kind: "text" }> => {
                return it.kind === "text";
              });
            const verses: PsalmPassage["verses"] = verseItems.map(
              (it, index) => ({ number: index + 1, text: it.text }),
            );
            nodes.push({
              kind: "psalm",
              passage: { psalm: block.psalm, verses },
              citation: block.id,
              incipit: block.incipit,
            });
          }
          i = block.to;
        }
        continue;
      }
      const node = convert(item, prefs);
      if (node) nodes.push(node);
      continue;
    }

    if (region === "readings") {
      const block = regions.readings.find((b) => b.from === i);
      if (block) {
        if (fullText || block.id === chosenReading) {
          const kept: ComposedNode[] = [];
          for (let j = block.from; j <= block.to; j++) {
            const node = convert(items[j], prefs);
            if (node) kept.push(node);
          }
          // the book prints the citation at the end of the passage, before
          // the people's response
          const responses = new Set([
            "Thanks be to God.",
            "The Word of the Lord.",
          ]);
          for (let k = kept.length - 1; k >= 0; k--) {
            const node = kept[k];
            if (node.kind === "text" && !responses.has(node.text)) {
              node.citation = block.id;
              break;
            }
          }
          nodes.push(...kept);
        }
        i = block.to;
      }
      continue;
    }

    if (region === "collects") {
      const block = regions.collects.find((b) => b.from === i);
      if (block) {
        if (fullText || block.id === chosenCollect) {
          // a collect prints in the fixed-collect voice, as the closing
          // prayers of morning and evening do; its title rides on the node
          // rather than a separate heading
          const lines: string[] = [];
          const from = block.title ? block.from + 1 : block.from;
          for (let j = from; j <= block.to; j++) {
            const probe = items[j];
            if (probe.kind === "text") lines.push(probe.text);
          }
          nodes.push({
            kind: "fixed-collect",
            text: lines.join("\n"),
            title: block.title,
          });
        }
        i = block.to;
      }
    }

    if (region === "added-prayers") {
      const block = (regions.addedPrayers ?? []).find((b) => b.from === i);
      if (block) {
        if (
          fullText ||
          (chosenAddedPrayer !== "none" && block.id === chosenAddedPrayer)
        ) {
          for (let j = block.from; j <= block.to; j++) {
            const node = convert(items[j], prefs);
            if (node) nodes.push(node);
          }
        }
        i = block.to;
        continue;
      }
      if (fullText && item.kind === "option") {
        const node = convert(item, prefs);
        if (node) nodes.push(node);
      }
    }
  }
  return nodes;
}
