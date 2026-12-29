import type { CalendarEdition } from "../calendar/types";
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
