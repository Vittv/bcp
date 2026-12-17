import { resolveBcp1962Observance } from "../../calendar/bcp1962";
import type { CalendarEdition } from "../../calendar/types";
import { assignEditionTokens } from "../../office/editionTokens";
import type {
  EditionOfficeDocument,
  OfficeControl,
  OfficeControls,
  OfficeDocumentNode,
} from "../officeDocument";
import type { Bcp1962ComposedOffice, Bcp1962OfficeNode } from "./types";

type ComposedLike = Omit<Bcp1962ComposedOffice, "edition"> & {
  edition: CalendarEdition;
};

type TextNode = Extract<OfficeDocumentNode, { kind: "text" }>;
type CanticleNode = Extract<Bcp1962OfficeNode, { kind: "canticle" }>;
type OccasionalNode = Extract<OfficeDocumentNode, { kind: "occasional" }>;

function textNodesWithGroup(doc: ComposedLike, group: string): TextNode[] {
  return doc.sections
    .flatMap((section) => section.nodes)
    .filter(
      (node): node is TextNode =>
        node.kind === "text" && node.choiceGroup === group,
    );
}

function optionSet(
  nodes: Array<{ id?: string; label?: string }>,
  suggestedId: string,
  anchor: string,
): OfficeControl {
  return {
    anchor,
    options: nodes.map((node) => ({
      id: node.id ?? "",
      label: node.label ?? node.id ?? "",
      group: node.id === suggestedId ? "Suggested" : "Appointed",
    })),
  };
}

// the closing prayers the rubrics allow one of
export const OPTIONAL_PRAYERS = new Set([
  "all-conditions",
  "general-thanksgiving",
]);

