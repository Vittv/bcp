// the reading line's decision, kept pure so the scroll math is testable
// without a DOM.

// where a section must cross to count as active: the top bar (44) and office
// bar (32) leave room for a pinned section heading plus a small margin
export const READING_LINE = 120;
// a switch only lands once the boundary is this far past the line, so short
// sections and trackpad jitter cannot flip the marker back and forth
export const HYSTERESIS = 6;
// moving back to an earlier entry is held until the current one is clearly
// behind the line: a one-pixel jiggle after a forward switch must not undo it
export const BACK_HYSTERESIS = 48;

/**
 * The last entry whose top crossed the reading line wins, clamped to the
 * first entry at the top of the document. `current` is held while a boundary
 * sits within the hysteresis band: moving forward needs the new boundary to
 * clear the line, moving back needs the current entry to drop below it, so a
 * one-pixel jiggle at a boundary cannot flip the marker back and forth.
 */
export function pickActiveEntry(
  positions: readonly { id: string; top: number }[],
  current: string | null,
  line = READING_LINE,
  atEnd = false,
): string | null {
  // the last row can be shorter than the viewport and never cross the line;
  // at the bottom of the page it is what the reader is looking at
  if (atEnd && positions.length > 0) return positions[positions.length - 1].id;
  let candidate = positions[0]?.id ?? null;
  let candidateTop = Number.POSITIVE_INFINITY;
  for (const position of positions) {
    if (position.top <= line) {
      candidate = position.id;
      candidateTop = position.top;
    }
  }
  if (current === null || candidate === current) return candidate;
  const currentIndex = positions.findIndex((p) => p.id === current);
  const candidateIndex = positions.findIndex((p) => p.id === candidate);
  if (currentIndex === -1) return candidate;
  if (candidateIndex > currentIndex) {
    return candidateTop <= line - HYSTERESIS ? candidate : current;
  }
  const currentTop = positions[currentIndex].top;
  return currentTop > line + BACK_HYSTERESIS ? candidate : current;
}
