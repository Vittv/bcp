// the rail's open state survives reloads; null means the reader never chose,
// so the page falls back to its own default (open on desktop, closed on
// mobile). the key is versioned so state from the pre-rail experiments
// cannot hide the rail on first run.
const STORAGE_KEY = "bcp:office-rail:v2";

const IS_WEB = typeof window !== "undefined";

export function readRailOpen(): boolean | null {
  if (!IS_WEB) return null;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === null ? null : value === "1";
  } catch {
    return null;
  }
}

export function writeRailOpen(open: boolean): void {
  if (!IS_WEB) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, open ? "1" : "0");
  } catch {
    // storage may be unavailable (private mode); the rail still works in session
  }
}
