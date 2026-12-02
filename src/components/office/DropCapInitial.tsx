import React from "react";
import {
  Platform,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { G, Path, Svg } from "react-native-svg";
import { useTheme } from "../../context/ThemeContext";
import { ELZEVIER_INITIALS } from "./initials/elzevier";

export const DROP_CAP_INITIAL_WIDTH = 84;

export function DropCapInitial({
  letter,
  width = DROP_CAP_INITIAL_WIDTH,
  bottom = false,
  web = false,
  style,
}: {
  letter: string;
  width?: number;
  bottom?: boolean;
  web?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { tokens } = useTheme();
  const initial = ELZEVIER_INITIALS[letter.toUpperCase()];
  const base: ViewStyle = {
    width,
    height: width,
    marginRight: 6,
    marginTop: bottom ? 2 : 0,
    marginBottom: bottom ? 0 : -2,
    flexShrink: 0,
  };
  const webStyle = web
    ? // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
      // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
      ({ float: "left", display: "block" } as unknown as ViewStyle)
    : null;
  const merged = [base, webStyle, style];

  if (!initial) {
    if (Platform.OS === "web" && web) {
      // SAFETY: web wrapper needs real DOM div for float layout; RNW style types don't include web-only CSS.
      return React.createElement(
        "div",
        {
          style: Object.assign({}, ...merged.flat().filter(Boolean)),
          "aria-label": letter,
        },
        <Text style={{ fontSize: 48, color: tokens.text }}>{letter}</Text>,
      ) as React.ReactElement; // oxlint-disable-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
    }
    return (
      <View style={merged} accessibilityLabel={letter}>
        <Text style={{ fontSize: 48, color: tokens.text }}>{letter}</Text>
      </View>
    );
  }

  const svg = (
    <Svg
      width={width}
      height={width}
      viewBox="0 0 1000 1000"
      accessibilityLabel={letter}
    >
      <G fill={tokens.text}>
        <Path d={initial.d} transform={initial.transform} />
      </G>
    </Svg>
  );

  if (Platform.OS === "web" && web) {
    // SAFETY: web wrapper needs real DOM div for float layout; RNW style types don't include web-only CSS.
    return React.createElement(
      "div",
      {
        style: Object.assign({}, ...merged.flat().filter(Boolean)),
        "aria-label": letter,
      },
      svg,
    ) as React.ReactElement; // oxlint-disable-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
  }

  return (
    <View style={merged} accessibilityLabel={letter}>
      {svg}
    </View>
  );
}
