import { useEffect, useRef } from "react";
import { Text, View } from "react-native";
import { SUBHEADING_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useHeadingTrail } from "./OfficeStickyLabel";

const styles = defineThemedStyles({
  wrap: {
    alignSelf: "stretch",
    marginTop: 18,
    marginBottom: 8,
  },
  rule: {
    fontFamily: SUBHEADING_FONT,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: "600",
    textAlign: "left",
    color: "var(--text)",
  },
  // the accent hairline, dimmed like the rubrics
  border: {
    height: 1,
    marginTop: 6,
    backgroundColor: "var(--accent)",
    opacity: 0.5,
  },
});

/**
 * One section rule: a left-aligned subheading in text color over a dimmed
 * accent hairline. The rail owns every picker, so the rule carries no control;
 * its wrapper feeds the sticky label that trails the reader.
 */
export function SectionHeadingRule({ text }: { text: string }) {
  const s = useThemedStyles(styles);
  const register = useHeadingTrail();
  const wrapRef = useRef<View>(null);
  // the sticky label echoes this heading once it scrolls under the bar
  useEffect(() => {
    if (!register) return;
    const el: unknown = wrapRef.current;
    return register(
      text,
      typeof HTMLElement !== "undefined" && el instanceof HTMLElement
        ? el
        : null,
    );
  }, [register, text]);
  return (
    <View ref={wrapRef} style={s.wrap}>
      <Text style={s.rule}>{text}</Text>
      <View style={s.border} />
    </View>
  );
}
