/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import type { ReactNode } from "react";
import { View } from "react-native";
import type {
  OfficeControls,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import type { OfficeId, OfficeSpeaker } from "../../lib/content/types";
import type {
  ComposedNode,
  ComposedSection,
  OfficeChoices,
} from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { NodeView } from "./Office1979Nodes";
import { MenuAnchor } from "./OfficeControls";
import { OfficeSectionList } from "./OfficeSectionList";
import { officeSectionId } from "./OfficeToc";
import {
  type ScriptureConfig,
  SPEAKER_LABEL,
  sectionKeys,
} from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { SectionHeadingRule } from "./SectionHeadingRule";

export function SectionView({
  section,
  showRubrics,
  showSpeakers,
  todaySlug,
  officeId,
  rite,
  choices,
  controls,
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
  controls: OfficeControls;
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
  const entries = nodes.map((node, index) => ({
    node,
    index,
    key: keys[index],
  }));

  return (
    <OfficeSectionList
      sections={[section]}
      visibleNodes={() => entries}
      isRule={(node) => node.kind === "section-heading"}
      lastHeaderKey={lastHeaderKey}
      styles={{
        section: styles.section,
        beforeSectionHeading: styles.beforeSectionHeading,
      }}
      sectionId={(s) => officeSectionId(s.key)}
      wrapNode={({ content }) => content}
      showSpeakers={showSpeakers}
      speakerLabels={SPEAKER_LABEL}
      speakerLabelWidths={speakerLabelWidths ?? {}}
      canContinue={(_node, entry, flags) => !flags.get(entry.index)?.dropCap}
      sectionFlagsFor={() => {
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
              if (next.kind === "section-heading" || next.kind === "heading")
                break;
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
              if (next.kind === "heading" || next.kind === "section-heading")
                break;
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
        return new Map(
          nodes.map((_, index) => [
            index,
            { dropCap: dropCapKeys.has(keys[index]) },
          ]),
        );
      }}
      renderSectionHeading={(s, { sticky }) => (
        <>
          {s.heading ? (
            <SectionHeadingRule
              text={s.heading}
              sticky={sticky}
              control={control}
            />
          ) : control ? (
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
          {bottomControl ? (
            <View style={styles.psalmCycleRow}>{bottomControl}</View>
          ) : null}
        </>
      )}
      renderNode={({
        entry,
        sticky,
        flags,
        speakerColWidth,
        continuationSpeaker,
      }) => (
        <NodeView
          node={entry.node}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          todaySlug={todaySlug}
          officeId={officeId}
          rite={rite}
          choices={choices}
          controls={controls}
          fullText={fullText}
          scripture={scripture}
          sectionKey={section.key}
          dropCap={flags.dropCap}
          speakerColWidth={speakerColWidth}
          continuationSpeaker={continuationSpeaker}
          sticky={entry.node.kind === "section-heading" && sticky}
        />
      )}
    />
  );
}
