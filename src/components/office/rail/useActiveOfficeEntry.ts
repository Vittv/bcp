import { useCallback, useEffect, useRef, useState } from "react";
import { pickActiveEntry } from "./railTracking";

const IS_WEB = typeof document !== "undefined";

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

  const pick = useCallback(() => {
    rafRef.current = 0;
    if (!IS_WEB || lockedRef.current || ids.length === 0) return;
    const positions: { id: string; top: number }[] = [];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) positions.push({ id, top: el.getBoundingClientRect().top });
    }
    const next = pickActiveEntry(positions, activeRef.current);
    if (next === activeRef.current) return;
    activeRef.current = next;
    setActiveId(next);
  }, [ids]);

  useEffect(() => {
    if (!IS_WEB || ids.length === 0) return;
    const onScroll = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(pick);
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
      let lastY = window.scrollY;
      const started = performance.now();

      const unlock = () => {
        lockedRef.current = false;
        window.removeEventListener("wheel", unlock);
        window.removeEventListener("touchmove", unlock);
        if (frame) window.cancelAnimationFrame(frame);
        pick();
      };
      // a reader taking over mid-scroll gets control back at once
      window.addEventListener("wheel", unlock, { passive: true, once: true });
      window.addEventListener("touchmove", unlock, {
        passive: true,
        once: true,
      });

      const tick = () => {
        const y = window.scrollY;
        still = Math.abs(y - lastY) < 0.5 ? still + 1 : 0;
        lastY = y;
        const target = document.getElementById(id);
        const targetTop = target?.getBoundingClientRect().top ?? 0;
        const settled = still >= 6 && Math.abs(targetTop) < 160;
        if (settled || performance.now() - started > 2000) {
          unlock();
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
