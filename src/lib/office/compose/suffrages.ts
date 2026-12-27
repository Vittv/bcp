import type { OfficeSection } from "../../content/types";
import type { ComposedNode } from "../types";
import {
  collectNode,
  flushCollectBuf,
  holyDayCollectNode,
  PRAYER_TITLES,
} from "./collects";
import { chosenOf } from "./menus";
import { chosenBlessingId, chosenMissionId } from "./mission";
import { type ComposeContext, convert, isEveningOffice } from "./shared";

export function suffragesChoice(ctx: ComposeContext): "a" | "b" {
  const explicit = ctx.prefs.customization?.suffrages;
  if (explicit === "a" || explicit === "b") return explicit;
  // the printed books suggest B in the morning and A in the evening
  return isEveningOffice(ctx.officeId) ? "a" : "b";
}

export function composeSuffragesB(
  section: OfficeSection,
  ctx: ComposeContext,
): ComposedNode[] {
  const collect = collectNode(ctx);
  const nodes: ComposedNode[] = [];
  // when A is the chosen suffrages, B's versicles are skipped and only the
  // shared tail (collects, mission prayer, thanksgiving, closing) runs.
  let inTail = suffragesChoice(ctx) === "b";
  // within each option menu only the first alternative (text + its response)
  // is kept; occasional collects are trimmed to the day-appropriate ones.
  let menu: "prayers" | "mission" | "thanksgiving" | "closing" = "prayers";
  let keepGroup = true;
  let firstKept = false;
  let collectTitle: string | undefined;
  let collectBuf: string[] = [];
  const fullText = ctx.prefs.fullText === true;
  // the printed page has no collect heading; give the tail the same smallcaps
  // section rule Noonday and Compline use, once the versicles are past
  let collectHeaderEmitted = false;
  const collectHeader = () => {
    if (collectHeaderEmitted) return;
    nodes.push({
      kind: "section-heading",
      text: "The Collect",
      menu: collectBlocks.length > 0 && !fullText ? "collect" : undefined,
    });
    collectHeaderEmitted = true;
  };
  // one collect is printed by default, with a picker for the printed list;
  // the collect of the day is the suggested option when the book offers one
  const collectBlocks = ctx.collectBlocks ?? [];
  const chosenCollect = chosenOf(
    [{ id: "suggested" }, ...collectBlocks],
    ctx.prefs.customization?.collectMenu,
    "suggested",
  );
  // one mission prayer and one closing blessing are printed by default
  const missionBlocks = ctx.missionBlocks ?? [];
  const chosenMission = chosenMissionId(missionBlocks, ctx.prefs.customization);
  const blessingBlockList = ctx.blessingBlocks ?? [];
  const chosenBlessing = chosenBlessingId(
    blessingBlockList,
    ctx.prefs.customization,
  );
  for (const [idx, item] of section.items.entries()) {
    if (!inTail) {
      if (
        item.kind === "rubric" &&
        /The Officiant then says one or more of the following Collects/i.test(
          item.text,
        )
      ) {
        inTail = true;
        collectHeader();
      } else {
        continue;
      }
    }
    if (item.kind === "rubric") {
      if (menu === "thanksgiving") firstKept = false;
      const text = item.text;
      if (
        /The Officiant then says one or more of the following Collects/i.test(
          text,
        )
      ) {
        collectHeader();
      }
      // block titles the book prints as rubrics: the collect slot and the
      // closing prayers rank as headings, never hidden as personal-mode rubrics
      if (PRAYER_TITLES.has(text)) {
        flushCollectBuf(nodes, collectBuf, collectTitle);
        collectBuf = [];
        collectTitle = undefined;
        nodes.push({ kind: "heading", text });
        continue;
      }
      if (text === "The Collect of the Day") {
        flushCollectBuf(nodes, collectBuf, collectTitle);
        collectBuf = [];
        collectTitle = undefined;
        if (collect && (fullText || chosenCollect === "suggested")) {
          nodes.push({ kind: "heading", text: item.text });
          nodes.push(collect);
        }
        const isDailyOffice =
          ctx.officeId === "morning-rite-one" ||
          ctx.officeId === "morning-rite-two" ||
          ctx.officeId === "evening-rite-one" ||
          ctx.officeId === "evening-rite-two";
        const holyDayCollect = isDailyOffice
          ? holyDayCollectNode(ctx)
          : undefined;
        if (holyDayCollect?.kind === "collect") {
          const name =
            holyDayCollect.appointment ?? holyDayCollect.passage.title;
          nodes.push({
            kind: "heading",
            text: `The Collect for ${name}`,
          });
          nodes.push(holyDayCollect);
        }
        continue;
      }
      if (text.startsWith("Then, unless the Eucharist")) {
        flushCollectBuf(nodes, collectBuf, collectTitle);
        collectBuf = [];
        collectTitle = undefined;
        nodes.push({
          kind: "section-heading",
          text: "Prayers for Mission",
          menu: missionBlocks.length > 1 && !fullText ? "mission" : undefined,
        });
        menu = "mission";
        firstKept = false;
        const node = convert(item, ctx.prefs);
        if (node) nodes.push(node);
        continue;
      }
      if (text.startsWith("Before the close of the Office")) {
        flushCollectBuf(nodes, collectBuf, collectTitle);
        collectBuf = [];
        collectTitle = undefined;
        menu = "thanksgiving";
        firstKept = false;
        const node = convert(item, ctx.prefs);
        if (node) nodes.push(node);
        continue;
      }
      if (text.startsWith("The Officiant may then conclude")) {
        flushCollectBuf(nodes, collectBuf, collectTitle);
        collectBuf = [];
        collectTitle = undefined;
        menu = "closing";
        firstKept = false;
        const node = convert(item, ctx.prefs);
        if (node) nodes.push(node);
        if (blessingBlockList.length > 1 && !fullText) {
          nodes.push({ kind: "menu", menu: "blessing" });
        }
        continue;
      }
      if (menu === "thanksgiving") {
        if (text.startsWith("Then may be said")) {
          menu = "prayers"; // dismissal: end of the thanksgiving menu
          firstKept = false;
        }
        // else: the group's own heading falls through
      }
      if (text.startsWith("A Collect for ")) {
        flushCollectBuf(nodes, collectBuf, collectTitle);
        collectBuf = [];
        collectTitle = undefined;
        keepGroup =
          fullText || (collectBlocks.length > 0 && chosenCollect === text);
        if (keepGroup) {
          collectTitle = text;
        }
        continue;
      }
      if (text === "Concerning the Service") {
        flushCollectBuf(nodes, collectBuf, collectTitle);
        collectBuf = [];
        collectTitle = undefined;
        break; // reference notes, not liturgy
      }
      flushCollectBuf(nodes, collectBuf, collectTitle);
      collectBuf = [];
      collectTitle = undefined;
      if (menu !== "thanksgiving") {
        menu = "prayers";
        keepGroup = true;
      }
      const node = convert(item, ctx.prefs);
      if (node) nodes.push(node);
      continue;
    }
    if (item.kind === "option") {
      firstKept = false;
      continue;
    }
    if (menu === "mission" || menu === "thanksgiving") {
      if (menu === "mission" && missionBlocks.length > 1 && !fullText) {
        const block = missionBlocks.find((b) => idx >= b.from && idx <= b.to);
        if (!block || block.id !== chosenMission) continue;
      } else if (firstKept) {
        continue;
      }
      const node = convert(item, ctx.prefs);
      if (node) nodes.push(node);
      if (item.kind === "text" && item.speaker === "people") firstKept = true;
      continue;
    }
    if (menu === "closing") {
      if (blessingBlockList.length > 1 && !fullText) {
        const block = blessingBlockList.find(
          (b) => idx >= b.from && idx <= b.to,
        );
        if (!block || block.id !== chosenBlessing) continue;
      }
      const node = convert(item, ctx.prefs);
      if (node) nodes.push(node);
      continue;
    }
    if (collectTitle) {
      const node = convert(item, ctx.prefs);
      if (node && node.kind === "text") collectBuf.push(node.text);
      continue;
    }
    if (keepGroup) {
      const node = convert(item, ctx.prefs);
      if (node) nodes.push(node);
    }
  }
  flushCollectBuf(nodes, collectBuf, collectTitle);
  return nodes;
}
