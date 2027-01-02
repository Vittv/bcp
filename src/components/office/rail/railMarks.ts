import type { OfficeCustomization } from "../../../lib/office/customization";
import type { OfficeChoices } from "../../../lib/office/types";
import { MENU_META, READING_NO } from "../OfficeView.shared";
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
          return ["confessionLength", "absolution"];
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
    case "lords-prayer":
      // global setting, not an office-local customization
      return [];
    case "choice":
      // the hosted pickers name their slot by anchor
      switch (control.anchor) {
        case "opening":
          return ["opening"];
        case "absolution":
          return ["absolution"];
        case "confession-length":
          return ["confessionLength"];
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

// one slot's value, read back from the customization shape (null is the
// explicit "None" canticle, so it stays)
type ChoiceValue = Exclude<
  OfficeCustomization[keyof OfficeCustomization],
  undefined
>;

// the value a slot falls back to when nothing is stored. the day's own
// suggestions decide the dynamic ones; menus have no stored default, since
// the synthetic "suggested" option is never written
function defaultChoice(
  key: keyof OfficeCustomization,
  choices?: OfficeChoices,
): ChoiceValue | undefined {
  switch (key) {
    case "absolution":
      return "us";
    case "confessionLength":
      return "long";
    case "psalmCycle":
      return "office";
    case "opening":
      return choices?.openingSuggested;
    case "invitatory":
      return choices?.invitatorySuggested;
    case "canticle1":
      return choices?.canticleSuggested[0];
    case "canticle2":
      return choices?.canticleSuggested[1];
    case "suffrages":
      return choices?.suffragesSuggested;
    case "readings": {
      const slots = choices?.lessonSlots;
      if (!slots) return undefined;
      const digits = [...new Set(slots.map((slot) => READING_NO[slot.key]))];
      return digits.sort().join("");
    }
    default:
      return undefined;
  }
}

// whether any of a row's controls holds a choice that differs from the
// printed default. putting a value back to the default clears the mark.
export function rowModified(
  controls: readonly RailControl[],
  customization: OfficeCustomization,
  choices?: OfficeChoices,
): boolean {
  return controls.some((control) =>
    controlChoices(control).some((key) => {
      const stored = customization[key];
      return stored !== undefined && stored !== defaultChoice(key, choices);
    }),
  );
}
