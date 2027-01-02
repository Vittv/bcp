import type { CalendarDate } from "../../calendar/types";
import { assignEditionTokens } from "../../office/editionTokens";
import {
  type LordsPrayerStyle,
  lordsPrayerForm,
  lordsPrayerTextForForm,
} from "../lordPrayer";
import type {
  EditionOfficeDocument,
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../officeDocument";
import familyPrayerData from "../vendor/bcp1928/family-prayer.min.json";
import { bcp1928CollectName, buildBcp1928CollectOfDayNodes } from "./office";

type FamilyItem = { kind: string; text?: string; speaker?: string };
type FamilySection = { key: string; heading: string; items: FamilyItem[] };
type FamilyOffice = {
  id: string;
  name: string;
  rite: null;
  sections: FamilySection[];
};

// SAFETY: vendored 1928 family prayer JSON matches this static shape.
const DATA = familyPrayerData as {
  "family-morning-1928": FamilyOffice;
  "family-evening-1928": FamilyOffice;
};

function itemNodes(
  item: FamilyItem,
  lordsPrayerStyle: LordsPrayerStyle = "default",
): OfficeDocumentNode[] {
  if (item.kind === "rubric" && item.text) {
    return [{ kind: "rubric", text: item.text }];
  }
  if (item.kind === "text" && item.text) {
    const isLordsPrayer = item.text.startsWith("OUR Father, who art in heaven");
    if (isLordsPrayer) {
      const original = item.text.replace(/^OUR\s+Father/i, "Our Father");
      const form = lordsPrayerForm(lordsPrayerStyle, "traditional");
      const text =
        form === "traditional"
          ? original
          : lordsPrayerTextForForm("contemporary", {
              doxology:
                /for th(e|ine) is the kingdom|kingdom, the power, and the glory/i.test(
                  original,
                ),
            });
      return [
        { kind: "heading", text: "The Lord's Prayer" },
        {
          kind: "text",
          text,
          dropCap: true,
          lordsPrayer: true,
          lordsPrayerFirst: true,
          lordsPrayerLast: true,
        },
      ];
    }
    const node: Extract<OfficeDocumentNode, { kind: "text" }> = {
      kind: "text",
      text: item.text,
    };
    if (item.speaker) node.speaker = item.speaker;
    return [node];
  }
  return [];
}

function markForm(
  nodes: OfficeDocumentNode[],
  form: "long" | "short",
): OfficeDocumentNode[] {
  return nodes.map((node) => Object.assign({}, node, { familyForm: form }));
}

function composeFamilyOffice(
  office: "morning" | "evening",
  date: CalendarDate,
  lordsPrayerStyle: LordsPrayerStyle = "default",
): EditionOfficeDocument {
  const key =
    office === "morning" ? "family-morning-1928" : "family-evening-1928";
  const src = DATA[key];
  const sections: EditionOfficeSection[] = [];
  const longNodes: OfficeDocumentNode[] = [];
  const shortNodes: OfficeDocumentNode[] = [];

  for (const sec of src.sections) {
    const isShorter = sec.heading?.toLowerCase() === "a shorter form";
    const target = isShorter ? shortNodes : longNodes;
    const nodes: OfficeDocumentNode[] = [];
    for (const item of sec.items) {
      const built = itemNodes(item, lordsPrayerStyle);
      nodes.push(...built);
      const last = built[built.length - 1];
      if (
        !isShorter &&
        last?.kind === "rubric" &&
        last.text.toLowerCase().includes("collect for the day")
      ) {
        nodes.push(...buildBcp1928CollectOfDayNodes(date));
      }
    }

    if (sec.key === "opening") {
      target.push(...nodes);
      continue;
    }

    if (sec.heading) {
      target.push({ kind: "heading", text: sec.heading, spaced: true });
    }
    target.push(...nodes);
  }

  const prayers: OfficeDocumentNode[] = [
    ...markForm(longNodes, "long"),
    ...markForm(shortNodes, "short"),
  ];

  sections.push({
    key: "prayers",
    heading: "The Prayers",
    nodes: prayers,
  });

  const title = bcp1928CollectName(date);

  return assignEditionTokens({
    edition: "1928",
    office,
    officeName:
      office === "morning"
        ? "Family Prayer, Morning"
        : "Family Prayer, Evening",
    date,
    title,
    sections,
    notes: [],
  });
}

export function composeBcp1928FamilyPrayer(
  office: "morning" | "evening",
  date: CalendarDate,
  lordsPrayerStyle: LordsPrayerStyle = "default",
): EditionOfficeDocument {
  return composeFamilyOffice(office, date, lordsPrayerStyle);
}
