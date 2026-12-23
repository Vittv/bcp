import { describe, expect, it } from "bun:test";
import { toRoman } from "../roman";

describe("toRoman", () => {
  it("converts chapter numbers", () => {
    expect(toRoman(1)).toBe("I");
    expect(toRoman(4)).toBe("IV");
    expect(toRoman(9)).toBe("IX");
    expect(toRoman(14)).toBe("XIV");
    expect(toRoman(40)).toBe("XL");
    expect(toRoman(90)).toBe("XC");
    expect(toRoman(151)).toBe("CLI");
  });

  it("floors and clamps junk input", () => {
    expect(toRoman(0)).toBe("");
    expect(toRoman(-3)).toBe("");
    expect(toRoman(12.9)).toBe("XII");
  });
});
