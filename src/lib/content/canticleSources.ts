import type { CalendarEdition } from "../calendar/types";
import { kebabCase } from "../kebabCase";
import { canticleSource as bcp1662Canticles } from "./bcp1662/canticleSource";
import { canticleSource as bcp1662ieCanticles } from "./bcp1662ie/canticleSource";
import { canticleSource as bcp1928Canticles } from "./bcp1928/canticleSource";
import { canticleSource as bcp1962Canticles } from "./bcp1962/canticleSource";
import { canticleSource as bcp1979Canticles } from "./bcp1979/canticleSource";
import type { CanticleSource } from "./canticle";

// one source per edition, imported as leaves so this registry never closes a
// cycle through an edition root.
const SOURCES: Record<CalendarEdition, CanticleSource> = {
  "1979": bcp1979Canticles,
  "1928": bcp1928Canticles,
  "1662": bcp1662Canticles,
  "1662ie": bcp1662ieCanticles,
  "1962": bcp1962Canticles,
};

export function canticleSourceFor(edition: CalendarEdition): CanticleSource {
  return SOURCES[edition];
}

const CANTICLE_1979_CONCEPT: Record<string, string> = {
  "1": "benedicite-omnia-opera",
  "2": "benedictus-es",
  "3": "magnificat",
  "4": "benedictus",
  "5": "nunc-dimittis",
  "6": "gloria-in-excelsis",
  "7": "te-deum",
  "8": "cantemus-domino",
  "9": "ecce-deus",
  "10": "quaerite-dominum",
  "11": "surge-illuminare",
  "12": "benedicite-omnia-opera",
  "13": "benedictus-es",
  "14": "kyrie-pantokrator",
  "15": "magnificat",
  "16": "benedictus",
  "17": "nunc-dimittis",
  "18": "dignus-es",
  "19": "magna-et-mirabilia",
  "20": "gloria-in-excelsis",
  "21": "te-deum",
};

function normalizeCanticleKey(key: string): string {
  return key.trim().toLowerCase().replace(/_/g, "-");
}

function canticleConcept(key: string, title?: string): string {
  if (CANTICLE_1979_CONCEPT[key]) return CANTICLE_1979_CONCEPT[key];
  const norm = normalizeCanticleKey(key);
  const aliases: Record<string, string> = {
    "te-deum": "te-deum",
    benedicite: "benedicite-omnia-opera",
    "benedictus-es": "benedictus-es",
    benedictus: "benedictus",
    jubilate: "jubilate",
    magnificat: "magnificat",
    "cantate-domino": "cantate-domino",
    "nunc-dimittis": "nunc-dimittis",
    "deus-misereatur": "deus-misereatur",
    "gloria-in-excelsis": "gloria-in-excelsis",
    "cantemus-domino": "cantemus-domino",
  };
  if (aliases[norm]) return aliases[norm];
  const t = (title ?? "").toLowerCase();
  if (t.includes("te deum") || t.includes("we praise thee")) return "te-deum";
  if (t.includes("benedicite")) return "benedicite-omnia-opera";
  if (t.includes("benedictus es")) return "benedictus-es";
  if (t.includes("magnificat") || t.includes("song of mary"))
    return "magnificat";
  if (t.includes("nunc dimittis") || t.includes("song of simeon"))
    return "nunc-dimittis";
  if (t.includes("benedictus") || t.includes("song of zechariah"))
    return "benedictus";
  if (t.includes("jubilate")) return "jubilate";
  if (t.includes("cantate")) return "cantate-domino";
  if (t.includes("deus misereatur")) return "deus-misereatur";
  return norm;
}

export function resolveCanticleKeyForEdition(
  edition: CalendarEdition,
  key: string | null | undefined,
): string | undefined {
  const source = canticleSourceFor(edition);
  const list = source.list();
  if (!key) return list[0]?.key;
  const direct = source.byKey(key);
  if (direct) return direct.key;
  // try normalized key (te_deum -> te-deum)
  const normalized = normalizeCanticleKey(key);
  const byNorm = list.find((c) => normalizeCanticleKey(c.key) === normalized);
  if (byNorm) return byNorm.key;
  // try slug/title match (URL slugs)
  const bySlug = list.find((c) => kebabCase(c.title) === normalized);
  if (bySlug) return bySlug.key;
  // concept match across editions
  const concept = canticleConcept(key);
  const byConcept = list.find(
    (c) => canticleConcept(c.key, c.title) === concept,
  );
  if (byConcept) return byConcept.key;
  return list[0]?.key;
}
