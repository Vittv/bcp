import { CHROME_FONT } from "../../lib/fonts";
import { defineThemedStyles } from "../../lib/theme/themedStyles";

export const sidebarStyles = defineThemedStyles({
  sidebar: {
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    borderRightWidth: 1,
    borderRightColor: "var(--border)",
    backgroundColor: "var(--bg)",
  },
  toolbar: {
    height: 30,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border)",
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
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface)",
    transitionProperty: "transform, box-shadow, background-color",
    transitionDuration: "140ms",
    transitionTimingFunction: "ease-out",
  },
  toolBtnSubtle: {
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  // labeled pills keep the 24px row height, widening only for the label so
  // icon-only and labeled buttons stay flush with the bar chips
  toolBtnLabeled: {
    paddingHorizontal: 8,
  },
  // footer pills sit at 20px so their hover leaves breathing room inside
  // the 24px footer strip instead of filling it edge to edge
  toolBtnFooter: {
    height: 20,
    paddingHorizontal: 6,
  },
  toolBtnHover: {
    backgroundColor: "var(--control-hover)",
    // small chips lift by shadow alone; scaling every 24px icon reads bouncy
    boxShadow: "0 1px 3px var(--shadow-soft)",
    zIndex: 1,
    transitionDuration: "80ms",
  },
  tooltip: {
    position: "absolute",
    bottom: "100%",
    left: "50%",
    transform: [{ translateX: "-50%" }],
    zIndex: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface)",
    pointerEvents: "none",
  },
  // portaled to body so tooltips never paint under neighboring pressables
  tooltipFixed: {
    position: "fixed" as const,
    bottom: "auto",
    marginLeft: 0,
    marginTop: 0,
  },
  // opens to the right of the trigger so it stays clear of the top bar
  tooltipRight: {
    top: "50%",
    bottom: "auto",
    left: "100%",
    marginLeft: 6,
    transform: [{ translateY: "-50%" }],
  },
  tooltipText: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    color: "var(--text)",
  },
  // the same soft key-cap as the top bar's Ctrl K: mono, tabular, recessed
  tooltipKeycap: {
    fontFamily: '"JetBrains Mono", monospace',
    fontWeight: "500",
    fontSize: 11,
    lineHeight: 15,
    fontVariant: ["tabular-nums"],
    color: "var(--text-secondary)",
    backgroundColor: "var(--key-bg)",
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 1,
    flexShrink: 0,
  },
  // the toolbar's top edge has no room above it, so its hint opens below and
  // to the right of the icon instead of centered above it
  tooltipBelow: {
    top: "100%",
    bottom: "auto",
    left: 0,
    marginTop: 4,
    transform: [{ translateX: 0 }],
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
    // the row lifts out of the page on hover instead of only tinting; the
    // exit is slower than the entry so it settles instead of snapping back
    transitionProperty:
      "transform, box-shadow, background-color, border-radius",
    transitionDuration: "140ms",
    transitionTimingFunction: "ease-out",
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
    backgroundColor: "var(--control-hover)",
    // scale, not padding: the row grows over its neighbours without moving them
    transform: [{ scale: 1.02 }],
    borderRadius: 8,
    boxShadow: "0 2px 8px var(--shadow-soft)",
    zIndex: 1,
    // the 80ms entry is the snappy half of the pair
    transitionDuration: "80ms",
  },
  navItemPressed: {
    transform: [{ scale: 0.99 }],
    transitionDuration: "60ms",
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
    borderTopColor: "var(--border)",
    backgroundColor: "var(--bg)",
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
    borderTopColor: "var(--border)",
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
