import { createContext, type ReactNode, useContext } from "react";

// the surface a control sits on, so its rest/hover colors step one tone up
// from that base instead of hardcoding one fill. "raised" is the card/panel
// surface (alias of the legacy "surface" name, which stays accepted).
export type SurfaceTone = "page" | "chrome" | "soft" | "raised" | "surface";

const SurfaceToneContext = createContext<SurfaceTone | null>(null);

export function SurfaceToneProvider({
  tone,
  children,
}: {
  tone: SurfaceTone;
  children: ReactNode;
}) {
  return (
    <SurfaceToneContext.Provider value={tone}>
      {children}
    </SurfaceToneContext.Provider>
  );
}

export function useSurfaceTone(): SurfaceTone | null {
  return useContext(SurfaceToneContext);
}

// the resting fill for a control on this tone: one step up from its base
export function controlFill(tone: SurfaceTone | null): string | undefined {
  switch (tone) {
    case "page":
      return "var(--chrome)";
    case "chrome":
      return "var(--surface)";
    case "soft":
      return "var(--surface-soft)";
    case "raised":
    case "surface":
      return "var(--control-hover)";
    default:
      return undefined;
  }
}

// the hover fill, one step above the resting fill
export function controlHoverFill(tone: SurfaceTone | null): string | undefined {
  switch (tone) {
    case "page":
      return "var(--surface)";
    case "chrome":
      return "var(--control-hover)";
    case "soft":
      // the soft step sits so close to surface in tight palettes that the
      // hover would vanish; skip to the next perceptible step
      return "var(--control-hover)";
    default:
      return undefined;
  }
}

// the hover plate for a control with no resting fill: one rung up from its
// base. on chrome it takes its own token, because the full surface is a much
// longer jump in dark palettes (1.19x) than in light ones (1.09x).
export function bareHoverFill(tone: SurfaceTone | null): string | undefined {
  switch (tone) {
    case "page":
      return "var(--chrome)";
    case "chrome":
      return "var(--chrome-hover)";
    default:
      return undefined;
  }
}

// migration aliases; prefer controlFill/controlHoverFill in new code
export const chipFill = controlFill;
export const chipHover = controlHoverFill;
