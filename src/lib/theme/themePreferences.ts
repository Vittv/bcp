import { Platform } from "react-native";
import { getLocalStorage } from "../storage";
import {
  DEFAULT_HEADING_FONT,
  DEFAULT_INTERFACE_FONT,
  DEFAULT_MINHEADING_FONT,
  DEFAULT_READING_FONT,
  DEFAULT_SUBHEADING_FONT,
} from "../typography/faces";
import {
  BASE_FONT_PX,
  DEFAULT_FONT_PX,
  fontPxToScale,
} from "../typography/sizes";
import { clampUiScale, DEFAULT_UI_SCALE, snapUiScale } from "../uiScale";
import { resolveStoredThemeFamily } from "./themeFamilyMigration";
import type { ThemeId } from "./themes";
import { DEFAULT_THEME } from "./themes";
import type { ResolvedTheme, ThemeMode } from "./tokens";

export const STORAGE_KEY_THEME = "bcp-theme-mode";
export const STORAGE_KEY_THEME_FAMILY = "bcp-theme-family";
export const STORAGE_KEY_THEME_FAMILY_MIGRATED = "bcp-theme-family-renamed";
export const STORAGE_KEY_FONT = "bcp-font-scale";
export const STORAGE_KEY_UI_SCALE = "bcp-ui-scale";
export const STORAGE_KEY_INTERFACE_FONT = "bcp-font-interface";
export const STORAGE_KEY_HEADING_FONT = "bcp-font-heading";
export const STORAGE_KEY_SUBHEADING_FONT = "bcp-font-subheading";
export const STORAGE_KEY_MINHEADING_FONT = "bcp-font-minheading";
export const STORAGE_KEY_READING_FONT = "bcp-font-reading";
export const STORAGE_KEY_ILLUMINATED_DROPCAPS = "bcp-illuminated-dropcaps";
export const STORAGE_KEY_ALL_CAPS = "bcp-all-caps";
// the retired single font-mode key, read once so an existing chrome-face
// choice carries over to the interface-font key
export const LEGACY_STORAGE_KEY_FONT_MODE = "bcp-font-mode";

