/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { useEffect, useState } from "react";
import type { StyleProp, TextStyle, ViewStyle } from "react-native";
import { Platform, Text, View } from "react-native";
import { DropCapInitial } from "./DropCapInitial";

type DropCapStyles = {
  dropCapWebWrap: StyleProp<ViewStyle>;
  dropCapWebWrapBottom: StyleProp<ViewStyle>;
  dropCapWebText: StyleProp<TextStyle>;
  dropCapRow: StyleProp<ViewStyle>;
  dropCapRest: StyleProp<ViewStyle>;
};

export function DropCapText({
  text,
  textStyle,
  styles,
  scale = 1,
}: {
  text: string;
  textStyle: StyleProp<TextStyle>;
  styles: DropCapStyles;
  /** scales the initial with the surrounding text */
  scale?: number;
}) {
  const flat = text.replace(/\s*\n\s*/g, " ").trim();
  const [singleLine, setSingleLine] = useState(flat.length < 85);
  useEffect(() => {
    setSingleLine(flat.length < 85);
  }, [flat]);
  const first = Array.from(flat)[0] ?? "";
  const rest = flat.slice(first.length);

  if (Platform.OS === "web") {
    return (
      <View
        style={
          [
            styles.dropCapWebWrap,
            singleLine && styles.dropCapWebWrapBottom,
            // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
            // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
            { display: "block" } as unknown as StyleProp<ViewStyle>,
            // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
            // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
          ] as unknown as StyleProp<ViewStyle>
        }
      >
        <DropCapInitial letter={first} bottom={singleLine} web scale={scale} />
        <Text
          style={
            [
              textStyle,
              styles.dropCapWebText,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
              { display: "block" } as unknown as StyleProp<TextStyle>,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
            ] as unknown as StyleProp<TextStyle>
          }
          onTextLayout={(e) => setSingleLine(e.nativeEvent.lines.length <= 1)}
          onLayout={(e) => {
            if (Platform.OS !== "web") return;
            const h = e.nativeEvent.layout.height;
            if (h > 0) setSingleLine(h <= 40);
          }}
        >
          {rest}
        </Text>
      </View>
    );
  }

  const maxChars = singleLine ? rest.length : 140;
  const maxWords = singleLine ? 99 : 18;
  let splitIndex = -1;
  let count = 0;
  for (const m of rest.matchAll(/\s+/g)) {
    if ((m.index ?? 0) > maxChars) break;
    splitIndex = m.index ?? -1;
    count++;
    if (count >= maxWords) break;
  }
  const beside =
    singleLine || splitIndex <= 0
      ? rest.slice(0, maxChars)
      : rest.slice(0, splitIndex);
  const below = singleLine || splitIndex <= 0 ? "" : rest.slice(splitIndex);
  return (
    <View>
      <View
        style={[styles.dropCapRow, singleLine && { alignItems: "flex-end" }]}
      >
        <DropCapInitial letter={first} bottom={singleLine} scale={scale} />
        <View style={styles.dropCapRest}>
          <Text
            style={[
              textStyle,
              { position: "absolute", opacity: 0, left: 0, right: 0 },
            ]}
            onTextLayout={(e) => setSingleLine(e.nativeEvent.lines.length <= 1)}
          >
            {rest}
          </Text>
          <Text style={textStyle}>{beside}</Text>
        </View>
      </View>
      {below.trim().length > 0 ? (
        <Text style={textStyle}>{below.trimStart()}</Text>
      ) : null}
    </View>
  );
}
