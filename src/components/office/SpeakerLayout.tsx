import { type StyleProp, Text, type TextStyle } from "react-native";

export {
  computeSpeakerColWidths,
  type SpeakerRunItem,
} from "../../lib/office/speakerColumns";

export function SpeakerMeasure({
  labels,
  style,
  onWidth,
}: {
  labels: { speaker: string; label: string }[];
  style: StyleProp<TextStyle>;
  onWidth: (speaker: string, width: number) => void;
}) {
  return (
    <>
      {labels.map(({ speaker, label }) => (
        <Text
          key={speaker}
          style={[
            style,
            { position: "absolute", opacity: 0, pointerEvents: "none" },
          ]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onLayout={(e) =>
            onWidth(speaker, Math.ceil(e.nativeEvent.layout.width) + 8)
          }
        >
          {label}
        </Text>
      ))}
    </>
  );
}