// the pickers the printed 1962 office offers, read off its own nodes
function controlsFor(doc: ComposedLike): OfficeControls {
  const controls: OfficeControls = {};

  const sentenceNodes = (
    doc.sections.find((section) => section.key === "opening")?.nodes ?? []
  ).filter(
    (node): node is TextNode =>
      node.kind === "text" && node.group !== undefined,
  );
  const suggestedSentence = sentenceNodes.find((node) => node.suggested);
  const sentenceLabel = (node: TextNode) =>
    [node.seasonLabel, node.text, node.citation].filter(Boolean).join(" ");
  controls.opening = {
    anchor: "opening",
    options: [
      {
        id: "suggested",
        label: suggestedSentence
          ? sentenceLabel(suggestedSentence)
          : "Suggested",
        group: "Suggested",
      },
      ...sentenceNodes.map((node) => ({
        id: node.text,
        label: sentenceLabel(node),
        group: node.group,
      })),
      { id: "all", label: "All sentences", group: "Other" },
    ],
  };

  const reading = textNodesWithGroup(doc, "compline-reading");
  if (reading.length > 0) {
    controls.reading = {
      anchor: "reading",
      options: reading.map((node) => ({
        id: node.choiceId ?? "",
        label: node.choiceLabel ?? "",
        group: node.choiceId === "jeremiah" ? "Suggested" : "Appointed",
      })),
    };
  }

  const optionalPrayers = (
    doc.sections.find((section) => section.key === "closing")?.nodes ?? []
  ).filter(
    (node): node is OccasionalNode =>
      node.kind === "occasional" && OPTIONAL_PRAYERS.has(node.id),
  );
  if (optionalPrayers.length > 0) {
    controls.prayer = {
      anchor: "prayer",
      options: [
        { id: "none", label: "None", group: "Other" },
        ...optionalPrayers.map((node) => ({
          id: node.id,
          label: node.title,
          group:
            node.id === "general-thanksgiving" ? "Thanksgivings" : "Prayers",
        })),
      ],
    };
  }

  const familyCollect = textNodesWithGroup(doc, "family-collect");
  if (familyCollect.length > 0) {
    controls["family-collect"] = {
      anchor: "family-collect",
      options: [
        { id: "none", label: "None", group: "Other" },
        ...familyCollect.map((node) => ({
          id: node.choiceId ?? "",
          label: node.choiceLabel ?? "",
          group: "Collects",
        })),
      ],
    };
  }

  const midday = textNodesWithGroup(doc, "midday-prayer");
  if (midday.length > 0) {
    controls["midday-prayer"] = {
      anchor: "midday-prayer",
      options: [
        { id: "none", label: "None", group: "Other" },
        ...midday.map((node) => ({
          id: node.choiceId ?? "",
          label: node.choiceLabel ?? "",
          group: (node.choiceId ?? "").startsWith("morning")
            ? "Collects"
            : "Prayers",
        })),
      ],
    };
  }

  const collect = textNodesWithGroup(doc, "collect");
  if (collect.length > 0) {
    controls.collect = {
      anchor: "collect",
      options: collect.map((node) => ({
        id: node.choiceId ?? "",
        label: node.choiceLabel ?? node.choiceId ?? "",
        group: node.choiceId === "suggested" ? "Suggested" : "Appointed",
      })),
    };
  }

  const mission = doc.sections
    .flatMap((section) => section.nodes)
    .filter(
      (node): node is OccasionalNode =>
        node.kind === "occasional" && node.choiceGroup === "mission",
    );
  if (mission.length > 0) {
    controls.mission = optionSet(
      mission.map((node) => ({
        id: node.choiceId,
        label: node.choiceLabel ?? node.title,
      })),
      "queen",
      "mission",
    );
  }

  const psalmNode =
    doc.office === "compline"
      ? doc.sections
          .flatMap((section) => section.nodes)
          .find((node) => node.kind === "psalm")
      : doc.sections
          .find((section) => section.key === "psalms")
          ?.nodes.find((node) => node.kind === "psalm");
  const psalmRefs = psalmNode?.kind === "psalm" ? (psalmNode.refs ?? []) : [];
  if (psalmRefs.length > 0) {
    controls.psalm = {
      anchor: "psalm",
      options: psalmRefs.map((ref) => ({
        id: ref,
        label: `Psalm ${ref}`,
        group: "Psalms",
      })),
    };
  }

  const canticles =
    doc.sections
      .find((section) => section.key === "lessons")
      ?.nodes.filter(
        (node): node is CanticleNode => node.kind === "canticle",
      ) ?? [];
  for (const slot of ["first", "second"] as const) {
    const inSlot = canticles.filter(
      (node) =>
        node.slot === slot && node.id !== undefined && node.title !== undefined,
    );
    if (inSlot.length === 0) continue;
    const suggested = inSlot.find((node) => node.suggested);
    controls[slot === "first" ? "canticleFirst" : "canticleSecond"] = {
      anchor: "canticle",
      options: [
        ...(suggested
          ? [
              {
                id: "suggested",
                label: suggested.title ?? "",
                group: "Suggested",
              },
            ]
          : []),
        ...inSlot.map((node) => ({
          id: node.id ?? "",
          label: node.title ?? "",
          group: "Canticles",
        })),
      ],
    };
  }

  return controls;
}

const WEEKDAY_KEYS = new Set([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
]);

// ordinary weekdays carry the week's Sunday name; the header prints a title
// only for the day's own proper (Sunday or named feast)
function properTitle(doc: ComposedLike): string | undefined {
  if (!doc.title) return undefined;
  const { dayKey } = resolveBcp1962Observance(doc.date);
  return WEEKDAY_KEYS.has(dayKey) ? undefined : doc.title;
}

/** the composed 1962 office as a shared edition document. */
export function officeDocument(doc: ComposedLike): EditionOfficeDocument {
  return assignEditionTokens({
    edition: doc.edition,
    office: doc.office,
    officeName: doc.officeName,
    date: doc.date,
    title: properTitle(doc),
    sections: doc.sections,
    controls: controlsFor(doc),
    notes: doc.notes,
  });
}
