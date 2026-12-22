import type { OfficeId } from "../content/types";

// a reader's inline choices for one office. every slot is optional: a missing
// key means "follow the printed default for this date", which is why the
// computed canticle table is never written back to storage. `null` is an
// explicit "None" for a canticle slot and must survive a reload.
export type OfficeCustomization = {
  /** the opening sentence text, or "all" for the old full list */
  opening?: string;
  invitatory?: "venite" | "jubilate" | "pascha";
  psalmCycle?: "office" | "psalter30";
  /** the one psalm kept in a morning or evening office; a missing key keeps all */
  psalmChoice?: string;
  canticle1?: number | null;
  canticle2?: number | null;
  suffrages?: "a" | "b";
  /** the absolution's person: the deacon/lay "us" form is the default */
  absolution?: "us" | "you";
  /** hides the confession's opening exhortation; a missing key keeps it */
  confessionLength?: "short" | "long";
  /** the reading positions a morning or evening office keeps: sorted
   * digits ("13" keeps the First Lesson and the Gospel). a missing key
   * keeps every reading the day provides */
  readings?: string;
  /** the psalm, reading and collect menus of noonday and compline; a stored
   * id names one of the office's printed alternatives */
  psalmMenu?: string;
  readingMenu?: string;
  collectMenu?: string;
  /** the mission prayer kept in a morning or evening office */
  missionMenu?: string;
  /** the closing blessing kept in a morning or evening office */
  blessingMenu?: string;
  /** an optional added prayer kept in compline */
  addedPrayerMenu?: string;
};

export type OfficeCustomizations = Partial<
  Record<OfficeId, OfficeCustomization>
>;

export const EMPTY_CUSTOMIZATION: OfficeCustomization = {};

// the shape JSON.parse can hand back. storage is decoded here once, before
// anything else in the app sees it.
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

// the office numbers its daily canticles 1-21
const FIRST_CANTICLE = 1;
const LAST_CANTICLE = 21;

const CUSTOMIZATION_KEYS: readonly (keyof OfficeCustomization)[] = [
  "opening",
  "invitatory",
  "psalmCycle",
  "psalmChoice",
  "canticle1",
  "canticle2",
  "suffrages",
  "absolution",
  "confessionLength",
  "readings",
  "psalmMenu",
  "readingMenu",
  "collectMenu",
  "missionMenu",
  "blessingMenu",
  "addedPrayerMenu",
];

function isRecord(value: JsonValue): value is { [key: string]: JsonValue } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function canticleSlot(value: JsonValue | undefined): number | null | undefined {
  if (value === null) return null;
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= FIRST_CANTICLE &&
    value <= LAST_CANTICLE
  ) {
    return value;
  }
  return undefined;
}

function invitatoryOf(
  value: JsonValue | undefined,
): OfficeCustomization["invitatory"] {
  switch (value) {
    case "venite":
    case "jubilate":
    case "pascha":
      return value;
    default:
      return undefined;
  }
}

function psalmCycleOf(
  value: JsonValue | undefined,
): OfficeCustomization["psalmCycle"] {
  switch (value) {
    case "office":
    case "psalter30":
      return value;
    default:
      return undefined;
  }
}

function suffragesOf(
  value: JsonValue | undefined,
): OfficeCustomization["suffrages"] {
  switch (value) {
    case "a":
    case "b":
      return value;
    default:
      return undefined;
  }
}

function absolutionOf(
  value: JsonValue | undefined,
): OfficeCustomization["absolution"] {
  switch (value) {
    case "us":
    case "you":
      return value;
    default:
      return undefined;
  }
}

function confessionLengthOf(
  value: JsonValue | undefined,
): OfficeCustomization["confessionLength"] {
  switch (value) {
    case "short":
    case "long":
      return value;
    default:
      return undefined;
  }
}

// kept reading positions, in print order. one to three distinct digits
// from 1 to 3, sorted
function readingsOf(
  value: JsonValue | undefined,
): OfficeCustomization["readings"] {
  if (typeof value !== "string" || !/^[123]{1,3}$/.test(value)) {
    return undefined;
  }
  const digits = [...value];
  if (new Set(digits).size !== digits.length) return undefined;
  if ([...digits].some((d, i) => i > 0 && d <= digits[i - 1])) {
    return undefined;
  }
  return value;
}

