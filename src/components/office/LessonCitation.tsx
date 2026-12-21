import { type StyleProp, Text, type TextStyle } from "react-native";

/**
 * One lesson's title line: the position in caps and semibold, then the
 * scripture reference in the lighter register, separated by a bar.
 */
export function LessonCitation({
  label,
  citation,
  style,
}: {
  label: string;
  citation: string;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Text style={style}>
      <Text style={labelStyle}>{label}</Text>
      {" | "}
      <Text style={citationStyle}>{citation}</Text>
    </Text>
  );
}

const labelStyle: TextStyle = {
  fontWeight: "600",
  textTransform: "uppercase",
};
const citationStyle: TextStyle = { fontWeight: "400" };
