import { useRef } from "react";
import { Pressable, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";
import type { BcpEdition } from "../../context/EditionContext";
import { useEdition } from "../../context/EditionContext";
import { useTheme } from "../../context/ThemeContext";
import { colorFor, seasonFor } from "../../lib/calendar";
import { seasonLabel } from "../../lib/calendar/observances";
import { HEADING_FONT, SUBHEADING_FONT } from "../../lib/fonts";
import { requestOpenPrintView } from "../../lib/modalBridge";
import { dayLabel } from "../../lib/office";
import { CONTROL_TRANSITION } from "../../lib/theme/motion";
import {
  bareHoverFill,
  chipFill,
  chipHover,
  controlFill,
  controlHoverFill,
  useSurfaceTone,
} from "../../lib/theme/surfaceTone";
import {
  defineThemedStyles,
  useThemedStyles,
  useThemeVar,
} from "../../lib/theme/themedStyles";
import { PrinterIcon } from "../shell/Icon";
import { useSeasonColorMap } from "../shell/SeasonDot";
import { Tooltip } from "../shell/Tooltip";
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
  const { allCaps } = useTheme();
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
      <Text
        style={[
          styles.officeName,
          allCaps && { textTransform: "uppercase" as const },
        ]}
      >
        {officeName}
      </Text>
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
 * The TOC's print control. The lectionary source lives in office settings and
 * the cog in the sidebar, so the bar keeps only the toggle, print and the
 * office reset.
 */
export function OfficePrintButton({ bare = false }: { bare?: boolean }) {
  const styles = useThemedStyles(officeHeaderStyles);
  const ref = useRef<View>(null);
  const v = useThemeVar();
  const tone = useSurfaceTone();
  const fill = chipFill(tone);
  const hover = chipHover(tone);
  // a bare glyph has no resting plate, so hover lifts one tone from the base
  const bareHover = bareHoverFill(tone);
  return (
    <Pressable
      ref={ref}
      style={({ hovered, pressed }) => [
        styles.printBtn,
        bare && styles.printBtnBare,
        !bare && fill ? { backgroundColor: fill } : null,
        hovered &&
          (bare
            ? bareHover
              ? { backgroundColor: bareHover }
              : styles.printBtnBareHover
            : hover
              ? { backgroundColor: hover }
              : styles.printBtnHover),
        pressed && styles.printBtnPressed,
      ]}
      onPress={requestOpenPrintView}
      accessibilityRole="button"
      accessibilityLabel="Print office"
    >
      {({ hovered }) => (
        <>
          <PrinterIcon
            size={14}
            color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
          />
          <Tooltip
            label="Print office"
            placement="above"
            visible={hovered}
            anchorRef={ref}
          />
        </>
      )}
    </Pressable>
  );
}

const PAGE_REST = controlFill("page");
const PAGE_HOVER = controlHoverFill("page");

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
    fontWeight: "600",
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
  // matches the TOC toggle: a 24px chip, no border
  printBtn: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    backgroundColor: PAGE_REST,
    flexShrink: 0,
    ...CONTROL_TRANSITION,
  },
  printBtnHover: {
    backgroundColor: PAGE_HOVER,
  },
  // in a shared bar the glyph carries itself; hover is the only plate
  printBtnBare: {
    backgroundColor: "transparent",
  },
  printBtnBareHover: {
    backgroundColor: PAGE_REST,
  },
  printBtnPressed: {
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
