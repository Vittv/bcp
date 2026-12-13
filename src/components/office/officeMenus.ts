import type { OfficeCustomization } from "../../lib/office/customization";
import type { MenuChoices, MenuKey, OfficeMenus } from "../../lib/office/types";
import type { EditionMenu, EditionMenus } from "./EditionOfficeView.helpers";
import { MENU_META } from "./OfficeView.shared";

/**
 * one 1979 menu set as a prop-bound control. the 1979 view derives the value
 * from the reader's stored customization; the shared renderer only receives
 * options, value and onChange.
 */
export function menuControl(
  menu: MenuKey,
  set: MenuChoices,
  customization: OfficeCustomization,
  setChoice: (change: Partial<OfficeCustomization>) => void,
): EditionMenu {
  const meta = MENU_META[menu];
  return {
    options: set.options,
    value: customization[meta.key] ?? "suggested",
    label: meta.label,
    onChange: (id) =>
      setChoice({ [meta.key]: id === "suggested" ? undefined : id }),
  };
}

/** every 1979 menu set as prop-bound controls. */
export function menusFromChoices(
  menus: OfficeMenus | undefined,
  customization: OfficeCustomization,
  setChoice: (change: Partial<OfficeCustomization>) => void,
): EditionMenus {
  const out: EditionMenus = {};
  // SAFETY: OfficeMenus is keyed by MenuKey, so its own keys are MenuKey values.
  for (const menu of Object.keys(menus ?? {}) as MenuKey[]) {
    const set = menus?.[menu];
    if (set) out[menu] = menuControl(menu, set, customization, setChoice);
  }
  return out;
}
