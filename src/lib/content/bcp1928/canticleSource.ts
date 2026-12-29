import { canticleSourceFrom } from "../canticle";
import { BCP1928_CANTICLES } from "../vendor/bcp1928";

type Canticle = { name: string; text: string; source?: string };
// SAFETY: vendored 1928 canticles are a static id-keyed object of named texts.
const canticles = BCP1928_CANTICLES.canticles as Record<string, Canticle>;

export const canticleSource = canticleSourceFrom(
  Object.entries(canticles).map(([id, c]) => ({
    id,
    title: c.name,
    text: c.text,
  })),
  /\n/,
);
