import { CHROME_FONT } from "../../../lib/fonts";
import { CONTROL_TRANSITION } from "../../../lib/theme/motion";
import { defineThemedStyles } from "../../../lib/theme/themedStyles";

// the TOC toggle's square size, shared with its placement math
const TOC_CHIP_SIZE = 26;

export const railStyles = defineThemedStyles({
  rail: {
    position: "relative",
    width: 300,
    height: "100%",
    flexDirection: "column",
    paddingLeft: 8,
    paddingRight: 12,
    paddingTop: 8,
  },
  // the mobile settings bar spans the page
  railFull: {
    width: "100%",
    paddingHorizontal: 16,
  },
  scroll: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    paddingRight: 4,
  },
  railActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    paddingBottom: 8,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-faint)",
    maxWidth: "100%",
  },
  // the guide line lives on the wrapper so it runs unbroken through an
  // expanded picker, and the active segment colors the same line
  rowWrap: {
    borderLeftWidth: 2,
    borderLeftColor: "var(--border-faint)",
    ...CONTROL_TRANSITION,
  },
  row: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingRight: 6,
  },
  rowHover: {
    backgroundColor: "var(--control-hover)",
  },
  rowActive: {
    borderLeftColor: "var(--accent)",
  },
  rowText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    color: "var(--text-secondary)",
    flexShrink: 1,
    minWidth: 0,
  },
  rowTextActive: {
    color: "var(--accent)",
    fontWeight: "600",
  },
  twisty: {
    width: 10,
    marginRight: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  // the options panel slides open to its measured height
  panel: {
    overflow: "hidden",
    transitionProperty: "max-height",
    transitionDuration: "160ms",
    transitionTimingFunction: "ease-out",
  },
  panelInner: {
    gap: 8,
    alignItems: "flex-start",
    maxWidth: "100%",
    paddingRight: 8,
    paddingBottom: 8,
  },
  // the TOC switch: a square chip in the same language as the offline
  // indicator, seated beside the reading column by the shell
  tocChip: {
    alignItems: "center",
    justifyContent: "center",
    width: TOC_CHIP_SIZE,
    height: TOC_CHIP_SIZE,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--bg-raised)",
    boxShadow: "var(--panel-shadow)",
    cursor: "pointer",
    ...CONTROL_TRANSITION,
  },
  tocChipHover: {
    backgroundColor: "var(--control-hover)",
  },
  // extends left of the chip, away from the screen edge; sized to keep
  // "Toggle TOC" on one line without stretching past it
  tocTooltip: {
    position: "absolute",
    right: "100%",
    top: "50%",
    marginRight: 8,
    width: 76,
    transform: [{ translateY: "-50%" }],
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface)",
    pointerEvents: "none",
  },
  tocTooltipText: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    color: "var(--text)",
  },
});
