import { CHROME_FONT } from "../../lib/fonts";
import { CONTROL_TRANSITION } from "../../lib/theme/motion";
import { defineThemedStyles } from "../../lib/theme/themedStyles";

// the 30px office bar's shared chrome, kept as a themed definition; every
// consumer resolves it with useThemedStyles so it paints on web and native
export const officeBarStyles = defineThemedStyles({
  bar: {
    height: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    // matches the sidebar toolbar and the reference bars
    paddingHorizontal: 6,
    backgroundColor: "var(--chrome)",
    flexShrink: 0,
    // anchor and lift for the bar's dropdown menus: RNW gives every view
    // z-index 0, so the page would paint over an open menu without it
    position: "relative",
    zIndex: 2,
  },
  tabsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
    // full bar height so the picked tab can reach the bottom edge
    alignSelf: "stretch",
  },
  togglesRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
    // static so the date sheet can anchor to the bar, not this cluster
    position: "static",
  },
  tab: {
    height: 24,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
    ...CONTROL_TRANSITION,
  },
  tabHover: {
    backgroundColor: "var(--control-hover)",
  },
  // the picked office is a page-colored tab: inset from the bar's top edge,
  // joined to the content below, with outward fillets at its bottom corners.
  // the bottom padding keeps the label on the bar's center line, so it stays
  // even with the other tabs while the tab's top edge drops
  tabActive: {
    height: 25,
    alignSelf: "flex-end",
    paddingBottom: 5,
    backgroundColor: "var(--bg)",
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    zIndex: 2,
  },
  // each fillet is a page-colored square with a chrome square over it whose
  // bottom corner is rounded, so the tab's fill flows outward into the bar.
  // the size matches the tabs' 4px gap, so a fillet never paints over a
  // neighboring chip
  tabFilletLeft: {
    position: "absolute",
    left: -4,
    bottom: 0,
    width: 4,
    height: 4,
    backgroundColor: "var(--bg)",
  },
  tabFilletRight: {
    position: "absolute",
    right: -4,
    bottom: 0,
    width: 4,
    height: 4,
    backgroundColor: "var(--bg)",
  },
  tabFilletCutLeft: {
    position: "absolute",
    left: -4,
    bottom: 0,
    width: 4,
    height: 4,
    backgroundColor: "var(--chrome)",
    borderBottomRightRadius: 4,
  },
  tabFilletCutRight: {
    position: "absolute",
    right: -4,
    bottom: 0,
    width: 4,
    height: 4,
    backgroundColor: "var(--chrome)",
    borderBottomLeftRadius: 4,
  },
  tabText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 11,
    color: "var(--text-secondary)",
  },
  tabTextActive: {
    color: "var(--accent)",
    fontWeight: "700",
  },
  toggle: {
    // every bar chip (picker, arrows, toggles, dropdown) is a fixed 24px
    // so they line up across the bar
    height: 24,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 4,
    ...CONTROL_TRANSITION,
  },
  // the mode switch (Devotions) reads as a primary control: a chip in the
  // left group, accent border while active
  modeToggle: {
    borderWidth: 1,
    borderColor: "var(--border)",
    borderRadius: 4,
    backgroundColor: "var(--surface)",
  },
  modeToggleOn: {
    borderColor: "var(--accent)",
  },
  toggleText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 11,
    color: "var(--text-secondary)",
  },
  toggleTextOn: {
    color: "var(--accent)",
    fontWeight: "700",
  },
  // invisible bold twin reserves the widest metrics so the visible label
  // can switch weight without reflowing the row
  steadyText: {
    position: "relative",
    alignSelf: "center",
  },
  steadyTextGhost: {
    opacity: 0,
    fontWeight: "700",
  },
  steadyTextLabel: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    textAlign: "center",
  },
  groupCompact: {
    gap: 2,
  },
  itemCompact: {
    paddingHorizontal: 5,
  },
});
