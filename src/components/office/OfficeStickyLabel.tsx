import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform, Text, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { CHROME_FONT } from "../../lib/fonts";
import {
  type HeadingPosition,
  headingAtLine,
} from "../../lib/office/headingTrail";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";

const IS_WEB = Platform.OS === "web";

// the outgoing label clears before the next one enters, so the two never
// overlap; both legs stay short enough that a heading swap reads as one flick
const EXIT_MS = 90;

// a printed heading hands its wrapper to the trail; the label under the bar
// echoes the last one the reader scrolled past. registering returns the
// unregister, so a heading that unmounts leaves the trail at once.
type RegisterHeading = (text: string, el: HTMLElement | null) => () => void;

const HeadingTrailContext = createContext<RegisterHeading | null>(null);

export function useHeadingTrail(): RegisterHeading | null {
  return useContext(HeadingTrailContext);
}

/**
 * The subtle sticky heading: the prose heading keeps its place, and once it
 * scrolls under the office bar a small chrome label carries its text. The
 * seat is zero-height and the label overflows it, so nothing in the page
 * moves and only one label is ever shown.
 */
export function OfficeStickyLabel({ children }: { children: ReactNode }) {
  const styles = useThemedStyles(stickyLabelStyles);
  // the reading column is zoomed by the font scale, so a seal measured in
  // root pixels has to divide that zoom back out
  const { fontScale } = useTheme();
  const seal = 8 / fontScale;
  const [label, setLabel] = useState<string | null>(null);
  // what the chip is showing, which trails `label` while the old text slides
  // out: the next chip only enters once the previous one is gone
  const [shown, setShown] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);
  const swapTimer = useRef(0);
  const seatRef = useRef<View>(null);
  const chipRef = useRef<View>(null);
  const headings = useRef(new Map<number, { text: string; el: HTMLElement }>());
  const nextId = useRef(0);
  const raf = useRef(0);

  const pick = useCallback(() => {
    raf.current = 0;
    const seat: unknown = seatRef.current;
    const chip: unknown = chipRef.current;
    if (!(seat instanceof HTMLElement) || !(chip instanceof HTMLElement))
      return;
    // the line is the label's lower edge, measured off the seat so the
    // enter/exit slide never moves it: a heading counts as passed once it
    // sits above the label, never while it is still readable below
    const line = seat.getBoundingClientRect().top + chip.offsetHeight + 2;
    const positions: HeadingPosition[] = [];
    for (const { text, el } of headings.current.values()) {
      // a heading in a collapsed or detached subtree has no box to report
      if (!el.isConnected || el.getClientRects().length === 0) continue;
      // the bottom edge: a heading counts only once it is fully past the line
      positions.push({ text, edge: el.getBoundingClientRect().bottom });
    }
    setLabel(headingAtLine(positions, line));
  }, []);

  const schedule = useCallback(() => {
    if (!IS_WEB || raf.current) return;
    raf.current = window.requestAnimationFrame(pick);
  }, [pick]);

  const register = useCallback<RegisterHeading>(
    (text, el) => {
      if (!el) return () => {};
      const id = ++nextId.current;
      headings.current.set(id, { text, el });
      schedule();
      return () => {
        headings.current.delete(id);
        schedule();
      };
    },
    [schedule],
  );

  // sequence the label change: slide the old one out, swap the text while it
  // is hidden, then let the new one slide in
  useEffect(() => {
    if (!IS_WEB) return;
    if (label === shown) {
      window.clearTimeout(swapTimer.current);
      setExiting(false);
      return;
    }
    // nothing on screen yet: the next label enters straight away
    if (shown === null) {
      setShown(label);
      setExiting(false);
      return;
    }
    setExiting(true);
    window.clearTimeout(swapTimer.current);
    swapTimer.current = window.setTimeout(() => {
      setShown(label);
      setExiting(false);
    }, EXIT_MS);
    return () => window.clearTimeout(swapTimer.current);
  }, [label, shown]);

  useEffect(() => {
    if (!IS_WEB) return;
    const onScroll = () => schedule();
    // capture phase so the office's inner scroll container also reports
    window.addEventListener("scroll", onScroll, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", onScroll);
    schedule();
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      if (raf.current) window.cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [schedule]);

  return (
    <HeadingTrailContext.Provider value={register}>
      {IS_WEB ? (
        <View ref={seatRef} style={[styles.seat, { top: -seal }]} aria-hidden>
          <View
            ref={chipRef}
            style={[
              styles.label,
              // the seat tucks under the bar; the extra top padding keeps the
              // text and the chip's lower edge exactly where they were
              { paddingTop: 3 + seal },
              (shown === null || exiting) && styles.labelHidden,
            ]}
            dataSet={{ printHide: "1" }}
          >
            <Text style={styles.text} numberOfLines={1}>
              {shown ?? ""}
            </Text>
          </View>
        </View>
      ) : null}
      {children}
    </HeadingTrailContext.Provider>
  );
}

const stickyLabelStyles = defineThemedStyles({
  // zero-height sticky seat: the label floats over the page without taking
  // any layout space or moving what it echoes. it rides the top of the
  // scrollport and tucks a few root pixels under the office bar, so rounding
  // at any zoom cannot open a gap; the label's padding puts the text back
  seat: {
    position: "sticky",
    top: 0,
    height: 0,
    zIndex: 4,
    alignItems: "flex-start",
    pointerEvents: "none",
  },
  // the chrome echo: a small tab hanging from the bar, not a second heading.
  // square at the bar so it merges with it, rounded only where it ends
  label: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "100%",
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: "var(--chrome)",
    // short downward lift only: a wide blur would darken the bar above it and
    // break the merge the square top edge is for
    boxShadow: "0 2px 4px var(--panel-shadow)",
    transitionProperty: "transform, opacity",
    transitionDuration: "130ms",
    transitionTimingFunction: "ease-out",
    transform: [{ translateY: 0 }],
  },
  // tucks up under the bar and fades; the exit runs quicker than the entrance
  // because the next label waits for it. the opacity matters before the seat
  // sticks: a bare -100% still sits in view while the seat is in flow
  labelHidden: {
    opacity: 0,
    transform: [{ translateY: "-100%" }],
    transitionDuration: `${EXIT_MS}ms`,
    transitionTimingFunction: "ease-in",
  },
  text: {
    fontFamily: CHROME_FONT,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    color: "var(--text-secondary)",
    flexShrink: 1,
  },
});
