export type SpeakerRunItem<K = number> = {
  key: K;
  speaker?: string;
  continuationOf?: string;
};

/**
 * One width per speaker-column run: the widest label in a run of consecutive
 * spoken items, so a minister's and people's lines line up under one column.
 */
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
  let run: SpeakerRunItem<K>[] = [];
  const flush = () => {
    const labels = run.filter(
      (r): r is SpeakerRunItem<K> & { speaker: string } => !!r.speaker,
    );
    if (labels.length > 1) {
      const width = Math.max(...labels.map((l) => labelColWidth(l.speaker)));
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
