import { Fragment, type ReactNode, useMemo } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import type {
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import {
  groupOfficeEntries,
  nodeIsSticky,
  type OfficeSectionEntry,
  officeHighlightRange,
  officeNodeKey,
} from "../../lib/office/officeSections";
import { officeTokenId } from "../../lib/office/tokens";
import { MenuAnchor } from "./OfficeControls";
import { useOfficeSectionHighlight } from "./OfficeSectionHighlight";
import { OfficeStickyLabel } from "./OfficeStickyLabel";
import { speakerColumnsForEntries } from "./officeSpeakerColumns";

// the section tint the rail points at: a slow fade so the eye can follow it
const SECTION_TRANSITION: ViewStyle = {
  transitionProperty: "background-color, border-radius, box-shadow",
  transitionDuration: "180ms",
  transitionTimingFunction: "ease-out",
};
// the halo pushes the tint past the text on every side without moving layout.
// the page is the brightest surface, so its hover stays at the chrome step
const SECTION_HIGHLIGHT: ViewStyle = {
  backgroundColor: "var(--chrome)",
  borderRadius: 6,
  boxShadow: "0 0 0 8px var(--chrome)",
};

export type OfficeNodeFlags = {
  dropCap?: boolean;
  flushTop?: boolean;
  canticleStyle?: boolean;
  wrapperStyle?: StyleProp<ViewStyle>;
};

/**
 * The shared section list: one section wrapper, one group per printed rule,
 * sticky keys, and speaker columns. Each edition supplies only its heading row
 * and its node content through the render props.
 */
export function OfficeSectionList<T extends EditionOfficeSection>({
  sections,
  visibleNodes,
  isRule,
  lastHeaderKey,
  styles,
  sectionId,
  wrapNode,
  showSpeakers,
  skipEmptySections,
  speakerLabels,
  normalizeSpeaker,
  canContinue,
  speakerLabelWidths,
  sectionFlagsFor,
  renderSectionHeading,
  renderNode,
}: {
  sections: T[];
  visibleNodes: (section: T) => OfficeSectionEntry[];
  isRule: (node: OfficeDocumentNode) => boolean;
  lastHeaderKey: string | undefined;
  styles: {
    section: StyleProp<ViewStyle>;
    beforeSectionHeading: StyleProp<ViewStyle>;
  };
  showSpeakers: boolean;
  skipEmptySections?: boolean;
  speakerLabels: Record<string, string>;
  normalizeSpeaker?: (speaker: string) => string;
  canContinue?: (
    node: Extract<OfficeDocumentNode, { kind: "text" }>,
    entry: OfficeSectionEntry,
    sectionFlags: Map<number, OfficeNodeFlags>,
  ) => boolean;
  speakerLabelWidths: Record<string, number>;
  /** per-node presentation flags, keyed by entry index, computed once. */
  sectionFlagsFor?: (
    section: T,
    entries: OfficeSectionEntry[],
  ) => Map<number, OfficeNodeFlags>;
  /** the section's DOM id, for editions that anchor to sections */
  sectionId?: (section: EditionOfficeSection) => string | undefined;
  /** wrap one rendered node; defaults to the sticky fragment or menu anchor */
  wrapNode?: (args: {
    content: ReactNode;
    entry: OfficeSectionEntry;
    sticky: boolean;
    flags: OfficeNodeFlags;
  }) => ReactNode;
  renderSectionHeading?: (
    section: T,
    context: { sticky: boolean },
  ) => ReactNode;
  renderNode: (args: {
    section: T;
    entry: OfficeSectionEntry;
    sticky: boolean;
    speakerColWidth?: number;
    continuationSpeaker?: string;
    flags: OfficeNodeFlags;
  }) => ReactNode;
}) {
  const { highlighted } = useOfficeSectionHighlight();
  // the entries the views actually print, computed once so the highlight
  // range and the section map agree on every index
  const entriesBySection = useMemo(
    () => sections.map((section) => visibleNodes(section)),
    [sections, visibleNodes],
  );
  // the span a TOC row owns: its anchor to the next titled movement
  const highlightRange = useMemo(
    () =>
      highlighted
        ? officeHighlightRange(sections, entriesBySection, highlighted.id)
        : null,
    [sections, entriesBySection, highlighted],
  );
  // a row with no anchor of its own falls back to tinting its whole section
  const entryInRange = (sectionIndex: number, index: number): boolean => {
    if (!highlightRange) return false;
    const afterStart =
      sectionIndex > highlightRange.startSection ||
      (sectionIndex === highlightRange.startSection &&
        (highlightRange.startIndex === -1 ||
          index >= highlightRange.startIndex));
    const beforeEnd =
      sectionIndex < highlightRange.endSection ||
      (sectionIndex === highlightRange.endSection &&
        highlightRange.endIndex !== -1 &&
        index < highlightRange.endIndex);
    return afterStart && beforeEnd;
  };
  // whole groups tint as one block; a group the range only partly covers
  // tints its own entries so the next block stays untouched
  const groupRange = (
    sectionIndex: number,
    entries: OfficeSectionEntry[],
  ): "full" | "partial" | "none" => {
    const inside = entries.filter((entry) =>
      entryInRange(sectionIndex, entry.index),
    );
    if (inside.length === 0) return "none";
    return inside.length === entries.length ? "full" : "partial";
  };
  return (
    <OfficeStickyLabel>
      {sections.map((section, sectionIndex) => {
        const entries = entriesBySection[sectionIndex] ?? [];
        if (skipEmptySections && entries.length === 0) return null;
        const groups = groupOfficeEntries(section.key, entries, isRule);
        // a row with no anchor of its own tints its whole section
        const sectionFallback =
          !highlightRange &&
          highlighted !== null &&
          highlighted.sectionKey === section.key;
        const sectionFlags =
          sectionFlagsFor?.(section, entries) ??
          new Map<number, OfficeNodeFlags>();
        return (
          <MenuAnchor
            key={section.key}
            nativeID={sectionId?.(section)}
            style={[
              styles.section,
              SECTION_TRANSITION,
              sectionFallback && SECTION_HIGHLIGHT,
            ]}
          >
            {groups.map((group, gi) => {
              const entryByIndex = new Map(
                group.entries.map((entry) => [entry.index, entry]),
              );
              const { speakerColWidths, continuationSpeakers } = showSpeakers
                ? speakerColumnsForEntries({
                    entries: group.entries,
                    keyFor: (entry) =>
                      entry.key ?? officeNodeKey(section.key, entry.index),
                    labelFor: (speaker) => speakerLabels[speaker],
                    normalizeSpeaker,
                    canContinue: (node, index) =>
                      canContinue
                        ? canContinue(
                            node,
                            entryByIndex.get(index) ?? { node, index },
                            sectionFlags,
                          )
                        : true,
                    speakerLabelWidths,
                  })
                : {
                    speakerColWidths: new Map<string, number>(),
                    continuationSpeakers: new Map<string, string>(),
                  };
              const tint = sectionFallback
                ? "none"
                : groupRange(sectionIndex, group.entries);
              return (
                <MenuAnchor
                  key={group.key}
                  style={[
                    groups[gi + 1]?.entries[0]?.node &&
                    isRule(groups[gi + 1].entries[0].node)
                      ? styles.beforeSectionHeading
                      : undefined,
                    tint === "full" && SECTION_TRANSITION,
                    tint === "full" && SECTION_HIGHLIGHT,
                  ]}
                >
                  {gi === 0
                    ? renderSectionHeading?.(section, {
                        sticky: `section:${section.key}` !== lastHeaderKey,
                      })
                    : null}
                  {group.entries.map((entry) => {
                    const sticky = nodeIsSticky(
                      section.key,
                      entry.index,
                      lastHeaderKey,
                    );
                    const key =
                      entry.key ?? officeNodeKey(section.key, entry.index);
                    const flags = sectionFlags.get(entry.index) ?? {};
                    const content = renderNode({
                      section,
                      entry,
                      sticky,
                      speakerColWidth: speakerColWidths.get(key),
                      continuationSpeaker: continuationSpeakers.get(key),
                      flags,
                    });
                    const wrapped = wrapNode ? (
                      wrapNode({ content, entry, sticky, flags })
                    ) : entry.node.token ? (
                      // the row's anchor, so the rail can track and jump here
                      <MenuAnchor nativeID={officeTokenId(entry.node.token)}>
                        {content}
                      </MenuAnchor>
                    ) : sticky ? (
                      content
                    ) : (
                      <MenuAnchor style={flags.wrapperStyle}>
                        {content}
                      </MenuAnchor>
                    );
                    const entryTint =
                      tint === "partial" &&
                      entryInRange(sectionIndex, entry.index);
                    return (
                      <Fragment key={key}>
                        {entryTint ? (
                          <View style={[SECTION_TRANSITION, SECTION_HIGHLIGHT]}>
                            {wrapped}
                          </View>
                        ) : (
                          wrapped
                        )}
                      </Fragment>
                    );
                  })}
                </MenuAnchor>
              );
            })}
          </MenuAnchor>
        );
      })}
    </OfficeStickyLabel>
  );
}
