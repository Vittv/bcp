import { resolveBcp1662Observance } from "../../calendar/bcp1662";
import type { CalendarDate } from "../../calendar/types";
import type { Bcp1662ComposedOffice, Bcp1662OfficeNode } from "../bcp1662";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerTextForForm,
} from "../lordPrayer";
import { getBcp1662Litany } from "../vendor/bcp1662";

export function composeBcp1662Litany(
  date: CalendarDate,
  opts?: { lordsPrayerStyle?: LordsPrayerStyle },
): Bcp1662ComposedOffice {
  const litany = getBcp1662Litany();
  const nodes: Bcp1662OfficeNode[] = [];
  let invocations = false;
  for (const line of litany.lines) {
    if (line.kind === "heading") {
      // the Grace is a prayer, not a title
      if (line.text === "The Grace") continue;
      nodes.push({ kind: "section-heading", text: line.text });
      continue;
    }
    if (line.kind === "rubric") {
      // the citation rides the grace line
      if (line.text === "2 Corinthians 13") continue;
      nodes.push({ kind: "rubric", text: line.text });
      continue;
    }
    if (!invocations) {
      invocations = true;
      nodes.push({ kind: "section-heading", text: "The Invocations" });
    }
    if (line.text.startsWith("The grace of our Lord Jesus Christ")) {
      nodes.push({
        kind: "text",
        text: line.text,
        citation: "2 Corinthians 13. 14.",
      });
    } else if (line.text.startsWith("Our Father which art in heaven")) {
      const style = opts?.lordsPrayerStyle ?? "default";
      const form = lordsPrayerForm(style, "traditional");
      const text =
        form === "traditional"
          ? line.text
          : lordsPrayerTextForForm("contemporary", {
              doxology:
                /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                  line.text,
                ),
            });
      nodes.push({ kind: "text", text, dropCap: true });
    } else if (
      line.text.startsWith("We humbly beseech thee, O Father, mercifully")
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (
      line.text.startsWith(
        "O God, merciful Father, that despisest not the sighing",
      )
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (
      line.text.startsWith(
        "Almighty God, who hast given us grace at this time with one accord",
      )
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (line.speaker) {
      nodes.push({ kind: "text", text: line.text, speaker: line.speaker });
    } else {
      nodes.push({ kind: "text", text: line.text });
    }
  }
  const observance = resolveBcp1662Observance(date);
  return {
    edition: "1662",
    office: "morning",
    officeName: "The Litany",
    date,
    title: observance.holyDay ?? observance.properSundayName,
    observance,
    sections: [{ key: "litany", nodes }],
    notes: [],
  };
}
