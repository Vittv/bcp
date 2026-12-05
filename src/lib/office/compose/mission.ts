import type { OfficeCustomization } from "../customization";
import { chosenOf } from "./menus";
import type { MenuBlock } from "./shared";

// prayers for mission, general thanksgiving, and the closing grace/blessing

export function chosenMissionId(
  blocks: readonly MenuBlock[],
  customization?: OfficeCustomization,
): string {
  return chosenOf(blocks, customization?.missionMenu, blocks[0]?.id ?? "");
}

export function chosenBlessingId(
  blocks: readonly MenuBlock[],
  customization?: OfficeCustomization,
): string {
  return chosenOf(blocks, customization?.blessingMenu, blocks[0]?.id ?? "");
}
