// the reading position as a tiny external store: the scroll handler writes it
// every frame and only the status bar subscribes, so scrolling never re-renders
// the office.
let progress = 0;
const listeners = new Set<() => void>();

export function setScrollProgress(pct: number) {
  if (pct === progress) return;
  progress = pct;
  for (const listener of listeners) listener();
}

export function getScrollProgress(): number {
  return progress;
}

export function subscribeScrollProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