// accept only the shapes the composer understands. a stale or hand-edited
// storage entry degrades to the printed default rather than breaking the
// office.
export function sanitizeCustomization(raw: JsonValue): OfficeCustomization {
  if (!isRecord(raw)) return {};
  const out: OfficeCustomization = {};
  if (typeof raw.opening === "string" && raw.opening.length > 0) {
    out.opening = raw.opening;
  }
  const invitatory = invitatoryOf(raw.invitatory);
  if (invitatory) out.invitatory = invitatory;
  if (raw.pascha === true && !out.invitatory) {
    out.invitatory = "pascha";
  }
  const psalmCycle = psalmCycleOf(raw.psalmCycle);
  if (psalmCycle) out.psalmCycle = psalmCycle;
  // a stale psalm id degrades to the whole appointed set
  if (typeof raw.psalmChoice === "string" && raw.psalmChoice.length > 0) {
    out.psalmChoice = raw.psalmChoice;
  }
  const one = canticleSlot(raw.canticle1);
  if (one !== undefined) out.canticle1 = one;
  const two = canticleSlot(raw.canticle2);
  if (two !== undefined) out.canticle2 = two;
  const suffrages = suffragesOf(raw.suffrages);
  if (suffrages) out.suffrages = suffrages;
  const absolution = absolutionOf(raw.absolution);
  if (absolution) out.absolution = absolution;
  const confessionLength = confessionLengthOf(raw.confessionLength);
  if (confessionLength) out.confessionLength = confessionLength;
  const readings = readingsOf(raw.readings);
  if (readings) out.readings = readings;
  // menu ids are strings the composer checks against the printed options; a
  // stale id degrades to the suggestion rather than breaking the office
  if (typeof raw.psalmMenu === "string" && raw.psalmMenu.length > 0) {
    out.psalmMenu = raw.psalmMenu;
  }
  if (typeof raw.readingMenu === "string" && raw.readingMenu.length > 0) {
    out.readingMenu = raw.readingMenu;
  }
  if (typeof raw.collectMenu === "string" && raw.collectMenu.length > 0) {
    out.collectMenu = raw.collectMenu;
  }
  if (typeof raw.missionMenu === "string" && raw.missionMenu.length > 0) {
    out.missionMenu = raw.missionMenu;
  }
  if (typeof raw.blessingMenu === "string" && raw.blessingMenu.length > 0) {
    out.blessingMenu = raw.blessingMenu;
  }
  if (
    typeof raw.addedPrayerMenu === "string" &&
    raw.addedPrayerMenu.length > 0
  ) {
    out.addedPrayerMenu = raw.addedPrayerMenu;
  }
  return out;
}

export function sanitizeCustomizations(raw: JsonValue): OfficeCustomizations {
  if (!isRecord(raw)) return {};
  const out: OfficeCustomizations = {};
  for (const [id, value] of Object.entries(raw)) {
    const clean = sanitizeCustomization(value);
    if (Object.keys(clean).length > 0) {
      // SAFETY: every key in storage was written from an OfficeId by this app
      out[id as OfficeId] = clean;
    }
  }
  return out;
}

function setChoice<K extends keyof OfficeCustomization>(
  target: OfficeCustomization,
  key: K,
  value: OfficeCustomization[K] | undefined,
): void {
  if (value === undefined) {
    delete target[key];
  } else {
    target[key] = value;
  }
}

// apply a patch, letting `undefined` remove a slot so it follows the default
// again. the patch is already typed, so this only merges it.
export function applyCustomization(
  current: OfficeCustomization | undefined,
  patch: Partial<OfficeCustomization>,
): OfficeCustomization {
  const next: OfficeCustomization = { ...current };
  for (const key of CUSTOMIZATION_KEYS) {
    if (Object.hasOwn(patch, key)) setChoice(next, key, patch[key]);
  }
  return next;
}
