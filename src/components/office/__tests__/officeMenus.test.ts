import { describe, expect, it } from "bun:test";
import type { OfficeCustomization } from "../../../lib/office/customization";
import { menuControl, menusFromChoices } from "../officeMenus";

const options = [
  { id: "suggested", label: "Suggested" },
  { id: "collect-1", label: "Collect 1" },
];

describe("1979 menu controls", () => {
  it("binds the stored value and writes changes back", () => {
    const changes: Array<Partial<OfficeCustomization>> = [];
    const control = menuControl(
      "collect",
      { options },
      { collectMenu: "collect-1" },
      (change) => changes.push(change),
    );
    expect(control.value).toBe("collect-1");
    expect(control.label).toBe("Collect");
    control.onChange("suggested");
    control.onChange("collect-2");
    expect(changes).toEqual([
      { collectMenu: undefined },
      { collectMenu: "collect-2" },
    ]);
  });

  it("maps every menu set to a control", () => {
    const menus = menusFromChoices(
      { psalm: { options }, collect: { options } },
      {},
      () => {},
    );
    expect(Object.keys(menus).sort()).toEqual(["collect", "psalm"]);
    expect(menus.collect?.value).toBe("suggested");
  });

  it("skips menus the day does not provide", () => {
    expect(menusFromChoices(undefined, {}, () => {})).toEqual({});
  });
});
