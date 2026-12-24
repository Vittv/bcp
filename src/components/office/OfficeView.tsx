import { useMemo, useState } from "react";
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
}: {
  document: OfficeDocument;
  showRubrics: boolean;
  showSpeakers: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const { customizationFor, resetOffice } = useOfficeSettings();
  const customization = customizationFor(document.office);
  const page = officeDocument(document);
  const scripture = useMemo(
    () => ({
      ...scriptureForRite(document.rite),
      accentJesus: true,
    }),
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
      renderSectionHeading: (section) =>
        section.heading ? <SectionHeadingRule text={section.heading} /> : null,
      renderNode: ({ entry, speakerColWidth, continuationSpeaker, flags }) => (
        <NodeView
          node={entry.node}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          todaySlug={document.slot.holyDay}
          officeId={document.office}
          scripture={scripture}
          dropCap={flags.dropCap}
          flushTop={flags.flushTop}
          speakerColWidth={speakerColWidth}
          continuationSpeaker={continuationSpeaker}
        />
      ),
    },
    reset: () => resetOffice(document.office),
    resetRowStyle: styles.resetRow,
  };

  return <EditionOfficeView doc={page} adapter={adapter} />;
}
