/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { DropCapInitial } from "./DropCapInitial";
import { MentionedText } from "./MentionedText";
import { officeViewStyles } from "./OfficeView.styles";

export function DropCapParagraph({
  text,
  style,
  todaySlug,
  citation,
  inlineCitation = false,
}: {
  text: string;
  style: import("react-native").StyleProp<import("react-native").TextStyle>;
  todaySlug?: string;
  citation?: string;
  inlineCitation?: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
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
            { display: "block" } as unknown as typeof styles.dropCapWebWrap,
            // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
            // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
          ] as unknown as typeof styles.dropCapWebWrap
        }
      >
        <DropCapInitial letter={first} bottom={singleLine} web />
        <Text
          style={
            [
              style,
              styles.dropCapWebText,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
              { display: "block" } as unknown as typeof style,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
            ] as unknown as typeof style
          }
          onTextLayout={(e) => {
            setSingleLine(e.nativeEvent.lines.length <= 1);
          }}
          onLayout={(e) => {
            if (Platform.OS !== "web") return;
            const h = e.nativeEvent.layout.height;
            if (h > 0) setSingleLine(h <= 40);
          }}
        >
          {todaySlug ? (
            <MentionedText text={rest} todaySlug={todaySlug} />
          ) : (
            rest
          )}
          {inlineCitation && citation ? (
            <Text style={styles.textCitationInline}> {citation}</Text>
          ) : null}
        </Text>
        {!inlineCitation && citation ? (
          <Text
            style={
              [
                styles.textCitation,
                // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                { clear: "left" } as unknown as typeof styles.textCitation,
                // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
              ] as unknown as typeof styles.textCitation
            }
          >
            {citation}
          </Text>
        ) : null}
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
        <DropCapInitial letter={first} bottom={singleLine} />
        <View style={styles.dropCapRest}>
          <Text
            style={[
              style,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              {
                position: "absolute",
                opacity: 0,
                left: 0,
                right: 0,
              } as import("react-native").TextStyle,
            ]}
            onTextLayout={(e) => {
              setSingleLine(e.nativeEvent.lines.length <= 1);
            }}
          >
            {todaySlug ? (
              <MentionedText text={rest} todaySlug={todaySlug} />
            ) : (
              rest
            )}
          </Text>
          <Text style={style}>
            {todaySlug ? (
              <MentionedText text={beside} todaySlug={todaySlug} />
            ) : (
              beside
            )}
            {inlineCitation && citation && below.trim().length === 0 ? (
              <Text style={styles.textCitationInline}> {citation}</Text>
            ) : null}
          </Text>
        </View>
      </View>
      {below.trim().length > 0 ? (
        <Text style={style}>
          {todaySlug ? (
            <MentionedText text={below.trimStart()} todaySlug={todaySlug} />
          ) : (
            below.trimStart()
          )}
          {inlineCitation && citation ? (
            <Text style={styles.textCitationInline}> {citation}</Text>
          ) : null}
        </Text>
      ) : null}
      {!inlineCitation && citation ? (
        <Text style={styles.textCitation}>{citation}</Text>
      ) : null}
    </View>
  );
}
