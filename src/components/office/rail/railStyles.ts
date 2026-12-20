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
  // the settings sheet spans the page
  railFull: {
    width: "100%",
    paddingHorizontal: 16,
  },
  // the phone drawer trades the sheet's wide gutters for tighter ones
  railDrawer: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  scroll: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    paddingRight: 4,
  },
  // a caller-owned row above the outline
  railHeader: {
    paddingBottom: 8,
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
    position: "relative",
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
    // a breath between the guide line and the rounded hover fill
    marginLeft: 4,
    borderRadius: 6,
    ...CONTROL_TRANSITION,
  },
  // the desktop rail rides on the page, so hover is the chrome step
  rowHover: {
    backgroundColor: "var(--chrome)",
  },
  // the sidebar slot and phone drawer ride on chrome itself
  rowHoverOnChrome: {
    backgroundColor: "var(--surface)",
  },
  rowActive: {
    borderLeftColor: "var(--accent)",
  },
  // the diamond that closes the accent line at its bottom end
  terminal: {
    position: "absolute",
    left: -5,
    bottom: -4,
    width: 8,
    height: 8,
    borderRadius: 1,
    backgroundColor: "var(--accent)",
    transform: [{ rotate: "45deg" }],
    pointerEvents: "none",
  },
  // a plain rule between the office's movements, with the guide continuing
  // through it
  divider: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 7,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: "var(--border-faint)",
  },
  dividerRule: {
    flex: 1,
    height: 1,
    backgroundColor: "var(--border-faint)",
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
  // the mark for a row with nothing to open: a quiet diamond, not a chevron
  neutralMark: {
    width: 5,
    height: 5,
    borderWidth: 1,
    borderColor: "var(--text-secondary)",
    transform: [{ rotate: "45deg" }],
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
  // the office reset rides at the end of the outline
  railReset: {
    paddingTop: 10,
    paddingBottom: 6,
  },
  // titles a picker that would otherwise be anonymous in a stacked panel
  controlCaption: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    fontWeight: "500",
    color: "var(--text-secondary)",
    marginTop: 2,
  },
  // the TOC switch: a square chip in the same language as the offline
  // indicator, seated beside the reading column by the shell
  chipBtn: {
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
  // seated in a control row, the chip takes the toolbar buttons' look
  chipBtnCompact: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 0,
    backgroundColor: "var(--surface)",
    boxShadow: "none",
  },
  chipBtnHover: {
    backgroundColor: "var(--control-hover)",
  },
});
