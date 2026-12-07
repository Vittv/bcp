import { Pressable, Text, View } from "react-native";
import type { BcpEdition } from "../../context/EditionContext";
import { CHROME_FONT, HEADING_FONT, SUBHEADING_FONT } from "../../lib/fonts";
import { requestOpenSettingsSection } from "../../lib/modalBridge";
import { dayLabel } from "../../lib/office";
import {
  defineThemedStyles,
  useThemedStyles,
  useThemeVar,
} from "../../lib/theme/themedStyles";
import { SettingsIcon } from "../shell/Icon";

// the masthead above every composed office; Today and the reference offices
// page share it verbatim, and each edition supplies only its own label
export const OFFICE_EDITION_LABELS: Record<BcpEdition, string> = {
  "1979": "1979 - The Episcopal Church BCP",
  "1662": "1662 - Church of England BCP",
  "1962": "1962 - Anglican Church of Canada BCP",
  "1662ie": "1662 - International Edition (IVP)",
};

export function OfficeHeader({
  officeName,
  date,
  title,
  editionLabel,
  titleBelowEdition = false,
}: {
  officeName: string;
  date: Parameters<typeof dayLabel>[0];
  title?: string | null;
  editionLabel: string;
  titleBelowEdition?: boolean;
}) {
  const styles = useThemedStyles(officeHeaderStyles);
  const v = useThemeVar();
  const titleNode = title ? (
    <Text
      style={titleBelowEdition ? styles.subheadingTitle : styles.entryTitle}
    >
      {title}
    </Text>
  ) : null;
  return (
    <View style={styles.header}>
      <Text style={styles.officeName}>{officeName}</Text>
      <Text style={styles.dateLabel}>{dayLabel(date)}</Text>
      {titleBelowEdition ? null : titleNode}
      <View style={styles.editionRow}>
        <Text style={styles.editionLabel}>{editionLabel}</Text>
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
      {titleBelowEdition ? titleNode : null}
    </View>
  );
}

const officeHeaderStyles = defineThemedStyles({
  header: {
    marginBottom: 28,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-content)",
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
    marginTop: 4,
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
  editionRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  editionLabel: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    fontWeight: "500",
    color: "var(--text-secondary)",
    flexShrink: 1,
  },
  settingsBtn: {
    width: 24,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    flexShrink: 0,
    marginVertical: -1,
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
