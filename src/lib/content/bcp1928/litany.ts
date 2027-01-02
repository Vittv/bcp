import type { CalendarDate } from "../../calendar/types";
import type { LitanyDoc, LitanyNode } from "../bcp1979/litany";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerTextForForm,
} from "../lordPrayer";
import litanyData from "../vendor/bcp1928/office-text/litany.min.json";

const RESPONSES = new Set([
  "have mercy upon us.",
  "spare us, good lord.",
  "good lord, deliver us.",
  "we beseech thee to hear us, good lord.",
  "son of god, we beseech thee to hear us.",
  "grant us thy peace.",
  "o christ, hear us.",
  "lord, have mercy upon us.",
  "christ, have mercy upon us.",
  "o lord, arise, help us, and deliver us for thy name's sake.",
  "o lord, arise, help us, and deliver us for thine honour.",
  "as it was in the beginning, is now, and ever shall be, world without end. amen.",
  "graciously look upon our afflictions.",
  "mercifully forgive the sins of thy people.",
  "o son of david, have mercy upon us.",
  "graciously hear us, o christ; graciously hear us, o lord christ.",
  "as we do put our trust in thee.",
  "neither reward us according to our iniquities.",
]);

function isResponse(text: string): boolean {
  return RESPONSES.has(text.trim().toLowerCase());
}

function lordsPrayerNodes(text: string): LitanyNode[] {
  const lines = text
    .split(
      /(?<=\.)\s+(?=Give us (?:this day|today))|(?<=[.;])\s+(?=(?:And lead us not|Save us from the time of trial))|(?<=[.;])\s+(?=For (?:thine is the kingdom|the kingdom, the power))/,
    )
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.map((line, i) => ({
    kind: "text",
    text: line,
    dropCap: i === 0,
    lordsPrayer: true,
    lordsPrayerFirst: i === 0,
    lordsPrayerLast: i === lines.length - 1,
  }));
}

function isCollectStart(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.startsWith("o god, merciful father") ||
    lower.startsWith("we humbly beseech thee") ||
    lower.startsWith("almighty god, who hast given us grace")
  );
}

