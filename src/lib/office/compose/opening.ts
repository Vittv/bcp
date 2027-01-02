import { weekday } from "../../calendar";
import {
  defaultLordsPrayerForm,
  lordsPrayerForm,
  lordsPrayerLinesForForm,
} from "../../content/lordPrayer";
import type { OfficeSection, PsalmPassage } from "../../content/types";
import type { ComposedNode } from "../types";
import { keepOccasionalCollect, keepSeasonGroup } from "./collects";
import {
  composeOpeningSentence,
  deaconAbsolution,
  isOpeningSentenceSection,
} from "./openingSentence";
import { type ComposeContext, convert } from "./shared";

export function composeOpening(
  section: OfficeSection,
  ctx: ComposeContext,
): ComposedNode[] {
  // Morning and Evening Prayer open with a menu of Scripture sentences. The
  // generic composer below would print every matching group; the office
  // wants one sentence by default.
  if (section.key === "opening" && isOpeningSentenceSection(section)) {
    return composeOpeningSentence(section, ctx);
  }
  const nodes: ComposedNode[] = [];
  let keep = true; // season-group state for opening sentences
  let inOption = false;
  let inCollectMenu = false;
  let inPrayerMenu = false;
  let collectKept = false;
  let collectTitle: string | undefined;
  let collectBuf: string[] = [];
  let skipAbsolution = false;
  let absolutionNext = false;
  // short confession: the opening exhortation is the first text of the
  // section, the prayer itself follows it
  let skipConfessionParagraph =
    section.key === "confession" &&
    ctx.prefs.customization?.confessionLength === "short";
  const items = section.items;
  let idx = 0;
  while (idx < items.length) {
    const item = items[idx];
    if (skipAbsolution) {
      idx++;
      continue;
    }
    if (skipConfessionParagraph) {
      if (item.kind === "text") {
        skipConfessionParagraph = false;
        idx++;
        continue;
      }
    }
    if (item.kind === "season") {
      keep = keepSeasonGroup(item.text, ctx);
      if (keep) nodes.push({ kind: "heading", text: item.text });
      idx++;
      continue;
    }
    if (item.kind === "option") {
      inOption = true;
      idx++;
      continue;
    }
    if (item.kind === "heading") {
      if (collectBuf.length > 0) {
        nodes.push({
          kind: "fixed-collect",
          text: collectBuf.join("\n"),
          title: collectTitle,
        });
        collectBuf = [];
        collectTitle = undefined;
      }
      inOption = false;
      inCollectMenu = false;
      inPrayerMenu = false;

      if (/^the lord'?s prayer$/i.test(item.text)) {
        if (keep) {
          const node = convert(item, ctx.prefs);
          if (node) nodes.push(node);
        }
        idx++;
        const original: string[] = [];
        while (idx < items.length && items[idx].kind === "text") {
          original.push(items[idx].text);
          idx++;
        }
        if (keep) {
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
        }
        continue;
      }

      // daily-devotions single reading: the "A Reading" heading carries the
      // lesson citation, followed by the BCP-printed passage text which we
      // replace with the same inline KJV rendering used for office lessons.
      if (item.text === "A Reading" && item.citation) {
        nodes.push({
          kind: "lessons",
          lessons: [{ number: 1, label: "A Reading", ref: item.citation }],
        });
        idx++;
        while (idx < items.length && items[idx].kind === "text") idx++;
        continue;
      }

      // daily-devotions fixed collect: the "The Collect" heading is followed
      // by the collect text, optionally an "or this" alternative to drop.
      if (item.text === "The Collect") {
        const buf: string[] = [];
        idx++;
        while (idx < items.length && items[idx].kind === "text") {
          buf.push(items[idx].text);
          idx++;
        }
        if (idx < items.length && items[idx].kind === "option") {
          idx++;
          while (idx < items.length && items[idx].kind === "text") idx++;
        }
        if (buf.length > 0)
          nodes.push({
            kind: "fixed-collect",
            text: buf.join("\n"),
            title: "The Collect",
          });
        continue;
      }

      const psalmMatch = item.text.match(/^(?:From )?Psalm (\d+)\s*(.*)/);
      if (psalmMatch && keep) {
        const psalmNum = Number(psalmMatch[1]);
        const incipit = psalmMatch[2]?.trim() || undefined;
        const verses: PsalmPassage["verses"] = [];
        let j = idx + 1;
        while (j < items.length && items[j].kind === "text") {
          verses.push({ number: verses.length + 1, text: items[j].text });
          j++;
        }
        if (verses.length > 0) {
          nodes.push({
            kind: "psalm",
            passage: { psalm: psalmNum, verses },
            citation: String(psalmNum),
            incipit,
          });
          idx = j;
          continue;
        }
      }
      if (keep) {
        const node = convert(item, ctx.prefs);
        if (node) nodes.push(node);
      }
      idx++;
      continue;
    }
    if (item.kind === "rubric") {
      inOption = false;
      const text = item.text;
      if (
        ctx.prefs.personalMode &&
        section.key === "confession" &&
        /Priest.*stands and says/i.test(text)
      ) {
        skipAbsolution = true;
        idx++;
        continue;
      }
      if (
        section.key === "confession" &&
        /Priest.*stands and says/i.test(text)
      ) {
        absolutionNext = true;
      }
      if (
        /(one or more of the following Collect|one of the following Collects?)/i.test(
          text,
        )
      ) {
        inCollectMenu = true;
        collectKept = false;
        collectTitle = undefined;
        collectBuf = [];
      } else if (/(one of the following prayers?)/i.test(text)) {
        inCollectMenu = false;
        inPrayerMenu = true;
      } else if (inCollectMenu && text.startsWith("A Collect for ")) {
        // flush any pending collect before starting a new titled one
        if (collectBuf.length > 0) {
          nodes.push({
            kind: "fixed-collect",
            text: collectBuf.join("\n"),
            title: collectTitle,
          });
          collectBuf = [];
        }
        collectTitle = text;
        collectKept = !keepOccasionalCollect(text, weekday(ctx.date));
        if (collectKept) {
          idx++;
          continue;
        }
      } else {
        if (collectBuf.length > 0) {
          nodes.push({
            kind: "fixed-collect",
            text: collectBuf.join("\n"),
            title: collectTitle,
          });
          collectBuf = [];
          collectTitle = undefined;
        }
        inCollectMenu = false;
      }
      if (keep) {
        const node = convert(item, ctx.prefs);
        if (node) nodes.push(node);
      }
      idx++;
      continue;
    }
    if (item.kind === "text" && absolutionNext) {
      absolutionNext = false;
      const useUs = (ctx.prefs.customization?.absolution ?? "us") === "us";
      nodes.push({
        kind: "text",
        text: useUs ? deaconAbsolution(item.text) : item.text,
      });
      idx++;
      continue;
    }
    if (inCollectMenu) {
      if (collectKept) {
        idx++;
        continue;
      }
      if (item.kind === "text") {
        collectBuf.push(item.text);
        if (item.speaker === "people") {
          nodes.push({
            kind: "fixed-collect",
            text: collectBuf.join("\n"),
            title: collectTitle,
          });
          collectBuf = [];
          collectTitle = undefined;
        }
      }
      idx++;
      continue;
    }
    if ((inOption && !inPrayerMenu) || !keep) {
      idx++;
      continue;
    }
    const node = convert(item, ctx.prefs);
    if (node) nodes.push(node);
    idx++;
  }
  return nodes;
}

// the menu rows the inline controls show. the suggested option leads and the
// remaining rows follow the printed order
// lesson references render as labeled placeholders until Bible text ships.
// readings and canticles interleave as the book directs: after the first
// reading, after the second, then (with three lessons) the Gospel. The
// office JSON's canticle menu is ignored; canticle text comes from the
// catalog so the suggested table can choose it.