export function getSystemTheme(): ResolvedTheme {
  if (Platform.OS !== "web") return "light";
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function webStorage(): Storage | null {
  if (Platform.OS !== "web") return null;
  return getLocalStorage();
}

export function loadThemeMode(): ThemeMode {
  const storage = webStorage();
  if (storage) {
    const v = storage.getItem(STORAGE_KEY_THEME);
    if (v === "light" || v === "dark" || v === "system") return v;
  }
  return "system";
}

export function loadFontScale(): number {
  const storage = webStorage();
  if (storage) {
    const v = storage.getItem(STORAGE_KEY_FONT);
    if (v) {
      const n = Number.parseFloat(v);
      // snap a stored value onto the ladder, so an arbitrary scale from an
      // older build still lands on a real size
      if (!Number.isNaN(n)) return fontPxToScale(n * BASE_FONT_PX);
    }
  }
  return fontPxToScale(DEFAULT_FONT_PX);
}

export function loadUiScale(): number {
  // CSS zoom has no native equivalent, so native keeps the original size
  if (Platform.OS !== "web") return DEFAULT_UI_SCALE;
  const storage = webStorage();
  if (storage) {
    const v = storage.getItem(STORAGE_KEY_UI_SCALE);
    if (v) {
      const n = Number.parseFloat(v);
      if (!Number.isNaN(n)) return snapUiScale(clampUiScale(n));
    }
  }
  // first run: the original size
  return DEFAULT_UI_SCALE;
}

export function persistThemeMode(mode: ThemeMode) {
  try {
    webStorage()?.setItem(STORAGE_KEY_THEME, mode);
  } catch {}
}

export function loadThemeFamily(): ThemeId {
  const storage = webStorage();
  if (!storage) return DEFAULT_THEME;
  const stored = storage.getItem(STORAGE_KEY_THEME_FAMILY);
  const migrated = storage.getItem(STORAGE_KEY_THEME_FAMILY_MIGRATED) === "1";
  const { id, rewrite } = resolveStoredThemeFamily(stored, migrated);
  if (rewrite) storage.setItem(STORAGE_KEY_THEME_FAMILY, id);
  if (!migrated) storage.setItem(STORAGE_KEY_THEME_FAMILY_MIGRATED, "1");
  return id;
}

export function persistThemeFamily(theme: ThemeId) {
  try {
    webStorage()?.setItem(STORAGE_KEY_THEME_FAMILY, theme);
    webStorage()?.setItem(STORAGE_KEY_THEME_FAMILY_MIGRATED, "1");
  } catch {}
}

export function persistFontScale(scale: number) {
  try {
    webStorage()?.setItem(STORAGE_KEY_FONT, String(scale));
  } catch {}
}

export function persistUiScale(scale: number) {
  try {
    webStorage()?.setItem(STORAGE_KEY_UI_SCALE, String(scale));
  } catch {}
}

export function persistFont(key: string, id: string) {
  try {
    webStorage()?.setItem(key, id);
  } catch {}
}

// a selection is stored as-is, so a system id keeps working across reloads.
// the resolver falls back to the role's default when the id no longer names a
// face, so a stale or hand-edited value cannot break rendering.
export function loadInterfaceFont(): string {
  const storage = webStorage();
  if (storage) {
    const stored = storage.getItem(STORAGE_KEY_INTERFACE_FONT);
    if (stored) return stored;
    // seed the interface-font key from the retired font-mode value, once
    const legacy = storage.getItem(LEGACY_STORAGE_KEY_FONT_MODE);
    if (legacy === "inter" || legacy === "system") {
      persistFont(STORAGE_KEY_INTERFACE_FONT, legacy);
      return legacy;
    }
  }
  return DEFAULT_INTERFACE_FONT;
}

export function loadReadingFont(): string {
  const stored = webStorage()?.getItem(STORAGE_KEY_READING_FONT);
  return stored && stored.length > 0 ? stored : DEFAULT_READING_FONT;
}

export function loadHeadingFont(): string {
  const stored = webStorage()?.getItem(STORAGE_KEY_HEADING_FONT);
  return stored && stored.length > 0 ? stored : DEFAULT_HEADING_FONT;
}

export function loadSubheadingFont(): string {
  const stored = webStorage()?.getItem(STORAGE_KEY_SUBHEADING_FONT);
  return stored && stored.length > 0 ? stored : DEFAULT_SUBHEADING_FONT;
}

export function loadMinheadingFont(): string {
  const stored = webStorage()?.getItem(STORAGE_KEY_MINHEADING_FONT);
  return stored && stored.length > 0 ? stored : DEFAULT_MINHEADING_FONT;
}

export function loadIlluminatedDropCaps(): boolean {
  const stored = webStorage()?.getItem(STORAGE_KEY_ILLUMINATED_DROPCAPS);
  if (stored === "0" || stored === "false") return false;
  if (stored === "1" || stored === "true") return true;
  return false;
}

export function loadAllCaps(): boolean {
  const stored = webStorage()?.getItem(STORAGE_KEY_ALL_CAPS);
  if (stored === "0" || stored === "false") return false;
  return true;
}

export function persistAllCaps(enabled: boolean) {
  try {
    webStorage()?.setItem(STORAGE_KEY_ALL_CAPS, enabled ? "1" : "0");
  } catch {}
}

export function persistIlluminatedDropCaps(enabled: boolean) {
  try {
    webStorage()?.setItem(
      STORAGE_KEY_ILLUMINATED_DROPCAPS,
      enabled ? "1" : "0",
    );
  } catch {}
}

export const STORAGE_KEY_REDUCED_MOTION = "bcp-reduced-motion";

/** the os-level motion preference, the default until the app overrides it. */
export function prefersReducedMotion(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function loadReducedMotion(): boolean {
  const stored = webStorage()?.getItem(STORAGE_KEY_REDUCED_MOTION);
  if (stored === "1") return true;
  if (stored === "0") return false;
  return prefersReducedMotion();
}

export function persistReducedMotion(enabled: boolean) {
  try {
    webStorage()?.setItem(STORAGE_KEY_REDUCED_MOTION, enabled ? "1" : "0");
  } catch {}
}