/** structure the vendored 1928 litany lines for the shared litany renderer. */
export function composeBcp1928Litany(
  date: CalendarDate,
  opts?: { lordsPrayerStyle?: LordsPrayerStyle },
): LitanyDoc {
  // SAFETY: litany.min.json is vendored static data with the expected line shape.
  const lines = litanyData.lines as LitanyNode[];

  const nodes: LitanyNode[] = [];
  let sawDeprecation = false;
  let sawSupplication = false;
  let sawCollectsVersicles = false;
  let sawLordsPrayer = false;
  nodes.push({ kind: "heading", text: "The Invocations" });

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const text = line.text.trim();
    if (!text) continue;

    if (!sawDeprecation) {
      const nextText = (lines[i + 1]?.text ?? "").trim().toLowerCase();
      if (
        text.toLowerCase().startsWith("from all evil and mischief") ||
        (text === "FROM" && nextText.startsWith("all evil and mischief"))
      ) {
        nodes.push({ kind: "heading", text: "The Deprecation" });
        sawDeprecation = true;
      }
    }
    if (
      !sawSupplication &&
      (text === "WE" ||
        text.toLowerCase().startsWith("we sinners do beseech thee"))
    ) {
      nodes.push({ kind: "heading", text: "The Supplication" });
      sawSupplication = true;
    }
    if (
      !sawCollectsVersicles &&
      text.toLowerCase() === "let us pray." &&
      sawLordsPrayer
    ) {
      nodes.push({ kind: "heading", text: "The Collects and Versicles" });
      sawCollectsVersicles = true;
    }

    // merge split rubric: "Then shall the Minister, and" + "the People with him, say the Lord's Prayer."
    if (
      line.kind === "rubric" &&
      text.toLowerCase().startsWith("then shall the minister, and")
    ) {
      const next = lines[i + 1]?.text?.trim() ?? "";
      if (next.toLowerCase().includes("lord's prayer")) {
        nodes.push({ kind: "rubric", text: `${text} ${next}` });
        i++;
        continue;
      }
    }

    // lord's prayer block
    if (!sawLordsPrayer && text.toLowerCase().startsWith("our father")) {
      sawLordsPrayer = true;
      nodes.push({ kind: "heading", text: "The Lord's Prayer" });
      let lp = text.replace(/^OUR\s+Father/i, "Our Father");
      while (i + 1 < lines.length) {
        const peek = (lines[i + 1]?.text ?? "").trim();
        if (!peek) {
          i++;
          continue;
        }
        const lower = peek.toLowerCase();
        if (
          lines[i + 1]?.kind === "rubric" ||
          lower.startsWith("let us pray") ||
          lower.startsWith("o lord, deal") ||
          lower.startsWith("o god, merciful father")
        ) {
          break;
        }
        if (lp.toLowerCase().includes("amen.")) break;
        lp = `${lp} ${peek}`;
        i++;
        if (lower.includes("amen.")) break;
      }
      const style = opts?.lordsPrayerStyle ?? "default";
      const form = lordsPrayerForm(style, "traditional");
      const prayerText =
        form === "traditional"
          ? lp
          : lordsPrayerTextForForm("contemporary", {
              doxology:
                /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                  lp,
                ),
            });
      nodes.push(...lordsPrayerNodes(prayerText));
      continue;
    }

    if (
      line.kind === "rubric" ||
      text === "Minister and People." ||
      text === "Minister." ||
      text === "The Minister"
    ) {
      // skip "The Minister" if it's followed by "may ... omit" rubric text; handle below
      if (text === "The Minister") {
        const next = lines[i + 1]?.text?.trim() ?? "";
        const next2 = lines[i + 2]?.text?.trim() ?? "";
        const combined = `${next} ${next2}`.toLowerCase();
        if (
          combined.includes("omit all that followeth") ||
          combined.includes("may end the litany here")
        ) {
          nodes.push({
            kind: "rubric",
            text: `The Minister ${next} ${next2}`.trim(),
          });
          i += 2;
          continue;
        }
      }
      nodes.push({ kind: "rubric", text });
      continue;
    }

    if (text.toLowerCase().startsWith("may end the litany here")) {
      nodes.push({ kind: "rubric", text });
      continue;
    }

    // merge drop-cap fragments from rough vendored text
    if (text === "REMEMBER" || text === "FROM" || text === "WE") {
      const next = lines[i + 1]?.text?.trim() ?? "";
      if (next) {
        const merged = `${text.charAt(0)}${text.slice(1).toLowerCase()} ${next}`;
        nodes.push({
          kind: "text",
          text: merged,
          dropCap: true,
          speaker: "minister",
        });
        i++;
        continue;
      }
    }
    if (
      /^remember not, lord, our offences/i.test(text) ||
      /^from all evil and mischief/i.test(text) ||
      /^we sinners do beseech thee/i.test(text)
    ) {
      nodes.push({ kind: "text", text, dropCap: true, speaker: "minister" });
      continue;
    }

    // collects/prayers: drop cap, no minister speaker
    if (isCollectStart(text)) {
      let prayer = text.startsWith("WE ") ? `We ${text.slice(3)}` : text;
      while (i + 1 < lines.length) {
        const peek = (lines[i + 1]?.text ?? "").trim();
        if (!peek) {
          i++;
          continue;
        }
        const lower = peek.toLowerCase();
        if (
          lines[i + 1]?.kind === "rubric" ||
          lower === "let us pray." ||
          lower.startsWith("o lord, arise") ||
          lower.startsWith("minister and people") ||
          lower.startsWith("may end the litany here")
        ) {
          break;
        }
        prayer = `${prayer} ${peek}`;
        i++;
        if (lower.includes("amen.")) break;
      }
      nodes.push({ kind: "text", text: prayer, dropCap: true });
      continue;
    }

    if (line.kind === "text" && isResponse(text)) {
      nodes.push({ kind: "text", text, speaker: "people" });
      continue;
    }

    if (text.toLowerCase() === "let us pray.") {
      nodes.push({ kind: "text", text, speaker: "minister" });
      continue;
    }

    const prev = nodes[nodes.length - 1];
    const startsLower = /^[a-z]/.test(text);
    if (
      startsLower &&
      prev &&
      prev.kind === "text" &&
      prev.speaker === "minister" &&
      !isResponse(prev.text)
    ) {
      prev.text = `${prev.text} ${text}`;
      continue;
    }

    nodes.push({
      kind: "text",
      text,
      speaker: line.kind === "text" ? "minister" : undefined,
      dropCap:
        text.toLowerCase().startsWith("o god the father") ||
        text.toLowerCase().startsWith("o god, merciful father") ||
        text.toLowerCase().startsWith("we humbly beseech thee"),
    });
  }

  // identical call/response pairs in the vendored 1928 text: first is minister, second people
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const cur = nodes[i];
    if (
      cur.kind === "text" &&
      prev.kind === "text" &&
      cur.speaker === "people" &&
      prev.speaker === "people" &&
      cur.text.trim().toLowerCase() === prev.text.trim().toLowerCase()
    ) {
      nodes[i - 1] = { ...prev, speaker: "minister" };
    }
  }

  // avoid repeated speaker labels for consecutive same-speaker lines
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const cur = nodes[i];
    if (
      cur.kind === "text" &&
      prev.kind === "text" &&
      cur.speaker &&
      cur.speaker === prev.speaker
    ) {
      nodes[i] = { ...cur, speaker: undefined };
    }
  }

  return {
    officeName: "The Litany",
    date,
    nodes,
  };
}
