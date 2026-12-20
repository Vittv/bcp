import { describe, expect, it } from "bun:test";
import { headingAtLine } from "../headingTrail";

describe("headingAtLine", () => {
  it("has no label before the first heading crosses the line", () => {
    expect(
      headingAtLine(
        [
          { text: "Opening", edge: 40 },
          { text: "Lessons", edge: 300 },
        ],
        30,
      ),
    ).toBeNull();
  });

  it("keeps the last crossed heading, not the first", () => {
    expect(
      headingAtLine(
        [
          { text: "Opening", edge: -120 },
          { text: "Lessons", edge: -40 },
          { text: "Creed", edge: 180 },
        ],
        30,
      ),
    ).toBe("Lessons");
  });

  it("takes the nearest crossed heading whatever the input order", () => {
    expect(
      headingAtLine(
        [
          { text: "Creed", edge: -60 },
          { text: "Opening", edge: -200 },
        ],
        30,
      ),
    ).toBe("Creed");
  });
});
