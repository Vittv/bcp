/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import React from "react";
import {
  Platform,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from "react-native";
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
    return (
      <View style={merged}>
        <Text style={{ fontSize: 48, color: tokens.text }}>{letter}</Text>
      </View>
    );
  }
  const color = tokens.text;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="${width}" height="${width}" style="display:block"><g fill="${color}"><path d="${initial.d}" transform="${initial.transform}"/></g></svg>`;
  if (Platform.OS === "web") {
    // SAFETY: React.createElement returns ReactElement; web div props need widening.
    return React.createElement("div", {
      style: Object.assign({}, ...merged.flat().filter(Boolean)),
      "aria-label": letter,
      // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static SVG path data
      dangerouslySetInnerHTML: { __html: svg },
    }) as React.ReactElement; // oxlint-disable-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
  }
  return <View style={merged} accessibilityLabel={letter} />;
}
