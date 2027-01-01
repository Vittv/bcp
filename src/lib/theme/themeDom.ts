import { Platform } from "react-native";
import {
  DEFAULT_HEADING_FONT,
  DEFAULT_INTERFACE_FONT,
  DEFAULT_MINHEADING_FONT,
  DEFAULT_READING_FONT,
  DEFAULT_SUBHEADING_FONT,
  FACES,
  type FaceDef,
  type FaceRole,
  faceById,
  faceHasRole,
  faceStack,
  headingStack,
  isSystemFontId,
  readingStack,
} from "../typography/faces";
import {
  ensureFace,
  ensureHeadingFace,
  ensureReadingFace,
} from "../typography/loader";
import type { ResolvedTheme, ThemeTokens } from "./tokens";
import { tokenVars } from "./tokens";

// the palette last painted on the root, so a swap can be told from the first
// paint: changing tokens while transitions are live would fade every color at
// once, and a theme change should land instantly
let paintedPalette: string | null = null;
let pendingSuppressions = 0;

function paletteKey(tokens: ThemeTokens, resolved: ResolvedTheme) {
  const vars = Object.entries(tokenVars(tokens))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  return `${resolved};${vars}`;
}

// hold transitions off until the new palette has painted, so the swap is
// instant; hover and animation transitions resume right after
function suppressTransitions() {
  const root = document.documentElement;
  root.dataset.themeSwap = "true";
  pendingSuppressions += 1;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      pendingSuppressions -= 1;
      if (pendingSuppressions === 0) delete root.dataset.themeSwap;
    });
  });
}

