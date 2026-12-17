// the reading line's decision, kept pure so the scroll math is testable
// without a DOM.

// where a section must cross to count as active: the top bar (44) and office
// bar (32) leave room for a pinned section heading plus a small margin
export const READING_LINE = 120;
// a switch only lands once the boundary is this far past the line, so short
// sections and trackpad jitter cannot flip the marker back and forth
export const HYSTERESIS = 6;

/**
 * The last entry whose top crossed the reading line wins, clamped to the
 * first entry at the top of the document. `current` is held while a boundary
 * sits within the hysteresis band.
 */
export function pickActiveEntry(
  positions: readonly { id: string; top: number }[],
  current: string | null,
  line = READING_LINE,
): string | null {
  let candidate = positions[0]?.id ?? null;
  let candidateTop = Number.POSITIVE_INFINITY;
  for (const position of positions) {
    if (position.top <= line) {
      candidate = position.id;
      candidateTop = position.top;
    }
  }
  if (current === null || candidate === current) return candidate;
  const currentTop = positions.find((p) => p.id === current)?.top;
  const settled =
    candidateTop <= line - HYSTERESIS ||
    (currentTop !== undefined && currentTop > line + HYSTERESIS);
  return settled ? candidate : current;
}
