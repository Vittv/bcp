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

// the lectionary source by edition, spelled out in full for the menu
const LECTIONARY_SOURCE: Record<BcpEdition, string> = {
  "1979": "The Episcopal Church",
  "1662": "Church of England",
  "1962": "Anglican Church of Canada",
  "1662ie": "International Edition (IVP)",
};

// the chip leads with what it controls, then the edition's short source
const LECTIONARY_ACRONYM: Record<BcpEdition, string> = {
  "1979": "TEC",
  "1662": "CoE",
  "1962": "ACC",
  "1662ie": "IVP",
};

export function OfficeHeader({
  officeName,
  date,
  title,
  editionLabel,
  onLongPress,
}: {
  officeName: string;
  date: Parameters<typeof dayLabel>[0];
  title?: string | null;
  editionLabel: string;
  // native has no z key: a long press on the masthead toggles zen mode
  onLongPress?: () => void;
}) {
  const styles = useThemedStyles(officeHeaderStyles);
  return (
    <Pressable
      style={styles.header}
      nativeID="office-header"
      onLongPress={onLongPress}
      delayLongPress={500}
      accessibilityHint={onLongPress ? "Long press for zen mode" : undefined}
    >
      <Text style={styles.officeName}>{officeName}</Text>
      <Text style={styles.dateLabel}>{dayLabel(date)}</Text>
      <Text style={styles.editionLabel}>{editionLabel}</Text>
      {title ? <Text style={styles.subheadingTitle}>{title}</Text> : null}
      {/* the actions live in the TOC; the tail keeps the rule's distance */}
      <View style={styles.headerTail} />
    </Pressable>
  );
}

/**
 * The masthead's trailing controls: lectionary source, print and office
 * settings. Shared with the reading rail, which owns them on desktop.
 */
export function OfficeHeaderActions({
  showLectionaryChip = false,
  verbose = false,
  compact = false,
}: {
  showLectionaryChip?: boolean;
  // spell the lectionary out; the rail has the width, the masthead does not
  verbose?: boolean;
  // match a 24px sidebar toolbar row
  compact?: boolean;
}) {
  const styles = useThemedStyles(officeHeaderStyles);
  const v = useThemeVar();
  const { edition } = useEdition();
  const { lectionaryForEdition, setLectionaryForEdition } = useOfficeSettings();
  const lectionary = lectionaryForEdition(edition);
  return (
    <View
      style={[
        styles.editionActions,
        verbose && styles.editionActionsRail,
        compact && styles.editionActionsCompact,
      ]}
    >
      {showLectionaryChip ? (
        <View style={styles.lectSlot}>
          <Dropdown
            triggerLabel={
              <Text style={styles.lectTriggerText} numberOfLines={1}>
                {verbose ? "Lectionary · " : null}
                <Text style={styles.lectYear}>{lectionary}</Text>
                {verbose ? ` ${LECTIONARY_ACRONYM[lectionary]}` : " Lc"}
              </Text>
            }
            triggerStyle={
              verbose
                ? styles.lectTriggerWide
                : compact
                  ? styles.lectTriggerCompact
                  : undefined
            }
            accessibilityLabel="Lectionary"
            width={
              verbose || compact ? "full" : lectionary === "1662ie" ? 92 : 76
            }
            align="end"
          >
            {LECT_OPTIONS.map((id) => (
              <DropdownItem
                key={id}
                label={verbose ? `${id} ${LECTIONARY_SOURCE[id]} Lc` : id}
                selected={id === lectionary}
                centered={!verbose}
                onPress={() => setLectionaryForEdition(edition, id)}
              />
            ))}
          </Dropdown>
        </View>
      ) : null}
      <Pressable
        style={({ hovered, pressed }) => [
          styles.settingsBtn,
          verbose && styles.settingsBtnRail,
          compact && styles.settingsBtnCompact,
          hovered && styles.settingsBtnHover,
          pressed && styles.settingsBtnPressed,
        ]}
        onPress={requestOpenPrintView}
        accessibilityRole="button"
        accessibilityLabel="Print office"
      >
        {({ hovered }) => (
          <PrinterIcon
            size={verbose ? 16 : 14}
            color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
          />
        )}
      </Pressable>
      <Pressable
        style={({ hovered, pressed }) => [
          styles.settingsBtn,
          verbose && styles.settingsBtnRail,
          compact && styles.settingsBtnCompact,
          hovered && styles.settingsBtnHover,
          pressed && styles.settingsBtnPressed,
        ]}
        onPress={() => requestOpenSettingsSection("office")}
        accessibilityRole="button"
        accessibilityLabel="Office settings"
      >
        {({ hovered }) => (
          <SettingsIcon
            size={verbose ? 16 : 14}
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
    // the masthead only long-presses (zen on native); a click does nothing,
    // so don't advertise one over its text rows
    cursor: "auto",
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
  // the rail's row spans its column, so the lectionary chip can reach the
  // full width of the rule under it
  editionActionsRail: {
    flexGrow: 1,
  },
  // the dropdown's own wrapper sizes to its content inside a row, so the
  // rail gives it a growing slot to resolve its 100% against
  lectSlot: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  lectTriggerWide: {
    maxWidth: "100%",
    // the rail's header chip runs the width of the rule under it and stands
    // a touch taller than a bar chip, matching the TOC rows below
    height: 28,
    justifyContent: "flex-start",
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
  // the compact row owns all the width left of the toggle
  editionActionsCompact: {
    flex: 1,
  },
  // a 24px row, matching the sidebar toolbar above it
  settingsBtnCompact: {
    height: 24,
  },
  // fills the slot's width beside the icon buttons, never its height
  lectTriggerCompact: {
    height: 24,
    alignSelf: "stretch",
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
  // in the rail the chip beside these buttons stands 28px tall, so the
  // buttons grow into matching squares instead of short rectangles
  settingsBtnRail: {
    width: 28,
    height: 28,
  },
  settingsBtnPressed: {
    opacity: 0.7,
  },
  subheadingTitle: {
    fontFamily: SUBHEADING_FONT,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600",
    color: "var(--accent)",
    marginTop: 8,
  },
});
