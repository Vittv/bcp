import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import type { ComposedSection, OfficeDocument } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { useSubheading } from "./contentHeadings";
import { ControlChip } from "./OfficeControls";
import {
  MenuView,
  PsalmCycleControl,
  SectionControl,
} from "./OfficeView.controls";
import { SectionView } from "./OfficeView.render";
import { SPEAKER_LABEL, scriptureForRite } from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";

export function OfficeView({
  document,
  showRubrics,
  showSpeakers,
  fullText = false,
}: {
  document: OfficeDocument;
  showRubrics: boolean;
  showSpeakers: boolean;
  fullText?: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const headingStyle = useSubheading();
  const { customizationFor, resetOffice } = useOfficeSettings();
  const customization = customizationFor(document.office);
  const hasSuffragesA = document.sections.some(
    (section) => section.key === "suffrages-a",
  );
  const scripture = useMemo(
    () => scriptureForRite(document.rite),
    [document.rite],
  );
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
    const headingLabel = section.heading ?? undefined;
    const headingTextStyle = headingLabel
      ? [headingStyle, styles.headingText]
      : undefined;
    if (section.menu) {
      const set = document.choices.menus?.[section.menu];
      return set ? (
        <MenuView
          menu={section.menu}
          set={set}
          officeId={document.office}
          heading
          headingLabel={headingLabel}
          headingStyle={headingTextStyle}
        />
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
    if (
      key === "lessons" ||
      key === "opening" ||
      key === "invitatory" ||
      key === "psalms" ||
      key === "confession" ||
      key === "suffrages-a" ||
      key === "suffrages-b"
    ) {
      return (
        <SectionControl
          sectionKey={key}
          officeId={document.office}
          choices={document.choices}
          headingLabel={headingLabel}
          headingStyle={headingTextStyle}
        />
      );
    }
    return null;
  };

  return (
    <View>
      {(Object.keys(SPEAKER_LABEL) as ("officiant" | "people" | "all")[]).map(
        (speaker) => (
          <Text
            key={speaker}
            style={[
              styles.speaker,
              { position: "absolute", opacity: 0, pointerEvents: "none" },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onLayout={(e) => {
              const width = Math.ceil(e.nativeEvent.layout.width) + 6;
              setSpeakerLabelWidths((prev) =>
                prev[speaker] === width ? prev : { ...prev, [speaker]: width },
              );
            }}
          >
            {SPEAKER_LABEL[speaker]}
          </Text>
        ),
      )}
      {document.sections.map((section) => (
        <SectionView
          key={section.key}
          section={section}
          showRubrics={showRubrics}
          showSpeakers={showSpeakers}
          todaySlug={document.slot.holyDay}
          officeId={document.office}
          rite={document.rite}
          choices={document.choices}
          fullText={fullText}
          scripture={scripture}
          speakerLabelWidths={speakerLabelWidths}
          control={controlFor(section)}
          bottomControl={
            section.key === "psalms" &&
            psalmCitations &&
            psalmCitations.length > 0 ? (
              <PsalmCycleControl officeId={document.office} />
            ) : null
          }
          psalmChoice={section.key === "psalms" ? activePsalm : undefined}
          fullWidthControl={section.key === "opening"}
        />
      ))}
      <View style={styles.resetRow}>
        <ControlChip
          label="Reset this office"
          tooltip="Resets all pickers to default"
          accessibilityLabel="Reset this office"
          onPress={() => resetOffice(document.office)}
        />
      </View>
    </View>
  );
}
