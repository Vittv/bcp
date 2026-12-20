// bring the reading column back to its head after a reset. the office scrolls
// inside a shell container, not the window, so ask the header to scroll into
// view and let the browser walk up to whichever ancestor actually scrolls.
export function scrollOfficeToTop() {
  if (typeof document === "undefined") return;
  document
    .getElementById("office-header")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}
