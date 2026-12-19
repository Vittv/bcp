import { CHROME_FONT } from "../../lib/fonts";
import {
  CONTROL_HOVER,
  CONTROL_PRESS,
  CONTROL_TRANSITION,
} from "../../lib/theme/motion";
import { defineThemedStyles } from "../../lib/theme/themedStyles";

export const sidebarStyles = defineThemedStyles({
  sidebar: {
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    backgroundColor: "var(--chrome)",
  },
  toolbar: {
    height: 30,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-faint)",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    // the footer's stacking, so a hover hint paints over the nav below it
    position: "relative",
    zIndex: 5,
  },
  toolbarSpacer: {
    flex: 1,
  },
  toolBtn: {
    position: "relative",
    minWidth: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    flexWrap: "nowrap",
    gap: 5,
    borderRadius: 4,
    backgroundColor: "var(--surface)",
    ...CONTROL_TRANSITION,
  },
  // labeled pills keep the 24px row height, widening only for the label so
  // icon-only and labeled buttons stay flush with the bar chips
  toolBtnLabeled: {
    paddingHorizontal: 8,
  },
  // footer pills sit at 20px so their hover leaves breathing room inside
  // the 24px footer strip instead of filling it edge to edge; they stay
  // colorless like plain links
  toolBtnFooter: {
    height: 20,
    paddingHorizontal: 6,
    backgroundColor: "transparent",
  },
  toolBtnHover: {
    backgroundColor: "var(--control-hover)",
    // small chips tint alone; scaling every icon reads bouncy
    zIndex: 1,
  },
  toolBtnText: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    fontWeight: "500",
    color: "var(--text-secondary)",
  },
  toolBtnTextHover: {
    color: "var(--text)",
  },
  scroll: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
  },
  // the nav area, with the TOC overlaying it while open
  bodyWrap: {
    flex: 1,
    minHeight: 0,
    position: "relative",
  },
  // closed, the slot shrinks to its header so the chip stays reachable
  tocSlot: {
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    borderTopWidth: 1,
    borderTopColor: "var(--border-faint)",
    overflow: "hidden",
  },
  // open, it covers the nav instead of splitting the container with it
  tocSlotOpen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    backgroundColor: "var(--chrome)",
    minHeight: 0,
  },
  nav: {
    paddingVertical: 4,
  },
  section: {
    paddingBottom: 4,
  },
  // hairline between the nav blocks, tucked under the block above it: the
  // divider-owning block has no top padding, so the rule lands one step below
  // the last row and one step above the first
  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-faint)",
    marginHorizontal: 10,
    marginBottom: 4,
  },
  navItem: {
    paddingVertical: 9,
    paddingHorizontal: 10,
    marginHorizontal: 10,
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    // the row lifts out of the page on hover instead of only tinting
    ...CONTROL_TRANSITION,
  },
  navLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  navIcon: {
    width: 18,
    alignItems: "center",
    color: "var(--text-secondary)",
    // idle icons recede; the active row pops at full accent
    opacity: 0.6,
  },
  navIconActive: {
    color: "var(--accent)",
    opacity: 1,
  },
  navItemHover: {
    // same plate as the toolbar buttons, not the stronger control tint
    backgroundColor: "var(--surface)",
    // scale, not padding: the row grows over its neighbours without moving them
    ...CONTROL_HOVER,
    borderRadius: 8,
    zIndex: 1,
  },
  navItemPressed: {
    ...CONTROL_PRESS,
  },
  navText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 14,
    color: "var(--text-secondary)",
    // long labels ellipsize within the icon+label group rather than fight
    // the trailing detail
    flexShrink: 1,
  },
  navTextActive: {
    color: "var(--accent)",
    fontWeight: "600",
  },
  navDetail: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 11,
    color: "var(--text-secondary)",
    opacity: 0.7,
    // long details (feast names) ellipsize within the trailing space rather
    // than squeeze the row label
    flexShrink: 1,
  },
  // a feast that falls today stops counting down and reads as a live marker
  navDetailToday: {
    color: "var(--accent)",
    fontWeight: "700",
    textTransform: "capitalize",
    opacity: 1,
  },
  editionBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  editionWrap: {
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: "var(--border-faint)",
    backgroundColor: "var(--chrome)",
    position: "relative",
    zIndex: 2,
  },
  editionList: {
    borderBottomWidth: 1,
    borderBottomColor: "var(--border-faint)",
  },
  editionItem: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    ...CONTROL_TRANSITION,
  },
  editionItemActive: {
    backgroundColor: "var(--control-hover)",
  },
  editionItemText: {
    fontFamily: CHROME_FONT,
    fontSize: 12,
    fontWeight: "500",
    color: "var(--text-secondary)",
  },
  editionTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    ...CONTROL_TRANSITION,
  },
  editionTriggerText: {
    fontFamily: CHROME_FONT,
    fontSize: 12,
    fontWeight: "500",
    color: "var(--text-secondary)",
    flexShrink: 1,
  },
  editionYearAccent: {
    color: "var(--accent)",
    fontWeight: "500",
  },
  editionBullet: {
    fontSize: 10,
  },
  footer: {
    position: "relative",
    zIndex: 5,
    height: 24,
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: "var(--border-faint)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 2,
  },
  footerText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 11,
    color: "var(--text-secondary)",
  },
  // same row and separator metrics as the status bar's left cluster
  footerLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  footerBullet: {
    fontSize: 11,
    color: "var(--text-secondary)",
  },
});
