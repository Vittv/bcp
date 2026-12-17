import { useMemo, useState } from "react";
import { View } from "react-native";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { officeDocument } from "../../lib/content/bcp1979/officeDocument";
import { officeTokenId } from "../../lib/office/tokens";
import type { ComposedSection, OfficeDocument } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import {
  EditionOfficeView,
  type EditionViewAdapter,
} from "./EditionOfficeView";
import { NodeView } from "./Office1979Nodes";
import { MenuAnchor } from "./OfficeControls";
import {
  MenuView,
  PsalmCycleControl,
  SectionControl,
} from "./OfficeView.controls";
import {
  dropCapFlags,
  lastHeaderKeyFor,
  sectionEntries,
} from "./OfficeView.sections";
import { SPEAKER_LABEL, scriptureForRite } from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { sectionDomId } from "./rail/railEntries";
import { SectionHeadingRule } from "./SectionHeadingRule";
import { SpeakerMeasure } from "./SpeakerLayout";

export function OfficeView({
  document,
  showRubrics,
  showSpeakers,
  fullText = false,
  controlsInRail = false,
}: {
  document: OfficeDocument;
  showRubrics: boolean;
  showSpeakers: boolean;
  fullText?: boolean;
  // the desktop rail shows the pickers, so the prose drops them
  controlsInRail?: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const { customizationFor, resetOffice } = useOfficeSettings();
  const customization = customizationFor(document.office);
  const page = officeDocument(document);
  const hasSuffragesA = document.sections.some(
    (section) => section.key === "suffrages-a",
  );
  const scripture = useMemo(
    () => scriptureForRite(document.rite),
    [document.rite],
  );
  const lastHeaderKey = lastHeaderKeyFor(document.sections);
  const [speakerLabelWidths, setSpeakerLabelWidths] = useState<
    Partial<Record<"officiant" | "people" | "all", number>>
  >({});

  const psalmCitations = document.choices.psalmCitations;
  const storedPsalm = customization.psalmChoice;
  const activePsalm =
    storedPsalm && psalmCitations?.includes(storedPsalm)
      ? storedPsalm
      : undefined;

  const controlFor = (section: ComposedSection) => {
    if (section.menu) {
      const set = document.choices.menus?.[section.menu];
      return set ? (
        <MenuView menu={section.menu} set={set} officeId={document.office} />
      ) : null;
    }
    const key = section.key;
    // full text prints the book's own menus, so the pickers would have
    // nothing to act on
    if (
      fullText &&
      (key === "opening" || key === "invitatory" || key === "lessons")
    ) {
      return null;
    }
    if (key === "suffrages-b" && hasSuffragesA) return null;
    if (key === "confession" && document.office === "compline") return null;
    if (
      key === "lessons" ||
      key === "opening" ||
      key === "psalms" ||
      key === "confession" ||
      key === "suffrages-a" ||
      key === "suffrages-b"
    ) {
      return <SectionControl sectionKey={key} document={document} />;
    }
    return null;
  };

  const adapter: EditionViewAdapter<ComposedSection> = {
    header: (
      <SpeakerMeasure
        labels={
          // SAFETY: SPEAKER_LABEL is keyed by these exact speaker ids.
          (
            Object.keys(SPEAKER_LABEL) as ("officiant" | "people" | "all")[]
          ).map((speaker) => ({ speaker, label: SPEAKER_LABEL[speaker] }))
        }
        style={styles.speaker}
        onWidth={(speaker, width) =>
          setSpeakerLabelWidths((prev) =>
            // SAFETY: SpeakerMeasure emits only the speaker ids passed in labels.
            prev[speaker as "officiant" | "people" | "all"] === width
              ? prev
              : { ...prev, [speaker]: width },
          )
        }
      />
    ),
    list: {
      visibleNodes: (section) =>
        sectionEntries(
          section,
          section.key === "psalms" ? activePsalm : undefined,
        ),
      isRule: (node) => node.kind === "section-heading",
      lastHeaderKey,
      styles: {
        section: styles.section,
        beforeSectionHeading: styles.beforeSectionHeading,
      },
      sectionId: sectionDomId,
      wrapNode: ({ content, entry }) =>
        entry.node.token ? (
          <MenuAnchor nativeID={officeTokenId(entry.node.token)}>
            {content}
          </MenuAnchor>
        ) : (
          content
        ),
      showSpeakers,
      speakerLabels: SPEAKER_LABEL,
      speakerLabelWidths,
      canContinue: (_node, entry, flags) => !flags.get(entry.index)?.dropCap,
      sectionFlagsFor: (section, entries) => dropCapFlags(section, entries),
      skipEmptySections: true,
      renderSectionHeading: (section, { sticky }) => {
        const control = controlsInRail ? null : controlFor(section);
        const bottomControl =
          section.key === "psalms" &&
          psalmCitations &&
          psalmCitations.length > 0 ? (
            <PsalmCycleControl officeId={document.office} />
          ) : null;
        const fullWidthControl = section.key === "opening";
        return (
          <>
            {section.heading ? (
              <SectionHeadingRule
                text={section.heading}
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
        );
      },
      renderNode: ({
        section,
        entry,
        sticky,
        speakerColWidth,
        continuationSpeaker,
        flags,
      }) => (
        <NodeView
          node={entry.node}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          todaySlug={document.slot.holyDay}
          officeId={document.office}
          rite={document.rite}
          choices={document.choices}
          controls={page.controls ?? {}}
          fullText={fullText}
          scripture={scripture}
          sectionKey={section.key}
          dropCap={flags.dropCap}
          speakerColWidth={speakerColWidth}
          continuationSpeaker={continuationSpeaker}
          sticky={entry.node.kind === "section-heading" && sticky}
        />
      ),
    },
    reset: () => resetOffice(document.office),
    resetRowStyle: styles.resetRow,
  };

  return <EditionOfficeView doc={page} adapter={adapter} />;
}
