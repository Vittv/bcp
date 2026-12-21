import { describe, expect, it } from "bun:test";
import {
  BACK_HYSTERESIS,
  pickActiveEntry,
  READING_LINE,
} from "../railTracking";

// the rail's marker is the reader's only "you are here" cue, so the line and
// hysteresis rules are pinned: first entry at the start, last crossed entry
// while reading, and no flip-flop at a boundary.
describe("pickActiveEntry", () => {
  it("clamps to the first entry at the top of the document", () => {
    const positions = [
      { id: "opening", top: 400 },
      { id: "psalms", top: 700 },
    ];
    expect(pickActiveEntry(positions, null)).toBe("opening");
    expect(pickActiveEntry(positions, "opening")).toBe("opening");
  });

  it("marks the last entry at the bottom of the page", () => {
    const positions = [
      { id: "opening", top: -300 },
      { id: "conclusion", top: 500 },
    ];
    expect(pickActiveEntry(positions, "opening", READING_LINE, true)).toBe(
      "conclusion",
    );
  });

  it("picks the last entry above the reading line", () => {
    const positions = [
      { id: "opening", top: -200 },
      { id: "psalms", top: 40 },
      { id: "lessons", top: 300 },
    ];
    expect(pickActiveEntry(positions, "opening")).toBe("psalms");
  });

  it("holds the current entry inside the hysteresis band", () => {
    const positions = [
      { id: "opening", top: -200 },
      { id: "psalms", top: READING_LINE - 2 },
    ];
    expect(pickActiveEntry(positions, "opening")).toBe("opening");
  });

  it("switches forward once the boundary clears the band", () => {
    const positions = [
      { id: "opening", top: -200 },
      { id: "psalms", top: READING_LINE - 8 },
    ];
    expect(pickActiveEntry(positions, "opening")).toBe("psalms");
  });

  it("switches back once the current entry is well below the line", () => {
    const positions = [
      { id: "opening", top: -200 },
      { id: "psalms", top: -100 },
      { id: "lessons", top: READING_LINE + BACK_HYSTERESIS + 2 },
    ];
    expect(pickActiveEntry(positions, "lessons")).toBe("psalms");
  });

  it("holds the current entry when scrolling back just past the line", () => {
    const positions = [
      { id: "opening", top: -200 },
      { id: "psalms", top: 45 },
      { id: "lessons", top: READING_LINE + 5 },
    ];
    expect(pickActiveEntry(positions, "lessons")).toBe("lessons");
  });

  it("holds until the current entry clears the wider back band", () => {
    const positions = [
      { id: "opening", top: -200 },
      { id: "psalms", top: 45 },
      { id: "lessons", top: READING_LINE + BACK_HYSTERESIS - 2 },
    ];
    expect(pickActiveEntry(positions, "lessons")).toBe("lessons");
  });
});
