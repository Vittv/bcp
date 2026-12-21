import { useCallback, useEffect, useRef, useState } from "react";
import { pickActiveEntry, READING_LINE } from "./railTracking";

const IS_WEB = typeof document !== "undefined";

// whether the scroller holding an entry sits at its end. the last TOC row can
// be too short to ever cross the reading line, so the bottom of the page is
// what marks it active.
function atScrollEnd(id: string | undefined): boolean {
  if (!IS_WEB || !id) return false;
  const el = document.getElementById(id);
  let node = el?.parentElement ?? null;
  while (node) {
    const overflow = window.getComputedStyle(node).overflowY;
    if (
      (overflow === "auto" || overflow === "scroll") &&
      node.scrollHeight > node.clientHeight
    ) {
      return node.scrollTop + node.clientHeight >= node.scrollHeight - 2;
    }
    node = node.parentElement;
  }
  const root = document.documentElement;
  return (
    root.scrollHeight > root.clientHeight &&
    root.scrollTop + root.clientHeight >= root.scrollHeight - 2
  );
}

/**
 * Tracks the entry being read: the last entry whose top crossed the reading
 * line wins, clamped to the first entry at the top of the document. A jump
 * locks the marker to its target until the scroll settles.
 */
export function useActiveOfficeEntry(ids: readonly string[]) {
  const [activeId, setActiveId] = useState<string | null>(ids[0] ?? null);
  const activeRef = useRef<string | null>(ids[0] ?? null);
  const lockedRef = useRef(false);
  const rafRef = useRef(0);
  const settleTimer = useRef(0);
  // the page position a jump landed on, measured on the target itself: the
  // marker stays on the clicked entry until that target moves, so rail
  // scrolls and layout shifts cannot hand it to a neighbor. window.scrollY is
  // useless here because the office scrolls inside its own container.
  const stickyRef = useRef<number | null>(null);

  const pick = useCallback(() => {
    rafRef.current = 0;
    if (!IS_WEB || lockedRef.current || ids.length === 0) return;
    if (stickyRef.current !== null) {
      const el = activeRef.current
        ? document.getElementById(activeRef.current)
        : null;
      const top = el?.getBoundingClientRect().top;
      // a generous dead zone: the smooth scroll's tail can move the target a
      // few pixels after the jump reports settled, and that must not clear it
      if (top !== undefined && Math.abs(top - stickyRef.current) < 12) return;
      stickyRef.current = null;
    }
    const positions: { id: string; top: number }[] = [];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) positions.push({ id, top: el.getBoundingClientRect().top });
    }
    const next = pickActiveEntry(
      positions,
      activeRef.current,
      READING_LINE,
      atScrollEnd(ids[ids.length - 1]),
    );
    if (next === activeRef.current) return;
    activeRef.current = next;
    setActiveId(next);
  }, [ids]);

  useEffect(() => {
    if (!IS_WEB || ids.length === 0) return;
    const onScroll = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        // around a TOC click, wait for the gesture to end so the
        // smooth-scroll tail cannot flip the marker; ordinary reading
        // scrolls update on the very next frame
        if (lockedRef.current || stickyRef.current !== null) {
          window.clearTimeout(settleTimer.current);
          settleTimer.current = window.setTimeout(pick, 100);
        } else {
          pick();
        }
      });
    };
    // capture phase so inner scroll containers also trigger updates
    window.addEventListener("scroll", onScroll, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", onScroll);
    pick();
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.clearTimeout(settleTimer.current);
      rafRef.current = 0;
    };
  }, [ids, pick]);

  const jumpTo = useCallback(
    (id: string) => {
      if (!IS_WEB) return;
      const el = document.getElementById(id);
      if (!el) return;
      lockedRef.current = true;
      activeRef.current = id;
      setActiveId(id);
      el.scrollIntoView({ behavior: "smooth", block: "start" });

      let frame = 0;
      let still = 0;
      let lastTop =
        document.getElementById(id)?.getBoundingClientRect().top ?? 0;
      const started = performance.now();

      const unlock = (repick: boolean) => {
        lockedRef.current = false;
        window.removeEventListener("wheel", takeOver);
        window.removeEventListener("touchmove", takeOver);
        if (frame) window.cancelAnimationFrame(frame);
        // a reader taking over mid-scroll gets control back at once; a
        // natural settle keeps the clicked entry, since re-picking can hand
        // the marker to a short neighbor just because it crossed the line
        if (repick) {
          stickyRef.current = null;
          pick();
        } else {
          // measure the target, not the window: the marker holds until the
          // reader moves the section itself
          const target = document.getElementById(id);
          stickyRef.current = target?.getBoundingClientRect().top ?? null;
        }
      };
      // a reader taking over releases the lock but keeps the marker where it
      // is: re-picking mid-scroll would hand it to a neighbor and back
      const takeOver = () => unlock(false);
      window.addEventListener("wheel", takeOver, { passive: true, once: true });
      window.addEventListener("touchmove", takeOver, {
        passive: true,
        once: true,
      });

      const tick = () => {
        const target = document.getElementById(id);
        const targetTop = target?.getBoundingClientRect().top ?? 0;
        // the section's own motion is the scroll signal; the window may not
        // be the scroller at all
        still = Math.abs(targetTop - lastTop) < 0.5 ? still + 1 : 0;
        lastTop = targetTop;
        // wait for the target itself to reach the line: a still frame in the
        // easing tail is not arrival, and unlocking there lets the marker
        // jump to the previous section and back
        const settled = still >= 6 && Math.abs(targetTop) <= 2;
        if (settled || performance.now() - started > 2000) {
          unlock(false);
          return;
        }
        frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
    },
    [pick],
  );

  return { activeId, jumpTo };
}