// paint the current theme into the document. every token becomes a css
// custom property on the root (--bg, --text-secondary, ...), so component
// styles that write var(--token) and the chrome-only rules below all resolve
// against the same vocabulary, and the tokens object stays the single source
// of truth for a theme.
export function applyTokens(tokens: ThemeTokens, resolved: ResolvedTheme) {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  const palette = paletteKey(tokens, resolved);
  if (paintedPalette !== null && paintedPalette !== palette) {
    suppressTransitions();
  }
  paintedPalette = palette;
  const r = document.documentElement.style;
  for (const [name, value] of Object.entries(tokenVars(tokens))) {
    r.setProperty(name, value);
  }
  // trust the color-scheme for native chrome we do not paint: the wco
  // window-controls overlay glyphs, scrollbars, and form controls. without
  // it chromium keeps the overlay light even while the app runs dark
  r.setProperty("color-scheme", resolved === "dark" ? "dark" : "light");

  // drive the installed pwa's window chrome from the app palette instead of
  // the static light value in public/index.html. chromium re-reads this meta
  // at runtime and repaints the app window title bar
  const themeMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][id="theme-color"]',
  );
  if (themeMeta) themeMeta.content = tokens.chrome;

  const id = "scrollbar-style";
  // SAFETY: we only create <style> elements with this id in applyTokens.
  let el = document.getElementById(id) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement("style");
    el.id = id;
    document.head.appendChild(el);
  }
  // the chrome rules read --vars off the root rather than interpolating a
  // color, so the injected stylesheet and the theme can never drift
  el.textContent = `
    /* a palette swap lands instantly: transitions stay for hover and
       animations, never for a wholesale theme change */
    html[data-theme-swap] *,
    html[data-theme-swap] *::before,
    html[data-theme-swap] *::after {
      transition: none !important;
    }
    * { scrollbar-width: thin; scrollbar-color: var(--scrollbar) transparent; }
    /* webkitgtk smooths subpixel fonts poorly; force grayscale antialiasing */
    html, body {
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
    }
    *::-webkit-scrollbar { width: 4px; height: 4px; }
    *::-webkit-scrollbar-track { background: transparent; }
    *::-webkit-scrollbar-thumb { background: var(--scrollbar); border-radius: 4px; }
    *::-webkit-scrollbar-thumb:hover { background: var(--text-secondary); }
    ::selection { background: color-mix(in srgb, var(--accent) 35%, transparent); color: var(--text); }
    /* links read as links by default; the underline clears on hover so the
       two states stay distinct without losing the resting affordance */
    a[data-external-link] { text-decoration-line: underline; }
    a[data-external-link]:hover { text-decoration-line: none; }
    /* the Ko-fi row is inline-flex, so its text is a flex item and does not
       inherit the anchor's decoration; give that span its own pair of rules */
    a[data-external-link] [data-external-text] { text-decoration-line: underline; }
    a[data-external-link]:hover [data-external-text] { text-decoration-line: none; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    [data-picker-search]:focus-visible { outline: none; }
    /* the settings search lights up as one block: the focusing input pulls
       the accent ring around the whole pill (mag glass, field, clear), like
       the desktop chat's search, instead of ringing the input in isolation */
    [data-settings-search]:focus-within {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }
    [data-settings-search] :focus-visible { outline: none; }
    /* installed pwa in window-controls-overlay: the top bar becomes the
       draggable titlebar, padded clear of the overlaid window buttons.
       env() is only defined while the overlay is genuinely active, so every
       declaration carries a no-overlay fallback and nothing shifts in a
       plain tab or non-wco pwa */
    [data-bcp-wco] {
      -webkit-app-region: drag;
      app-region: drag;
      height: env(titlebar-area-height, 40px) !important;
      padding-left: calc(env(titlebar-area-x, 0px) + 12px) !important;
      padding-right: calc(100% - env(titlebar-area-width) + 12px) !important;
    }
    [data-bcp-wco] [data-wco-no-drag] {
      -webkit-app-region: no-drag;
      app-region: no-drag;
    }
    /* the slider drags horizontally: the nib overhangs the thin track, so the
       hit layer owns the horizontal-resize cursor for the whole control */
    [data-bcp-slider] { cursor: ew-resize; }
    /* one snappy entrance for menus and the sidebar edition list; the
       reduced-motion gate above turns these off with everything else */
    @keyframes bcp-fade-in { from { opacity: 0; } to { opacity: 1; } }
    @keyframes bcp-menu-in {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes bcp-menu-in-up {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes bcp-edition-list-in {
      from { opacity: 0; max-height: 0; }
      to { opacity: 1; max-height: 200px; }
    }
    [data-bcp-menu] {
      animation: bcp-menu-in 140ms cubic-bezier(0.22, 1, 0.36, 1);
      transform-origin: top center;
    }
    [data-bcp-menu][data-bcp-menu-up] {
      animation-name: bcp-menu-in-up;
      transform-origin: bottom center;
    }
    [data-bcp-edition-list] {
      overflow: hidden;
      animation: bcp-edition-list-in 160ms cubic-bezier(0.2, 0, 0, 1);
    }
    [data-bcp-edition-backdrop] { animation: bcp-fade-in 120ms ease-out; }
    /* the size readout pops when its value changes, so the number carries
       the feedback instead of the text reflowing mid-read */
    @keyframes bcp-size-bump {
      0% { transform: scale(1); }
      40% { transform: scale(1.18); }
      100% { transform: scale(1); }
    }
    [data-bcp-size-bump] {
      display: inline-block;
      animation: bcp-size-bump 160ms ease-out;
    }
    /* tooltips wait before showing so passing hovers don't flash them, then
       fade in; hiding is immediate on mouse-out. width: max-content keeps a
       tooltip as wide as its text even when its trigger is a tiny button
       (absolute shrink-to-fit would otherwise cap it at the button's width) */
    /* a bar dropdown menu sizes to its longest row, not to the chip it hangs
       from: absolute shrink-to-fit would otherwise cap it at the chip width */
    [data-bcp-menu] {
      width: max-content;
      max-width: min(320px, 90vw);
    }
    [data-bcp-tooltip] {
      width: max-content;
      max-width: min(360px, 80vw);
      opacity: 0;
      transition: opacity 120ms ease-out;
      transition-delay: 0ms;
    }
    [data-bcp-tooltip][data-visible="true"] {
      opacity: 1;
      transition-delay: 500ms;
    }
    /* the desktop sidebar keeps its width and slides out by exactly its own
       clamped width, so the reading column expands without reflowing the nav */
    [data-bcp-sidebar-pane] {
      visibility: visible;
      transition:
        margin-left 180ms cubic-bezier(0.32, 0.72, 0, 1),
        visibility 0s;
    }
    [data-bcp-sidebar-pane][data-bcp-sidebar-hidden] {
      margin-left: calc(-1 * clamp(200px, 25%, 340px));
      pointer-events: none;
      visibility: hidden;
      transition:
        margin-left 180ms cubic-bezier(0.32, 0.72, 0, 1),
        visibility 0s 180ms;
    }
  `;
}

