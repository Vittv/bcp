import { CONTROL_TRANSITION } from "../../lib/theme/motion";
import { bareHoverFill } from "../../lib/theme/surfaceTone";
import { defineThemedStyles } from "../../lib/theme/themedStyles";

// bare controls rest on nothing, so their hover is the first step up
const CHROME_STEP = bareHoverFill("chrome");

export const officeDatePickerStyles = defineThemedStyles({
  wrap: {
    // react-native-web positions every View by default; stay static so the
    // sheet anchors to the bar rather than this 26px icon box
    position: "static",
    flexShrink: 0,
  },
  button: {
    width: 26,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    ...CONTROL_TRANSITION,
  },
  hover: {
    backgroundColor: CHROME_STEP,
  },
  backdrop: {
    position: "absolute",
    top: -10000,
    left: -10000,
    width: 30000,
    height: 30000,
    zIndex: 40,
  },
  // the sheet anchors to the bar's right edge, like the Offices date picker
  anchor: {
    left: "auto",
    right: 10,
  },
});
