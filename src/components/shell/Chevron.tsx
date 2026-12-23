import { Path, Svg } from "react-native-svg";
import { useThemeVar } from "../../lib/theme/themedStyles";

// a 16-unit square, the path inset so a capped stroke never clips
const PATHS = {
  right: "M4.75 1.5L11.25 8L4.75 14.5",
  left: "M11.25 1.5L4.75 8L11.25 14.5",
  down: "M1.5 4.75L8 11.25L14.5 4.75",
  up: "M1.5 11.25L8 4.75L14.5 11.25",
} as const;

// drawn as an svg stroke rather than rotated borders, so it stays crisp at
// any size and needs no stroke-mass bias compensation
export function Chevron({
  direction,
  size = 8,
  stroke = 1.25,
  color,
}: {
  direction: "left" | "right" | "up" | "down";
  size?: number;
  stroke?: number;
  color?: string;
}) {
  const v = useThemeVar();
  const strokeColor = v(color ?? "var(--text-secondary)");
  // the requested weight is in pixels, so convert it to viewBox units and cap
  // it, otherwise a 1.5px stroke on a 4px glyph would overrun the box
  const strokeWidth = Math.min((stroke * 16) / size, 3);
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d={PATHS[direction]}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// the drawer tabs are only 14px wide, so their chevron opens wider than the
// 90 degree glyph elsewhere: a squat arrow disappears at this size, while the
// tall splay reads as a pull cue
export function PullChevron({ direction }: { direction: "left" | "right" }) {
  const v = useThemeVar();
  return (
    <svg
      width={8}
      height={18}
      viewBox="0 0 8 18"
      fill="none"
      aria-hidden="true"
    >
      <path
        d={direction === "left" ? "M6 1.5L1.5 9L6 16.5" : "M2 1.5L6.5 9L2 16.5"}
        stroke={v("var(--text-secondary)")}
        strokeWidth={1.5}
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
