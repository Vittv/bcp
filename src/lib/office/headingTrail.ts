// one heading's last measured edge in the scrollport (its bottom, so a heading
// only counts once it is fully past the line)
export type HeadingPosition = { text: string; edge: number };

/**
 * The label that trails the reader: the last heading whose bottom crossed the
 * line under the office bar. Headings still ahead of the line never win, and
 * the nearest crossed one beats an earlier heading even when the input is out
 * of order.
 */
export function headingAtLine(
  headings: readonly HeadingPosition[],
  line: number,
): string | null {
  let current: string | null = null;
  let crossed = -Infinity;
  for (const { text, edge } of headings) {
    if (edge < line && edge > crossed) {
      crossed = edge;
      current = text;
    }
  }
  return current;
}
