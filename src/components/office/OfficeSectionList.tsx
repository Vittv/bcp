import { Fragment, type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import type {
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import {
  groupOfficeEntries,
  nodeIsSticky,
  type OfficeSectionEntry,
  officeNodeKey,
} from "../../lib/office/officeSections";
import { officeTokenId } from "../../lib/office/tokens";
import { MenuAnchor } from "./OfficeControls";
import { speakerColumnsForEntries } from "./officeSpeakerColumns";

export type OfficeNodeFlags = {
  dropCap?: boolean;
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
  return (
    <>
      {sections.map((section) => {
        const entries = visibleNodes(section);
        if (skipEmptySections && entries.length === 0) return null;
        const groups = groupOfficeEntries(section.key, entries, isRule);
        const sectionFlags =
          sectionFlagsFor?.(section, entries) ??
          new Map<number, OfficeNodeFlags>();
        return (
          <MenuAnchor
            key={section.key}
            nativeID={sectionId?.(section)}
            style={styles.section}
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
              return (
                <MenuAnchor
                  key={group.key}
                  style={
                    groups[gi + 1]?.entries[0]?.node &&
                    isRule(groups[gi + 1].entries[0].node)
                      ? styles.beforeSectionHeading
                      : undefined
                  }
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
                    return <Fragment key={key}>{wrapped}</Fragment>;
                  })}
                </MenuAnchor>
              );
            })}
          </MenuAnchor>
        );
      })}
    </>
  );
}
