import type { OfficeCustomization } from "../../../lib/office/customization";
import { MENU_META } from "../OfficeView.shared";
import type { RailControl } from "./railEntries";

// the customization slots a control writes, so a row can say whether the
// reader has strayed from the printed default and the reset's reach is known
export function controlChoices(
  control: RailControl,
): (keyof OfficeCustomization)[] {
  switch (control.kind) {
    case "section":
      switch (control.sectionKey) {
        case "lessons":
          return ["readings"];
        case "opening":
          return ["opening"];
        case "invitatory":
          return ["invitatory"];
        case "psalms":
          return ["psalmChoice"];
        case "confession":
          return ["absolution"];
        case "suffrages-a":
        case "suffrages-b":
          return ["suffrages"];
        default:
          return [];
      }
    case "menu":
      return [MENU_META[control.menu].key];
    case "canticle":
      return [control.slot === 1 ? "canticle1" : "canticle2"];
    case "psalm-cycle":
      return ["psalmCycle"];
    case "choice":
      // the hosted pickers name their slot by anchor
      switch (control.anchor) {
        case "opening":
          return ["opening"];
        case "absolution":
          return ["absolution"];
        case "psalm":
          return ["psalmChoice"];
        case "reading":
          return ["readings"];
        case "canticleFirst":
          return ["canticle1"];
        case "canticleSecond":
          return ["canticle2"];
        case "collect":
          return ["collectMenu"];
        case "mission":
          return ["missionMenu"];
        case "additional-prayer":
          return ["addedPrayerMenu"];
        default:
          return [];
      }
  }
}

// whether any of a row's controls holds a stored choice
export function rowModified(
  controls: readonly RailControl[],
  customization: OfficeCustomization,
): boolean {
  return controls.some((control) =>
    controlChoices(control).some((key) => customization[key] !== undefined),
  );
}
