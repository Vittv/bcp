import { canticleSourceFrom } from "../canticle";
import { BCP1962_CANTICLES } from "../vendor/bcp1962";

// the curated 1962 text keeps whole canticles on one line, so split at the
// printed sentence marks as well as newlines
export const canticleSource = canticleSourceFrom(
  BCP1962_CANTICLES.canticles,
  /(?<=[.;])\s+(?=[A-Z])|\n/,
);
