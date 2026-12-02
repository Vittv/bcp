import { type StyleProp, Text, type TextStyle } from "react-native";

export type SpeakerRunItem<K = number> = {
  key: K;
  speaker?: string;
  continuationOf?: string;
};

export function computeSpeakerColWidths<K>(
  items: SpeakerRunItem<K>[],
  labelFor: (speaker: string) => string,
  measuredWidths: Record<string, number>,
): Map<K, number> {
  const widths = new Map<K, number>();
  const fallbackWidth = (speaker: string) =>
    Math.max(labelFor(speaker).length * 9 + 8, 36);
  const labelColWidth = (speaker: string) =>
    measuredWidths[speaker] ?? fallbackWidth(speaker);
  const officiantW = labelColWidth("officiant");
  let run: SpeakerRunItem<K>[] = [];
  const flush = () => {
    const labels = run.filter(
      (r): r is SpeakerRunItem<K> & { speaker: string } => !!r.speaker,
    );
    if (labels.length > 1) {
      const width = labels.some((l) => l.speaker === "officiant")
        ? officiantW
        : Math.max(...labels.map((l) => labelColWidth(l.speaker)));
      for (const r of run) widths.set(r.key, width);
    } else if (labels.length === 1 && run.length > 1) {
      const width = labelColWidth(labels[0].speaker);
      for (const r of run) widths.set(r.key, width);
    }
    run = [];
  };
  for (const item of items) {
    if (item.speaker) run.push(item);
    else if (item.continuationOf && run.length > 0) run.push(item);
    else {
      flush();
    }
  }
  flush();
  return widths;
}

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
            onWidth(speaker, Math.ceil(e.nativeEvent.layout.width) + 6)
          }
        >
          {label}
        </Text>
      ))}
    </>
  );
}
