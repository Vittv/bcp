import type { SettingsSectionId } from "../../lib/settings";

// the section the user last opened, so a bare reopen lands there instead of
// the first category. session-only: it lives and dies with the tab, no device
// preference to keep
const LAST_SECTION_KEY = "bcp-settings-section";

export function loadLastSection(): string | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    return sessionStorage.getItem(LAST_SECTION_KEY);
  } catch {
    return null;
  }
}

export function persistLastSection(id: SettingsSectionId) {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(LAST_SECTION_KEY, id);
  } catch {}
}
