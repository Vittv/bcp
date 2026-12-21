import { CHROME_FONT } from "../../../lib/fonts";
import { CONTROL_TRANSITION } from "../../../lib/theme/motion";
import {
  bareHoverFill,
  controlFill,
  controlHoverFill,
} from "../../../lib/theme/surfaceTone";
import { defineThemedStyles } from "../../../lib/theme/themedStyles";

const PAGE_HOVER = controlFill("page");
const CHROME_HOVER = controlHoverFill("chrome");
const CHROME_REST = controlFill("chrome");
const CHROME_STEP = bareHoverFill("chrome");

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
  // the scroller's seat, so the outline fills whatever the bar leaves
  scrollWrap: {
    flex: 1,
    minHeight: 0,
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
    marginLeft: 2,
    borderRadius: 6,
    ...CONTROL_TRANSITION,
  },
  // the desktop rail rides on the page, so hover is the chrome step
  rowHover: {
    backgroundColor: PAGE_HOVER,
  },
  // the sidebar slot and phone drawer ride on chrome itself; a row rests on
  // nothing, so its hover is the first step up
  rowHoverOnChrome: {
    backgroundColor: CHROME_STEP,
  },
  rowActive: {
    borderLeftColor: "var(--accent)",
  },
  // a plain rule between the office's movements, with the guide continuing
  // through it
  divider: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingLeft: 6,
    borderLeftWidth: 2,
    borderLeftColor: "var(--border-faint)",
  },
  // a short tick off the guide, not a rule across the column
  dividerRule: {
    width: 48,
    height: 1,
    marginLeft: 8,
    backgroundColor: "var(--border-faint)",
  },
  rowText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    color: "var(--text-secondary)",
    flexShrink: 1,
    minWidth: 0,
  },
  // sub-entries keep the same size and step back by weight instead
  rowTextSub: {
    fontWeight: "400",
    opacity: 0.85,
  },
  // on chrome the secondary ink is already quiet, so the extra dimming
  // would push the sub-entries below the sidebar rows beside them
  rowTextSubOnChrome: {
    opacity: 1,
  },
  // a quiet dot leads the rows that have configuration under them
  mark: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    marginRight: 5,
    backgroundColor: "var(--border-content)",
  },
  // the star says a stored choice has left the printed default
  modified: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    marginLeft: 3,
    color: "var(--accent)",
  },
  rowTextActive: {
    color: "var(--accent)",
    fontWeight: "600",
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
  // the office reset rides at the end of the outline, hugging its own label
  // instead of stretching across the rail. 10px lines its edge up with the
  // outline labels, without inheriting the guide line
  railReset: {
    paddingTop: 10,
    paddingBottom: 6,
    paddingLeft: 10,
    alignItems: "flex-start",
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
    backgroundColor: CHROME_REST,
    boxShadow: "none",
  },
  chipBtnHover: {
    backgroundColor: CHROME_HOVER,
  },
  // in a shared bar the icon carries itself; hover is the only plate
  chipBtnBare: {
    backgroundColor: "transparent",
    borderWidth: 0,
    boxShadow: "none",
  },
  chipBtnBareHover: {
    backgroundColor: CHROME_STEP,
  },
});
