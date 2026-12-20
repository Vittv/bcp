import { Pressable, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";
import type { BcpEdition } from "../../context/EditionContext";
import { useEdition } from "../../context/EditionContext";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { colorFor, seasonFor } from "../../lib/calendar";
import { seasonLabel } from "../../lib/calendar/observances";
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
import { useSeasonColorMap } from "../shell/SeasonDot";
import {
  VICTORIAN_CORNER,
  VICTORIAN_CORNER_SIZE,
  VICTORIAN_CORNER_VIEWBOX,
} from "./ornaments/victorianCorner";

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

// one curled-leaf Victorian corner. it reads as engraved ink, not a colored
// mark, so the fill comes from the text token. mirroring happens inside the
// SVG's own coordinates, where the origin is unambiguous; CSS transforms on
// the element painted corners outside their box.
function CornerOrnament({
  mirrorX = false,
  mirrorY = false,
}: {
  mirrorX?: boolean;
  mirrorY?: boolean;
}) {
  const v = useThemeVar();
  const transform =
    mirrorX && mirrorY
      ? `translate(${VICTORIAN_CORNER_SIZE} ${VICTORIAN_CORNER_SIZE}) scale(-1 -1)`
      : mirrorX
        ? `translate(${VICTORIAN_CORNER_SIZE} 0) scale(-1 1)`
        : mirrorY
          ? `translate(0 ${VICTORIAN_CORNER_SIZE}) scale(1 -1)`
          : undefined;
  return (
    <Svg width={34} height={34} viewBox={VICTORIAN_CORNER_VIEWBOX}>
      <Path
        d={VICTORIAN_CORNER}
        transform={transform}
        fill={v("var(--text)")}
        fillOpacity={0.4}
      />
    </Svg>
  );
}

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
  const { edition } = useEdition();
  const seasonColor = useSeasonColorMap()[colorFor(date)];
  return (
    <Pressable
      style={styles.header}
      nativeID="office-header"
      onLongPress={onLongPress}
      delayLongPress={500}
      accessibilityHint={onLongPress ? "Long press for zen mode" : undefined}
    >
      <View style={styles.frame} pointerEvents="none" />
      <Text style={styles.officeName}>{officeName}</Text>
      {/* the day's proper title belongs to the name, not to the metadata row */}
      {title ? <Text style={styles.subheadingTitle}>{title}</Text> : null}
      <View style={styles.rule} />
      <View style={styles.dateRow}>
        <Text style={[styles.seasonLabel, { color: seasonColor }]}>
          {seasonLabel(seasonFor(date), edition)}
        </Text>
        <Text style={styles.dateBullet}>•</Text>
        <Text style={styles.dateLabel}>{dayLabel(date)}</Text>
      </View>
      <Text style={styles.editionLabel}>{editionLabel}</Text>
      {/* the source corner is the bottom left; the others mirror into place */}
      <View style={[styles.corner, styles.cornerTopLeft]}>
        <CornerOrnament mirrorY />
      </View>
      <View style={[styles.corner, styles.cornerTopRight]}>
        <CornerOrnament mirrorX mirrorY />
      </View>
      <View style={[styles.corner, styles.cornerBottomRight]}>
        <CornerOrnament mirrorX />
      </View>
      <View style={[styles.corner, styles.cornerBottomLeft]}>
        <CornerOrnament />
      </View>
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
  // the masthead as a quiet title page: centered type inside a dim hairline
  // frame. the masthead only long-presses (zen on native); a click does
  // nothing, so don't advertise one over it
  header: {
    position: "relative",
    marginBottom: 28,
    paddingVertical: 18,
    // clear of the corner flourishes, so a long office name never runs under
    // them on a narrow screen
    paddingHorizontal: 36,
    alignItems: "center",
    cursor: "auto",
  },
  // a dim hairline runs between the corners so the four flourishes read as
  // one rectangle instead of four floating marks. it sits on the arms' line
  frame: {
    position: "absolute",
    top: 6,
    left: 6,
    right: 6,
    bottom: 6,
    borderWidth: 1,
    borderColor: "var(--border-faint)",
    pointerEvents: "none",
  },
  // the four engraved corners. they are seated a few px inside the box, so no
  // arm of the flourish ever meets the header's edge and reads as cut
  corner: {
    position: "absolute",
    width: 34,
    height: 34,
    overflow: "visible",
  },
  cornerTopLeft: { top: 4, left: 4 },
  cornerTopRight: { top: 4, right: 4 },
  cornerBottomRight: { bottom: 4, right: 4 },
  cornerBottomLeft: { bottom: 4, left: 4 },
  officeName: {
    fontFamily: HEADING_FONT,
    fontWeight: "500",
    fontSize: 34,
    lineHeight: 42,
    color: "var(--text)",
    textAlign: "center",
    marginTop: 2,
  },
  // one short hairline where an ornament would be
  rule: {
    width: 40,
    height: 1,
    marginVertical: 10,
    backgroundColor: "var(--border-content)",
    opacity: 0.5,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  // the season keeps its liturgical color, like the calendar's strip
  seasonLabel: {
    fontFamily: SUBHEADING_FONT,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  dateBullet: {
    fontFamily: SUBHEADING_FONT,
    fontSize: 11,
    color: "var(--text-secondary)",
    opacity: 0.8,
  },
  // the date stays in its natural case: caps belong to the labels around it,
  // and a mixed-case serif line is easier to read at this size
  dateLabel: {
    fontFamily: SUBHEADING_FONT,
    fontWeight: "500",
    fontSize: 13,
    letterSpacing: 0.2,
    color: "var(--text-secondary)",
  },
  // the church line: an imprint, but readable rather than a whisper
  editionLabel: {
    fontFamily: SUBHEADING_FONT,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    color: "var(--text-secondary)",
    opacity: 0.85,
    marginTop: 12,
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
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
    fontStyle: "italic",
    color: "var(--accent)",
    textAlign: "center",
    marginTop: 6,
  },
});
