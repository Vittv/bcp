// Lord's Prayer is rendered as one inline block everywhere so drop caps and
// prose layout read as a single prayer; keep the helper for call sites that
// still expect a line array
export function lordsPrayerLines(text: string): string[] {
  const line = text.replace(/\s*\n\s*/g, " ").trim();
  return line ? [line] : [];
}
