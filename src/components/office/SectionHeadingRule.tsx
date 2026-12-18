import { Text, View } from "react-native";
import { SUBHEADING_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";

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
 * accent hairline. The rail owns every picker, so the rule carries no control
 * and no sticky behavior.
 */
export function SectionHeadingRule({ text }: { text: string }) {
  const s = useThemedStyles(styles);
  return (
    <View style={s.wrap}>
      <Text style={s.rule}>{text}</Text>
      <View style={s.border} />
    </View>
  );
}
