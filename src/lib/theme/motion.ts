import type { ViewStyle } from "react-native";

// one motion language for the chrome: every control fades its colors at the
// same speed, entering and leaving, instead of each component animating at its
// own pace.
export const CONTROL_TRANSITION = {
  transitionProperty:
    "transform, background-color, border-color, border-radius, opacity",
  transitionDuration: "120ms",
  transitionTimingFunction: "ease-out",
} satisfies ViewStyle;

// the sidebar rows keep the one lift in the chrome: a barely visible grow on
// hover...
export const CONTROL_HOVER = {
  transform: [{ scale: 1.02 }],
} satisfies ViewStyle;

// ...settling back on press for a small bump
export const CONTROL_PRESS = {
  transform: [{ scale: 0.99 }],
} satisfies ViewStyle;
