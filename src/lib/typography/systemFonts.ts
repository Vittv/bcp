import { Platform } from "react-native";
import { type FaceDef, systemFaceDef } from "./faces";

let cached: FaceDef[] | null = null;
let inflight: Promise<FaceDef[]> | null = null;

function uniqueFamilies(families: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const family of families) {
    const name = family.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

type LocalFontData = { family?: string };
type LocalFontWindow = Window & {
  queryLocalFonts?: () => Promise<LocalFontData[]>;
};

async function detectWeb(): Promise<FaceDef[]> {
  if (typeof window === "undefined") return [];
  // SAFETY: queryLocalFonts is a Chromium Local Font Access API missing from
  // the DOM lib; we only call it when it exists as a function.
  const win = window as LocalFontWindow;
  if (typeof win.queryLocalFonts !== "function") return [];
  try {
    const fonts = await win.queryLocalFonts();
    const families = uniqueFamilies(
      fonts.map((font) => (typeof font.family === "string" ? font.family : "")),
    );
    families.sort((a, b) => a.localeCompare(b));
    return families.map((family) => systemFaceDef(family));
  } catch {
    // permission denied or unsupported context
    return [];
  }
}

// detected installed fonts as face options. web uses the Local Font Access API
// when available; other platforms return none. the result is cached for the
// session.
export async function detectSystemFonts(): Promise<FaceDef[]> {
  if (cached) return cached;
  if (inflight) return inflight;
  inflight = (async () => {
    const faces = Platform.OS === "web" ? await detectWeb() : [];
    cached = faces;
    return faces;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

export function getCachedSystemFonts(): FaceDef[] {
  return cached ?? [];
}
