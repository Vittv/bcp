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
// three body lines (3 × 30): the illuminated initial spans the full block
const DROP_CAP_HEIGHT_ILLUMINATED = 90;
// the plain letter stays at two lines
const DROP_CAP_HEIGHT_PLAIN = 60;
// narrow enough that the plain letter never spills into the text
const DROP_CAP_WIDTH_PLAIN = 48;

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
  const { tokens, illuminatedDropCaps } = useTheme();
  const initial = ELZEVIER_INITIALS[letter.toUpperCase()];
  const isPlain = !illuminatedDropCaps || !initial;
  // the plain letter is narrower than the illuminated block, so it gets a
  // tighter column; the text hugs each initial the same
  const boxWidth = isPlain ? DROP_CAP_WIDTH_PLAIN : width;
  const boxHeight = isPlain
    ? DROP_CAP_HEIGHT_PLAIN
    : DROP_CAP_HEIGHT_ILLUMINATED;
  const base: ViewStyle = {
    width: boxWidth,
    height: boxHeight,
    marginRight: isPlain ? 2 : 4,
    marginTop: bottom ? 2 : 0,
    marginBottom: bottom ? 0 : -2,
    flexShrink: 0,
    overflow: "visible",
  };
  const webStyle = web
    ? // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
      // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
      ({ float: "left", display: "block" } as unknown as ViewStyle)
    : null;
  const merged = [base, webStyle, style];

  if (isPlain) {
    const plainChar = (
      <Text
        style={{
          fontFamily: '"EB Garamond", "EB Garamond 400", serif',
          fontSize: boxHeight * 1.08,
          lineHeight: Math.round(boxHeight * 0.84),
          color: tokens.text,
          textAlign: "center",
          marginTop: Math.round(boxHeight * 0.2),
        }}
      >
        {letter}
      </Text>
    );
    if (Platform.OS === "web" && web) {
      // SAFETY: web wrapper needs real DOM div for float layout; RNW style types don't include web-only CSS.
      return React.createElement(
        "div",
        {
          style: Object.assign({}, ...merged.flat().filter(Boolean)),
          "aria-label": letter,
        },
        plainChar,
      ) as React.ReactElement; // oxlint-disable-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
    }
    return (
      <View style={merged} accessibilityLabel={letter}>
        {plainChar}
      </View>
    );
  }

  const svg = (
    <Svg
      width={boxWidth}
      height={boxHeight}
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMin meet"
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
