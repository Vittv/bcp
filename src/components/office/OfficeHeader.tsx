import { Pressable, Text, View } from "react-native";
import type { BcpEdition } from "../../context/EditionContext";
import { useEdition } from "../../context/EditionContext";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { CHROME_FONT, HEADING_FONT, SUBHEADING_FONT } from "../../lib/fonts";
import {
  requestOpenPrintView,
  requestOpenSettingsSection,
} from "../../lib/modalBridge";
import { dayLabel } from "../../lib/office";
import { CONTROL_TRANSITION } from "../../lib/theme/motion";
import {
  defineThemedStyles,
  useThemedStyles,
  useThemeVar,
} from "../../lib/theme/themedStyles";
import { Dropdown, DropdownItem } from "../dropdown";
import { PrinterIcon, SettingsIcon } from "../shell/Icon";

// the masthead above every composed office; Today and the reference offices
// page share it verbatim, and each edition supplies only its own label
export const OFFICE_EDITION_LABELS: Record<BcpEdition, string> = {
  "1979": "1979 - The Episcopal Church BCP",
  "1662": "1662 - Church of England BCP",
  "1962": "1962 - Anglican Church of Canada BCP",
  "1662ie": "1662 - International Edition (IVP)",
};

const LECT_OPTIONS: BcpEdition[] = ["1979", "1662", "1962", "1662ie"];

// the lectionary source spelled out, for the rail where there is room
const LECTIONARY_NAMES: Record<BcpEdition, string> = {
  "1979": "The Episcopal Church Lectionary",
  "1662": "Church of England Lectionary",
  "1962": "Anglican Church of Canada Lectionary",
  "1662ie": "International Edition Lectionary",
};

// the same sources shortened for the rail's trigger, which shares its row
const LECTIONARY_SHORT: Record<BcpEdition, string> = {
  "1979": "TEC Lectionary",
  "1662": "CoE Lectionary",
  "1962": "ACoC Lectionary",
  "1662ie": "IE Lectionary",
};

export function OfficeHeader({
  officeName,
  date,
  title,
  editionLabel,
  titleBelowEdition = false,
  showLectionaryChip = false,
  showActions = true,
}: {
  officeName: string;
  date: Parameters<typeof dayLabel>[0];
  title?: string | null;
  editionLabel: string;
  titleBelowEdition?: boolean;
  showLectionaryChip?: boolean;
  // the rail holds the actions on desktop, so the masthead drops them
  showActions?: boolean;
}) {
  const styles = useThemedStyles(officeHeaderStyles);
  const titleNode = title ? (
    <Text
      style={titleBelowEdition ? styles.subheadingTitle : styles.entryTitle}
    >
      {title}
    </Text>
  ) : null;
  return (
    <View style={styles.header} nativeID="office-header">
      <Text style={styles.officeName}>{officeName}</Text>
      <Text style={styles.dateLabel}>{dayLabel(date)}</Text>
      {titleBelowEdition ? null : titleNode}
      <Text style={styles.editionLabel}>{editionLabel}</Text>
      {titleBelowEdition ? titleNode : null}
      {showActions ? (
        <OfficeHeaderActions showLectionaryChip={showLectionaryChip} />
      ) : (
        // keeps the rule's distance from the edition line when the rail
        // holds the actions
        <View style={styles.headerTail} />
      )}
    </View>
  );
}

/**
 * The masthead's trailing controls: lectionary source, print and office
 * settings. Shared with the reading rail, which owns them on desktop.
 */
export function OfficeHeaderActions({
  showLectionaryChip = false,
  verbose = false,
}: {
  showLectionaryChip?: boolean;
  // spell the lectionary out; the rail has the width, the masthead does not
  verbose?: boolean;
}) {
  const styles = useThemedStyles(officeHeaderStyles);
  const v = useThemeVar();
  const { edition } = useEdition();
  const { lectionaryForEdition, setLectionaryForEdition } = useOfficeSettings();
  const lectionary = lectionaryForEdition(edition);
  return (
    <View style={styles.editionActions}>
      {showLectionaryChip ? (
        <Dropdown
          triggerLabel={
            <Text style={styles.lectTriggerText} numberOfLines={1}>
              <Text style={styles.lectYear}>{lectionary}</Text>
              <Text>
                {verbose ? ` ${LECTIONARY_SHORT[lectionary]}` : " Lc"}
              </Text>
            </Text>
          }
          triggerStyle={verbose ? styles.lectTriggerWide : undefined}
          menuStyle={verbose ? styles.lectMenuWide : undefined}
          accessibilityLabel="Lectionary"
          width={verbose ? 214 : lectionary === "1662ie" ? 92 : 76}
          align="end"
        >
          {LECT_OPTIONS.map((id) => (
            <DropdownItem
              key={id}
              label={verbose ? `${id} - ${LECTIONARY_NAMES[id]}` : id}
              selected={id === lectionary}
              centered={!verbose}
              onPress={() => setLectionaryForEdition(edition, id)}
            />
          ))}
        </Dropdown>
      ) : null}
      <Pressable
        style={({ hovered, pressed }) => [
          styles.settingsBtn,
          hovered && styles.settingsBtnHover,
          pressed && styles.settingsBtnPressed,
        ]}
        onPress={requestOpenPrintView}
        accessibilityRole="button"
        accessibilityLabel="Print office"
      >
        {({ hovered }) => (
          <PrinterIcon
            size={14}
            color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
          />
        )}
      </Pressable>
      <Pressable
        style={({ hovered, pressed }) => [
          styles.settingsBtn,
          hovered && styles.settingsBtnHover,
          pressed && styles.settingsBtnPressed,
        ]}
        onPress={() => requestOpenSettingsSection("office")}
        accessibilityRole="button"
        accessibilityLabel="Office settings"
      >
        {({ hovered }) => (
          <SettingsIcon
            size={14}
            color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
          />
        )}
      </Pressable>
    </View>
  );
}

const officeHeaderStyles = defineThemedStyles({
  header: {
    marginBottom: 28,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-content)",
  },
  // the height the action row used to take, so the header rule stays put
  headerTail: {
    height: 22,
    marginTop: 4,
  },
  officeName: {
    fontFamily: HEADING_FONT,
    fontWeight: "500",
    fontSize: 28,
    lineHeight: 36,
    color: "var(--text)",
    letterSpacing: -0.3,
  },
  dateLabel: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 13,
    color: "var(--text-secondary)",
    marginTop: 6,
  },
  entryTitle: {
    fontFamily: CHROME_FONT,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "var(--accent)",
    marginTop: 8,
  },
  editionLabel: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    fontWeight: "500",
    color: "var(--text-secondary)",
    marginTop: 6,
  },
  editionActions: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
  },
  lectTriggerWide: {
    maxWidth: "100%",
  },
  // the menu keeps the full names even though the trigger is snug
  lectMenuWide: {
    width: 268,
  },
  lectTriggerText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 12,
    color: "var(--text-secondary)",
    flexShrink: 1,
    minWidth: 0,
  },
  lectYear: {
    color: "var(--accent)",
  },
  settingsBtn: {
    width: 24,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface)",
    flexShrink: 0,
    ...CONTROL_TRANSITION,
  },
  settingsBtnHover: {
    backgroundColor: "var(--control-hover)",
  },
  settingsBtnPressed: {
    opacity: 0.7,
  },
  subheadingTitle: {
    fontFamily: SUBHEADING_FONT,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: "600",
    color: "var(--accent)",
    marginTop: 6,
  },
});
