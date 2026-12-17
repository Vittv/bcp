import type { CalendarEdition } from "../../calendar/types";
import { assignEditionTokens } from "../../office/editionTokens";
import type {
  EditionOfficeDocument,
  OfficeControl,
  OfficeControls,
  OfficeDocumentNode,
} from "../officeDocument";
import type { Bcp1662ComposedOffice, Bcp1662OfficeNode } from "./types";

type ComposedLike = Omit<Bcp1662ComposedOffice, "edition"> & {
  edition: CalendarEdition;
};

type TextNode = Extract<OfficeDocumentNode, { kind: "text" }>;

function textNodesWithGroup(doc: ComposedLike, group: string): TextNode[] {
  return doc.sections
    .flatMap((section) => section.nodes)
    .filter(
      (node): node is TextNode =>
        node.kind === "text" && node.choiceGroup === group,
    );
}

function optionSet(nodes: TextNode[], suggestedId: string): OfficeControl {
  return {
    anchor: nodes[0]?.choiceGroup ?? "control",
    options: nodes.map((node) => ({
      id: node.choiceId ?? "",
      label: node.choiceLabel ?? node.choiceId ?? "",
      group: node.choiceId === suggestedId ? "Suggested" : "Appointed",
    })),
  };
}

type CanticleNode = Extract<Bcp1662OfficeNode, { kind: "canticle" }>;

// the pickers the printed 1662 office offers, read off its own nodes
function controlsFor(doc: ComposedLike): OfficeControls {
  const controls: OfficeControls = {};
  const collect = textNodesWithGroup(doc, "collect");
  if (collect.length > 0) controls.collect = optionSet(collect, "suggested");
  const absolution = textNodesWithGroup(doc, "absolution");
  if (absolution.length > 0) {
    controls.absolution = optionSet(absolution, "no-priest");
  }

  const canticles =
    doc.sections
      .find((s) => s.key === "lessons")
      ?.nodes.filter((n): n is CanticleNode => n.kind === "canticle") ?? [];
  const canticleOptions = (slot: "first" | "second") => {
    const inSlot = canticles.filter(
      (n): n is CanticleNode & { id: string; title: string } =>
        n.slot === slot && n.id !== undefined && n.title !== undefined,
    );
    const suggested = inSlot.find((n) => n.suggested);
    return [
      ...(suggested
        ? [{ id: "suggested", label: suggested.title, group: "Suggested" }]
        : []),
      ...inSlot.map((n) => ({ id: n.id, label: n.title, group: "Canticles" })),
    ];
  };
  const firstCanticles = canticleOptions("first");
  if (firstCanticles.length > 0) {
    controls.canticleFirst = { anchor: "canticle", options: firstCanticles };
  }
  const secondCanticles = canticleOptions("second");
  if (secondCanticles.length > 0) {
    controls.canticleSecond = { anchor: "canticle", options: secondCanticles };
  }

  const psalmNode = doc.sections
    .find((s) => s.key === "psalms")
    ?.nodes.find((n) => n.kind === "psalm");
  const psalmRefs = psalmNode?.kind === "psalm" ? (psalmNode.refs ?? []) : [];
  if (psalmRefs.length > 0) {
    controls.psalm = {
      anchor: "psalm",
      options: psalmRefs.map((ref) => ({
        id: ref,
        label: ref,
        group: "Psalms",
      })),
    };
  }
  return controls;
}

/**
 * the composed 1662-style office as a shared edition document: the envelope
 * the renderer reads, without the edition's internal observance state.
 */
export function officeDocument(doc: ComposedLike): EditionOfficeDocument {
  return assignEditionTokens({
    edition: doc.edition,
    office: doc.office,
    officeName: doc.officeName,
    date: doc.date,
    title: doc.title,
    sections: doc.sections,
    controls: controlsFor(doc),
    notes: doc.notes,
  });
}