// honor the motion preference for every css animation and transition the app
// adds, so later animation work cannot forget it
export function applyReducedMotion(enabled: boolean) {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  document.documentElement.dataset.reducedMotion = enabled ? "true" : "false";
  const id = "reduced-motion-style";
  // SAFETY: only this function creates a <style> element with this id.
  let el = document.getElementById(id) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement("style");
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = `
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        animation-delay: 0s !important;
        transition-duration: 0.01ms !important;
        transition-delay: 0s !important;
        scroll-behavior: auto !important;
      }
    }
    html[data-reduced-motion="true"] *,
    html[data-reduced-motion="true"] *::before,
    html[data-reduced-motion="true"] *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
        animation-delay: 0s !important;
      transition-duration: 0.01ms !important;
        transition-delay: 0s !important;
      scroll-behavior: auto !important;
    }
  `;
}

// resolve a face id against the bundled registry, keeping the role honest: a
// reading face selected as the interface falls back rather than silently
// changing what the chrome face means
function resolveFace(id: string, role: FaceRole, fallback: FaceDef): FaceDef {
  const base = faceById(id);
  if (base && faceHasRole(base, role)) return base;
  return fallback;
}

// the font vars a style may reference: the interface face, the heading face, the
// subheading face, and the reading face's three registers, each a full font-family
// stack. one source for both the css custom properties (applyFonts) and the js
// resolver, so the two cannot drift.
export function fontVarsFor(
  interfaceFont: string,
  headingFont: string,
  subheadingFont: string,
  minheadingFont: string,
  readingFont: string,
): Record<string, string> {
  const iface = resolveFace(
    interfaceFont,
    "interface",
    FACES[DEFAULT_INTERFACE_FONT],
  );
  const heading = resolveFace(
    headingFont,
    "heading",
    FACES[DEFAULT_HEADING_FONT],
  );
  const subheading = resolveFace(
    subheadingFont,
    "subheading",
    FACES[DEFAULT_SUBHEADING_FONT],
  );
  const minheading = resolveFace(
    minheadingFont,
    "minheading",
    FACES[DEFAULT_MINHEADING_FONT],
  );
  const reading = resolveFace(
    readingFont,
    "reading",
    FACES[DEFAULT_READING_FONT],
  );
  // system-installed fonts have no bundled alias/size-adjust registration, so
  // reference the real family name directly.
  const readingFace = (register: "body" | "semibold" | "italic") =>
    isSystemFontId(reading.id)
      ? faceStack(reading, register)
      : readingStack(reading, register);
  return {
    "--chrome-font": faceStack(iface, "body"),
    "--heading-font": isSystemFontId(heading.id)
      ? faceStack(heading, "body")
      : headingStack(heading, "body"),
    "--subheading-font": faceStack(subheading, "semibold"),
    "--minheading-font": faceStack(minheading, "semibold"),
    "--reading-font": readingFace("body"),
    "--reading-font-semibold": readingFace("semibold"),
    "--reading-font-italic": readingFace("italic"),
  };
}

// paint the font vars on the root and register the injected faces: the bundled
// interface face, the heading and subheading faces, and the reading face under
// its scaled alias. useFonts registers the same files at startup but declares no
// weight, so a variable heading face is registered here too to expose its weight
// axis.
export function applyFonts(
  interfaceFont: string,
  headingFont: string,
  subheadingFont: string,
  minheadingFont: string,
  readingFont: string,
) {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  const iface = resolveFace(
    interfaceFont,
    "interface",
    FACES[DEFAULT_INTERFACE_FONT],
  );
  if (!iface.system) ensureFace(iface);
  const heading = resolveFace(
    headingFont,
    "heading",
    FACES[DEFAULT_HEADING_FONT],
  );
  if (!heading.system) ensureHeadingFace(heading);
  const subheading = resolveFace(
    subheadingFont,
    "subheading",
    FACES[DEFAULT_SUBHEADING_FONT],
  );
  if (!subheading.system) ensureFace(subheading);
  const minheading = resolveFace(
    minheadingFont,
    "minheading",
    FACES[DEFAULT_MINHEADING_FONT],
  );
  if (!minheading.system) ensureFace(minheading);
  const reading = resolveFace(
    readingFont,
    "reading",
    FACES[DEFAULT_READING_FONT],
  );
  if (!reading.system) ensureReadingFace(reading);
  const r = document.documentElement.style;
  for (const [name, value] of Object.entries(
    fontVarsFor(
      interfaceFont,
      headingFont,
      subheadingFont,
      minheadingFont,
      readingFont,
    ),
  )) {
    r.setProperty(name, value);
  }
}
