import { resolveBcp1662Observance } from "../../calendar/bcp1662";
import type { CalendarDate } from "../../calendar/types";
import type { Bcp1662ComposedOffice, Bcp1662OfficeNode } from "../bcp1662";
import { getBcp1662Litany } from "../vendor/bcp1662";

export function composeBcp1662Litany(
  date: CalendarDate,
): Bcp1662ComposedOffice {
  const litany = getBcp1662Litany();
  const nodes: Bcp1662OfficeNode[] = [];
  for (const line of litany.lines) {
    if (line.kind === "rubric") {
      nodes.push({ kind: "rubric", text: line.text });
    } else if (line.kind === "heading") {
      nodes.push({ kind: "heading", text: line.text });
    } else if (
      line.kind === "text" &&
      line.text.startsWith("Our Father which art in heaven")
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (
      line.kind === "text" &&
      line.text.startsWith("We humbly beseech thee, O Father, mercifully")
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (
      line.kind === "text" &&
      line.text.startsWith(
        "O God, merciful Father, that despisest not the sighing",
      )
    ) {
      nodes.push({ kind: "text", text: line.text, dropCap: true });
    } else if (
      line.kind === "text" &&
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
  return {
    edition: "1662",
    office: "morning",
    officeName: "The Litany",
    date,
    observance: resolveBcp1662Observance(date),
    sections: [{ key: "litany", nodes }],
    notes: [],
  };
}
