import { CHROME_FONT } from "../../../lib/fonts";
import { CONTROL_TRANSITION } from "../../../lib/theme/motion";
import { defineThemedStyles } from "../../../lib/theme/themedStyles";

export const officeControlStyles = defineThemedStyles({
  // the two-option segmented control (Suffrages A/B, creed)
  segmented: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "var(--border)",
    borderRadius: 4,
    overflow: "hidden",
    backgroundColor: "var(--surface)",
    flexShrink: 0,
  },
  segmentedStretch: {
    flex: 1,
  },
  segItem: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    ...CONTROL_TRANSITION,
  },
  segItemStretch: {
    flex: 1,
    alignItems: "center",
  },
  segItemActive: {
    backgroundColor: "var(--control-hover)",
  },
  segText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 12,
    letterSpacing: 0.2,
    color: "var(--text-secondary)",
  },
  segTextActive: {
    color: "var(--accent)",
    fontWeight: "700",
  },
  // the outlined chip used by ControlChip (Reset and similar one-shot
  // actions): no resting fill, just a hairline border
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "var(--border)",
    ...CONTROL_TRANSITION,
  },
  triggerHover: {
    backgroundColor: "var(--control-hover)",
  },
  triggerText: {
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    fontSize: 12,
    color: "var(--text-secondary)",
    flexShrink: 1,
    minWidth: 0,
  },
});
