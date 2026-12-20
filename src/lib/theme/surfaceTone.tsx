import { createContext, type ReactNode, useContext } from "react";

// the surface a control sits on, so a chip can step one tone from it instead
// of carrying one fixed fill into a page, a chrome bar or a raised sheet.
// nothing declares it by default, and then callers keep their own fill.
export type SurfaceTone = "page" | "chrome" | "surface";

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

// the resting fill for a chip on this tone: one step up from what it sits on
export function chipFill(tone: SurfaceTone | null): string | undefined {
  switch (tone) {
    case "page":
      return "var(--chrome)";
    case "chrome":
      return "var(--surface)";
    case "surface":
      return "var(--control-hover)";
    default:
      return undefined;
  }
}

// the hover past the resting fill
export function chipHover(tone: SurfaceTone | null): string | undefined {
  switch (tone) {
    case "page":
      return "var(--surface)";
    case "chrome":
      return "var(--control-hover)";
    default:
      return undefined;
  }
}
