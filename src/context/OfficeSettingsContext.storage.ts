import type { CalendarEdition as BcpEdition } from "../lib/calendar/types";
import type { OfficeId } from "../lib/content/types";
import {
  applyCustomization,
  EMPTY_CUSTOMIZATION,
  type OfficeCustomization,
  type OfficeCustomizations,
  sanitizeCustomizations,
} from "../lib/office/customization";
import type { OfficeRite } from "../lib/office/types";
import {
  readStorageJson,
  readStorageString,
  writeStorageJson,
  writeStorageString,
} from "../lib/storage";

export type ToggleUpdate = boolean | ((prev: boolean) => boolean);

export const KEY_RUBRICS = "rubrics";
export const KEY_SPEAKERS = "speakers";
export const KEY_DEVOTIONS = "devotions";
export const KEY_SECTIONS = "sections";
export const KEY_RITE = "rite";
export const KEY_CUSTOMIZATIONS = "office:customizations:v1";
export const KEY_LECTIONARY_OVERRIDES = "lectionaryOverrides";
export const KEY_RESET_CHOICES_DAILY = "office:reset-choices-daily";
export const KEY_BCP1928_LECTIONARY = "bcp1928:lectionary";
export const KEY_LORDS_PRAYER = "lords-prayer-style";
export const DEFAULT_RESET_CHOICES_DAILY = true;

export type Bcp1928Lectionary = "1945" | "1928";
export const DEFAULT_BCP1928_LECTIONARY: Bcp1928Lectionary = "1945";

export type LordsPrayerStyle = "default" | "traditional" | "contemporary";
export const DEFAULT_LORDS_PRAYER: LordsPrayerStyle = "default";

// the printed book always carries rubrics and speakers, so a reader with no
// stored preference starts with both shown; an explicit off survives
export const DEFAULT_RUBRICS = true;
export const DEFAULT_SPEAKERS = true;
export const DEFAULT_DEVOTIONS = false;
export const DEFAULT_SECTIONS = true;
// the contemporary office is the default
export const DEFAULT_RITE: OfficeRite = "Two";
export type LectionaryOverrides = Partial<Record<BcpEdition, BcpEdition>>;

export function loadBoolean(key: string, fallback: boolean): boolean {
  const v = readStorageString(key);
  if (v === "true" || v === "false") return v === "true";
  return fallback;
}

export function persistBoolean(key: string, v: boolean): void {
  writeStorageString(key, String(v));
}

export function loadRite(): OfficeRite {
  const v = readStorageString(KEY_RITE);
  if (v === "One" || v === "Two") return v;
  return DEFAULT_RITE;
}

export function persistRite(v: OfficeRite): void {
  writeStorageString(KEY_RITE, v);
}

export function loadBcp1928Lectionary(): Bcp1928Lectionary {
  const v = readStorageString(KEY_BCP1928_LECTIONARY);
  if (v === "1945" || v === "1928") return v;
  return DEFAULT_BCP1928_LECTIONARY;
}

export function persistBcp1928Lectionary(v: Bcp1928Lectionary): void {
  writeStorageString(KEY_BCP1928_LECTIONARY, v);
}

export function loadLordsPrayerStyle(): LordsPrayerStyle {
  const v = readStorageString(KEY_LORDS_PRAYER);
  if (v === "default" || v === "traditional" || v === "contemporary") return v;
  return DEFAULT_LORDS_PRAYER;
}

export function persistLordsPrayerStyle(v: LordsPrayerStyle): void {
  writeStorageString(KEY_LORDS_PRAYER, v);
}

const EDITIONS = new Set(["1979", "1928", "1662", "1962", "1662ie"]);

function isEdition(value: string): value is BcpEdition {
  return EDITIONS.has(value);
}

export function loadLectionaryOverrides(): LectionaryOverrides {
  const raw = readStorageJson<Partial<Record<string, string>>>(
    KEY_LECTIONARY_OVERRIDES,
  );
  if (!raw || typeof raw !== "object") return {};
  const out: LectionaryOverrides = {};
  for (const [k, v] of Object.entries(raw)) {
    if (isEdition(k) && typeof v === "string" && isEdition(v) && k !== v) {
      out[k] = v;
    }
  }
  return out;
}

export function persistLectionaryOverrides(v: LectionaryOverrides): void {
  writeStorageJson(KEY_LECTIONARY_OVERRIDES, v);
}

export function lectionaryForEdition(
  overrides: LectionaryOverrides,
  edition: BcpEdition,
): BcpEdition {
  return overrides[edition] ?? edition;
}

type CalendarDay = { year: number; month: number; day: number };
type StoredCustomizations =
  | OfficeCustomizations
  | { savedDay?: CalendarDay; data?: OfficeCustomizations };

function localDay(): CalendarDay {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

function sameDay(a: CalendarDay, b: CalendarDay): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

export function loadCustomizations(): OfficeCustomizations {
  const raw = readStorageJson<StoredCustomizations>(KEY_CUSTOMIZATIONS);
  if (raw == null || typeof raw !== "object") return {};
  if ("savedDay" in raw || "data" in raw) {
    // SAFETY: storage payload is untrusted; savedDay/data are narrowed below
    const rec = raw as { savedDay?: unknown; data?: unknown };
    const resetDaily = loadBoolean(
      KEY_RESET_CHOICES_DAILY,
      DEFAULT_RESET_CHOICES_DAILY,
    );
    // SAFETY: date fields are untrusted; numeric fields are checked below
    const day = (rec.savedDay ?? null) as {
      year?: unknown;
      month?: unknown;
      day?: unknown;
    } | null;
    const savedDay =
      day &&
      typeof day.year === "number" &&
      typeof day.month === "number" &&
      typeof day.day === "number"
        ? { year: day.year, month: day.month, day: day.day }
        : null;
    if (resetDaily && (!savedDay || !sameDay(savedDay, localDay()))) return {};
    const data = rec.data;
    if (data && typeof data === "object") {
      // SAFETY: sanitizeCustomizations validates and drops invalid entries
      return sanitizeCustomizations(data as OfficeCustomizations);
    }
    return {};
  }
  // legacy/timestamped shape: treat as stale so old sticky picks reset
  const resetDaily = loadBoolean(
    KEY_RESET_CHOICES_DAILY,
    DEFAULT_RESET_CHOICES_DAILY,
  );
  if (!resetDaily) {
    // SAFETY: sanitizeCustomizations validates and drops invalid entries
    return sanitizeCustomizations(raw as OfficeCustomizations);
  }
  return {};
}

export function persistCustomizations(v: OfficeCustomizations): void {
  writeStorageJson(KEY_CUSTOMIZATIONS, { savedDay: localDay(), data: v });
}

export function customizationFor(
  customizations: OfficeCustomizations,
  officeId: OfficeId,
): OfficeCustomization {
  return customizations[officeId] ?? EMPTY_CUSTOMIZATION;
}

export function applyOfficeChoice(
  prev: OfficeCustomizations,
  officeId: OfficeId,
  patch: Partial<OfficeCustomization>,
): OfficeCustomizations {
  const clean = applyCustomization(prev[officeId], patch);
  const next = { ...prev };
  if (Object.keys(clean).length === 0) {
    delete next[officeId];
  } else {
    next[officeId] = clean;
  }
  return next;
}

export function removeOfficeCustomization(
  prev: OfficeCustomizations,
  officeId: OfficeId,
): OfficeCustomizations | null {
  if (!(officeId in prev)) return null;
  const next = { ...prev };
  delete next[officeId];
  return next;
}
