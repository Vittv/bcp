import { describe, expect, it } from "bun:test";
import {
  bareHoverFill,
  chipFill,
  chipHover,
  controlFill,
  controlHoverFill,
} from "../surfaceTone";

describe("control tone mapping", () => {
  it("steps rest one tone up from the base surface", () => {
    expect(controlFill("page")).toBe("var(--chrome)");
    expect(controlFill("chrome")).toBe("var(--surface)");
    expect(controlFill("soft")).toBe("var(--surface-soft)");
    expect(controlFill("raised")).toBe("var(--control-hover)");
    expect(controlFill("surface")).toBe("var(--control-hover)");
    expect(controlFill(null)).toBeUndefined();
  });

  it("steps hover one tone above rest", () => {
    expect(controlHoverFill("page")).toBe("var(--surface)");
    expect(controlHoverFill("chrome")).toBe("var(--control-hover)");
    expect(controlHoverFill("soft")).toBe("var(--control-hover)");
    expect(controlHoverFill("raised")).toBeUndefined();
    expect(controlHoverFill("surface")).toBeUndefined();
    expect(controlHoverFill(null)).toBeUndefined();
  });

  it("keeps a bare hover one rung up, soft on chrome", () => {
    expect(bareHoverFill("page")).toBe("var(--chrome)");
    expect(bareHoverFill("chrome")).toBe("var(--chrome-hover)");
    expect(bareHoverFill("raised")).toBeUndefined();
    expect(bareHoverFill(null)).toBeUndefined();
  });

  it("keeps chip aliases pointing at the control helpers", () => {
    expect(chipFill).toBe(controlFill);
    expect(chipHover).toBe(controlHoverFill);
  });
});
