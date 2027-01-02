import { Text, View } from "react-native";

import type { BcpEdition } from "../../context/EditionContext";
import { useEdition } from "../../context/EditionContext";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { CHROME_FONT } from "../../lib/fonts";
import type { OfficeRite } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { OptionChips } from "./SettingsUi";
import { settingsStyles } from "./settingsStyles";
import { InlineToggleRow, SelectRow } from "./ui/SelectRow";

type OfficeSettingsProps = {
  showRubrics: boolean;
  setShowRubrics: (update: boolean | ((prev: boolean) => boolean)) => void;
  showSpeakers: boolean;
  setShowSpeakers: (update: boolean | ((prev: boolean) => boolean)) => void;
  showSections: boolean;
  setShowSections: (update: boolean | ((prev: boolean) => boolean)) => void;
  devotions: boolean;
  setDevotions: (v: boolean) => void;
  rite: OfficeRite;
  setRite: (r: OfficeRite) => void;
};

const EDITIONS: BcpEdition[] = ["1979", "1928", "1662", "1962", "1662ie"];

const SHORT_EDITION_LABELS: Record<BcpEdition, string> = {
  "1979": "1979 TEC BCP",
  "1928": "1928 PEC BCP",
  "1662": "1662 CoE BCP",
  "1962": "1962 ACC BCP",
  "1662ie": "1662 IE BCP",
};

const RITE_OPTIONS = [
  { id: "One" as const, label: "Rite I" },
  { id: "Two" as const, label: "Rite II" },
];

const LORDS_PRAYER_OPTIONS = [
  { id: "default" as const, label: "Book default" },
  { id: "traditional" as const, label: "Traditional" },
  { id: "contemporary" as const, label: "Contemporary" },
];

export function OfficeSettingsPanel({
  showRubrics,
  setShowRubrics,
  showSpeakers,
  setShowSpeakers,
  showSections,
  setShowSections,
  devotions,
  setDevotions,
  rite,
  setRite,
}: OfficeSettingsProps) {
  const styles = useThemedStyles(settingsStyles);
  const { edition, setEdition } = useEdition();
  const {
    lectionaryForEdition,
    setLectionaryForEdition,
    resetChoicesDaily,
    setResetChoicesDaily,
    lordsPrayerStyle,
    setLordsPrayerStyle,
  } = useOfficeSettings();

  const editionOptions = EDITIONS.map((id) => ({
    id,
    label: SHORT_EDITION_LABELS[id],
  }));
  const lectionaryOptions = editionOptions;
  const lectionaryValue = lectionaryForEdition(edition);

  return (
    <>
      <View style={[styles.section, styles.sectionRaised, styles.sectionFlush]}>
        <View style={styles.groupRow}>
          <Text style={styles.groupLabel}>Book</Text>
        </View>
        <View style={styles.fontGroup}>
          <SelectRow
            label="Edition"
            description="Prayer book used by the whole app"
            value={edition}
            options={editionOptions}
            onChange={setEdition}
          />
          <View style={styles.fontGroupDivider} />
          <SelectRow
            label="Lectionary"
            description="Readings used by office pages"
            value={lectionaryValue}
            options={lectionaryOptions}
            onChange={(id) => setLectionaryForEdition(edition, id)}
          />
          {edition === "1928" ? (
            <>
              <View style={styles.fontGroupDivider} />
              <SelectRow
                label="1928 lectionary"
                description="1945 is wired. The original 1928 table is vendored but still provisional (source gaps/rubric cases)."
                value={"1945"}
                options={[
                  { id: "1945", label: "1945 (revised)" },
                  { id: "1928", label: "1928 (original, WIP)" },
                ]}
                onChange={() => {
                  // 1928 original is not wired yet; keep 1945
                }}
              />
            </>
          ) : null}

          {edition === "1979" ? (
            <>
              <View style={styles.fontGroupDivider} />
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                }}
              >
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text
                    style={{
                      fontFamily: CHROME_FONT,
                      fontSize: 14,
                      fontWeight: "500",
                      color: "var(--text)",
                    }}
                  >
                    Default Rite
                  </Text>
                  <Text
                    style={{
                      fontFamily: CHROME_FONT,
                      fontSize: 12,
                      lineHeight: 16,
                      color: "var(--text-secondary)",
                      marginTop: 2,
                    }}
                  >
                    The default rite for Morning and Evening Prayer.
                  </Text>
                </View>
                <OptionChips
                  options={RITE_OPTIONS}
                  value={rite}
                  onSelect={setRite}
                />
              </View>
            </>
          ) : null}

          {edition === "1979" || edition === "1962" ? (
            <>
              <View style={styles.fontGroupDivider} />
              <InlineToggleRow
                label={edition === "1962" ? "Family Prayer" : "Daily Devotions"}
                value={devotions}
                onChange={setDevotions}
                description={
                  edition === "1962"
                    ? "Replace Morning and Evening Prayer with Family Prayer."
                    : "Replace each office with the shorter Daily Devotions prayers."
                }
              />
            </>
          ) : null}
        </View>
      </View>

      <View style={[styles.section, styles.sectionFlush]}>
        <View style={styles.groupRow}>
          <Text style={styles.groupLabel}>Global</Text>
        </View>
        <View style={styles.fontGroup}>
          <SelectRow
            label="The Lord's Prayer"
            description="Language used for the Lord's Prayer across offices. Book default follows each office."
            value={lordsPrayerStyle}
            options={LORDS_PRAYER_OPTIONS}
            onChange={setLordsPrayerStyle}
          />
          <View style={styles.fontGroupDivider} />
          <InlineToggleRow
            label="Reset choices daily"
            value={resetChoicesDaily}
            onChange={setResetChoicesDaily}
            description="Reset office choices on a new day so a one-off pick does not carry over."
          />
          <View style={styles.fontGroupDivider} />
          <InlineToggleRow
            label="Rubrics"
            value={showRubrics}
            onChange={setShowRubrics}
            description="The service's instructions, shown in italics as the prayer book prints them."
          />
          <View style={styles.fontGroupDivider} />
          <InlineToggleRow
            label="Speakers"
            value={showSpeakers}
            onChange={setShowSpeakers}
            description="Who speaks each part: Officiant, People, or All."
          />
          <View style={styles.fontGroupDivider} />
          <InlineToggleRow
            label="Sections"
            value={showSections}
            onChange={setShowSections}
            description="Show a table of contents for Morning and Evening Prayer on wider screens."
          />
        </View>
      </View>
    </>
  );
}
