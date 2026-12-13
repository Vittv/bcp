/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import type { ReactNode } from "react";
import { View } from "react-native";
import type { OfficeDocumentNode } from "../../lib/content/officeDocument";
import type { OfficeId, OfficeSpeaker } from "../../lib/content/types";
import type {
  ComposedNode,
  ComposedSection,
  OfficeChoices,
} from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { NodeView } from "./Office1979Nodes";
import { MenuAnchor } from "./OfficeControls";
import { officeSectionId } from "./OfficeToc";
import {
  type ScriptureConfig,
  SPEAKER_LABEL,
  sectionKeys,
} from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { SectionHeadingRule } from "./SectionHeadingRule";
import { computeSpeakerColWidths } from "./SpeakerLayout";
export function SectionView({
  section,
  showRubrics,
  showSpeakers,
  todaySlug,
  officeId,
  rite,
  choices,
  fullText,
  scripture,
  control,
  bottomControl,
  fullWidthControl = false,
  psalmChoice,
  speakerLabelWidths,
  lastHeaderKey,
}: {
  section: ComposedSection;
  showRubrics: boolean;
  showSpeakers: boolean;
  todaySlug?: string;
  officeId: OfficeId;
  rite: "One" | "Two" | null;
  choices: OfficeChoices;
  fullText: boolean;
  scripture: ScriptureConfig;
  control?: ReactNode;
  bottomControl?: ReactNode;
  /** a heading-less control that should span the reading column */
  fullWidthControl?: boolean;
  psalmChoice?: string;
  speakerLabelWidths?: Partial<Record<OfficeSpeaker, number>>;
  lastHeaderKey?: string;
}) {
  const styles = useThemedStyles(officeViewStyles);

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
  if (nodes.length === 0) return null;
  const keys = sectionKeys(nodes);
  const dropCapKeys = new Set<string>();
  const isDropCapText = (node: OfficeDocumentNode) =>
    node.kind === "text" &&
    !node.speaker &&
    !node.text.includes(" * ") &&
    node.text.length >= 60;
  if (section.key === "confession") {
    let firstTextSeen = false;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (isDropCapText(node) && node.kind === "text") {
        if (!firstTextSeen || node.text.startsWith("Almighty God")) {
          dropCapKeys.add(keys[i]);
        }
        firstTextSeen = true;
      }
    }
  }

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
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
    for (let j = 0; j < nodes.length; j++) {
      const next = nodes[j];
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
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (
      node.kind === "section-heading" &&
      node.text.toLowerCase().includes("mission")
    ) {
      for (let j = i + 1; j < nodes.length; j++) {
        const next = nodes[j];
        if (next.kind === "section-heading" || next.kind === "heading") break;
        if (next.kind === "rubric" || next.kind === "menu") continue;
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
      }
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.kind === "menu" && node.menu === "added-prayer") {
      for (let j = i + 1; j < nodes.length; j++) {
        const next = nodes[j];
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
        if (next.kind === "heading" || next.kind === "section-heading") break;
      }
    }
  }
  if (section.key === "creed") {
    for (let i = 0; i < nodes.length; i++) {
      if (isDropCapText(nodes[i])) {
        dropCapKeys.add(keys[i]);
        break;
      }
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (
      (node.kind === "rubric" || node.kind === "heading") &&
      (node.text === "The General Thanksgiving" ||
        node.text === "A Prayer of St. Chrysostom")
    ) {
      for (let j = i + 1; j < nodes.length; j++) {
        const next = nodes[j];
        if (next.kind !== "text") break;
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
      }
    }
  }
  // group nodes under each header, including the section heading in the first
  // group, so a sticky rule unsticks when its own content leaves and the next
  // header takes its place without stacking against it
  const groups: { key: string; nodes: ComposedNode[]; keys: string[] }[] = [];
  let group: (typeof groups)[number] | undefined;
  for (const [i, node] of nodes.entries()) {
    const key = keys[i] ?? `node-${i}`;
    if (node.kind === "section-heading" || !group) {
      group = { key, nodes: [], keys: [] };
      groups.push(group);
    }
    group.nodes.push(node);
    group.keys.push(key);
  }
  const nextStartsWithHeading = (gi: number) =>
    groups[gi + 1]?.nodes[0]?.kind === "section-heading";
  // only align when there are subsequent speaker labels back-to-back; a lone
  // speaker keeps its natural width. continuations of a speaker turn align with
  // that turn's group.
  const speakerColWidths = new Map<string, number>();
  const continuationSpeakers = new Map<string, OfficeSpeaker>();
  if (showSpeakers) {
    for (const group of groups) {
      let activeSpeaker: OfficeSpeaker | undefined;
      const items = group.nodes.map((node, ni) => {
        const key = group.keys[ni];
        if (node.kind === "text" && node.speaker) {
          activeSpeaker = node.speaker;
          return { key, speaker: node.speaker };
        }
        if (
          node.kind === "text" &&
          !node.speaker &&
          activeSpeaker &&
          !dropCapKeys.has(key)
        ) {
          continuationSpeakers.set(key, activeSpeaker);
          return { key, continuationOf: activeSpeaker };
        }
        activeSpeaker = undefined;
        return { key };
      });
      const widths = computeSpeakerColWidths(
        items,
        // SAFETY: SpeakerItem speakers are OfficeSpeaker keys from the document.
        (s) => SPEAKER_LABEL[s as OfficeSpeaker] ?? s,
        // SAFETY: speakerLabelWidths is a partial map of speaker id to measured width.
        (speakerLabelWidths ?? {}) as Record<string, number>,
      );
      for (const [k, w] of widths) speakerColWidths.set(k, w);
      for (const { key } of items) {
        if (continuationSpeakers.has(key) && !widths.has(key)) {
          continuationSpeakers.delete(key);
        }
      }
    }
  }
  return (
    <MenuAnchor nativeID={officeSectionId(section.key)} style={styles.section}>
      {groups.map((group, gi) => (
        <MenuAnchor
          key={group.key}
          style={
            nextStartsWithHeading(gi) ? styles.beforeSectionHeading : undefined
          }
        >
          {gi === 0 && section.heading ? (
            <SectionHeadingRule
              text={section.heading}
              sticky={`section:${section.key}` !== lastHeaderKey}
              control={control}
            />
          ) : gi === 0 && control ? (
            <MenuAnchor
              style={
                fullWidthControl
                  ? styles.controlOnlyRowFull
                  : styles.controlOnlyRow
              }
            >
              {control}
            </MenuAnchor>
          ) : null}
          {gi === 0 && bottomControl ? (
            <View style={styles.psalmCycleRow}>{bottomControl}</View>
          ) : null}
          {group.nodes.map((node, ni) => (
            <NodeView
              key={group.keys[ni]}
              node={node}
              showRubrics={showRubrics}
              showSpeakers={showSpeakers}
              todaySlug={todaySlug}
              officeId={officeId}
              rite={rite}
              choices={choices}
              fullText={fullText}
              scripture={scripture}
              sectionKey={section.key}
              dropCap={dropCapKeys.has(group.keys[ni])}
              speakerColWidth={speakerColWidths.get(group.keys[ni])}
              continuationSpeaker={continuationSpeakers.get(group.keys[ni])}
              sticky={
                node.kind === "section-heading" &&
                `node:${section.key}:${group.keys[ni]}` !== lastHeaderKey
              }
            />
          ))}
        </MenuAnchor>
      ))}
    </MenuAnchor>
  );
}
