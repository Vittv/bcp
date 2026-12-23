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
import { GARAMOND_INITIALS } from "./initials/garamond";

export const DROP_CAP_INITIAL_WIDTH = 84;
// three body lines (3 × 30): the illuminated initial spans the full block
const DROP_CAP_HEIGHT_ILLUMINATED = 90;
// the plain letter spans two body lines (2 x 30)
const DROP_CAP_HEIGHT_PLAIN = 60;
// the plain capital is an outline with its ink box trimmed, so it needs no
// reserved width; this is only the fallback for a letter without an asset
const DROP_CAP_WIDTH_PLAIN = DROP_CAP_INITIAL_WIDTH;
// the outline's cap height is 1000 units; ~53px lets the letter fill the
// two-line float and meet the third row, the way a printed initial does
const PLAIN_CAP_SCALE = 0.053;

export function DropCapInitial({
  letter,
  width = DROP_CAP_INITIAL_WIDTH,
  bottom = false,
  web = false,
  scale = 1,
  color,
  style,
}: {
  letter: string;
  width?: number;
  bottom?: boolean;
  web?: boolean;
  /** scales the initial's box and glyph as one unit */
  scale?: number;
  /** ink color; defaults to the theme's text color */
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { tokens, illuminatedDropCaps } = useTheme();
  const ink = color ?? tokens.text;
  const initial = ELZEVIER_INITIALS[letter.toUpperCase()];
  const glyph = GARAMOND_INITIALS[letter.toUpperCase()];
  const isPlain = !illuminatedDropCaps || !initial;
  const plainWidth = glyph
    ? Math.round(glyph.width * PLAIN_CAP_SCALE) + 2
    : DROP_CAP_WIDTH_PLAIN;
  // the illuminated glyph scales to the three-line box height so its ink
  // reaches the fourth line, and trims to its ink box horizontally, so a
  // narrow I hugs the text
  const illuminatedScale = DROP_CAP_HEIGHT_ILLUMINATED / 1000;
  const illuminatedWidth = initial
    ? Math.round(initial.width * illuminatedScale)
    : width;
  const boxWidth = (isPlain ? plainWidth : illuminatedWidth) * scale;
  const boxHeight =
    (isPlain ? DROP_CAP_HEIGHT_PLAIN : DROP_CAP_HEIGHT_ILLUMINATED) * scale;
  const base: ViewStyle = {
    width: boxWidth,
    height: boxHeight,
    marginRight: (isPlain ? 2 : 4) * scale,
    // keep the plain float box at exactly two rows: the ink is nudged down
    // inside it, because a lower box edge would shorten the third line too
    marginTop: (isPlain ? (bottom ? 10 : 0) : bottom ? 2 : 0) * scale,
    marginBottom: (bottom ? 0 : -2) * scale,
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
    // the outline keeps the font's own proportions; only its scale is fixed
    const plainChar = glyph ? (
      <Svg
        width={glyph.width * PLAIN_CAP_SCALE * scale}
        height={glyph.height * PLAIN_CAP_SCALE * scale}
        viewBox={`0 0 ${glyph.width} ${glyph.height}`}
        preserveAspectRatio="xMidYMin meet"
        accessibilityLabel={letter}
        // a smidge below the line top so the cap sits with the first line
        style={{ marginTop: (bottom ? 0 : 4) * scale }}
      >
        <G fill={ink}>
          <Path d={glyph.d} transform={glyph.transform} />
        </G>
      </Svg>
    ) : (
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
      viewBox={`${initial.left} 0 ${initial.width} 1000`}
      preserveAspectRatio="xMidYMin meet"
      accessibilityLabel={letter}
    >
      <G fill={ink}>
        <Path
          d={initial.d}
          transform={
            initial.stretchY
              ? `translate(0 500) scale(1 ${initial.stretchY}) translate(0 -500) ${initial.transform}`
              : initial.transform
          }
        />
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
