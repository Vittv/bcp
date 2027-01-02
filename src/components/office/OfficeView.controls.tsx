import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import type { OfficeId } from "../../lib/content/types";
import { readingsApply } from "../../lib/office/compose";
import { sectionControlAvailable } from "../../lib/office/controlAvailability";
import type {
  ComposedSection,
  MenuChoices,
  MenuKey,
  OfficeChoices,
  OfficeDocument,
} from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import {
  ChoiceMenu,
  type ControlOption,
  MenuAnchor,
  Segmented,
} from "./OfficeControls";
import {
  allPsalmsLabel,
  canticleOptions,
  INVITATORY_LABEL,
  MENU_META,
  READING_NO,
  slotName,
  truncate,
} from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { menuControl } from "./officeMenus";

// whether a section offers any picker at all lives in
// lib/office/controlAvailability.ts so the rail can share it without React

export function SectionControl({
  sectionKey,
  document,
}: {
  sectionKey: ComposedSection["key"];
  document: OfficeDocument;
}) {
  const { office: officeId, choices } = document;
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const customization = customizationFor(officeId);
  if (!sectionControlAvailable(document, sectionKey)) return null;

  switch (sectionKey) {
    case "lessons": {
      if (!choices.lessonSlots || choices.lessonSlots.length === 0) return null;
      // a stored choice the day cannot honor (a feast's two readings under
      // an evening "Gospel only") shows as Suggested; the stored key
      // survives and rules again tomorrow
      const stored = customization.readings;
      const value =
        stored !== undefined && readingsApply(choices, stored)
          ? stored
          : "suggested";
      return (
        <ReadingsControl
          choices={choices}
          value={value}
          onChange={(id) =>
            setOfficeChoice(officeId, {
              readings: id === "suggested" ? undefined : id,
            })
          }
        />
      );
    }
    case "opening": {
      if (choices.openingGroups.length === 0) return null;
      const options: ControlOption[] = [
        {
          id: "suggested",
          label: choices.openingSuggested
            ? truncate(choices.openingSuggested, 52)
            : "Suggested",
          group: "Suggested",
        },
      ];
      const seen = new Set<string>();
      for (const group of choices.openingGroups) {
        for (const text of group.texts) {
          if (seen.has(text)) continue;
          seen.add(text);
          options.push({
            id: text,
            label: truncate(text, 64),
            group: group.season,
          });
        }
      }
      options.push({ id: "all", label: "All sentences", group: "Other" });
      return (
        <ChoiceMenu
          value={customization.opening ?? "suggested"}
          options={options}
          label="Opening Sentence"
          accessibilityLabel="Opening Sentence"
          fullWidth
          variant="chip"
          onChange={(id) =>
            setOfficeChoice(officeId, {
              opening: id === "suggested" ? undefined : id,
            })
          }
        />
      );
    }
    case "invitatory":
      if (officeId.startsWith("morning")) {
        return (
          <ChoiceMenu
            narrow
            value={customization.invitatory ?? "suggested"}
            options={[
              {
                id: "suggested",
                label:
                  choices.invitatorySuggested === "pascha"
                    ? INVITATORY_LABEL.pascha
                    : choices.invitatorySuggested === "phos"
                      ? "O Gracious Light"
                      : // SAFETY: morning invitatory suggestions are venite, jubilate, or pascha
                        INVITATORY_LABEL[
                          choices.invitatorySuggested as
                            | "venite"
                            | "jubilate"
                            | "pascha"
                        ],
                group: "Suggested",
              },
              { id: "venite", label: INVITATORY_LABEL.venite, group: "Psalms" },
              { id: "jubilate", label: INVITATORY_LABEL.jubilate },
              { id: "pascha", label: INVITATORY_LABEL.pascha },
            ]}
            label="Invitatory"
            accessibilityLabel="Invitatory Psalm"
            variant="chip"
            onChange={(id) =>
              setOfficeChoice(officeId, {
                invitatory:
                  id === "venite" || id === "jubilate" || id === "pascha"
                    ? id
                    : undefined,
              })
            }
          />
        );
      }
      return (
        <ChoiceMenu
          narrow
          value={customization.invitatory ?? "suggested"}
          options={[
            {
              id: "suggested",
              label: "O Gracious Light",
              group: "Suggested",
            },
            { id: "venite", label: INVITATORY_LABEL.venite, group: "Psalms" },
            { id: "jubilate", label: INVITATORY_LABEL.jubilate },
          ]}
          label="Invitatory"
          accessibilityLabel="Invitatory"
          variant="chip"
          onChange={(id) =>
            setOfficeChoice(officeId, {
              invitatory: id === "venite" || id === "jubilate" ? id : undefined,
            })
          }
        />
      );
    case "psalms":
      return choices.psalmCitations ? (
        <PsalmPicker officeId={officeId} citations={choices.psalmCitations} />
      ) : null;
    case "confession":
      return (
        <>
          <Segmented
            value={customization.confessionLength ?? "long"}
            options={[
              { id: "short", label: "Short" },
              { id: "long", label: "Long" },
            ]}
            accessibilityLabel="Confession length"
            onChange={(id) =>
              setOfficeChoice(officeId, {
                confessionLength: id === "short" ? "short" : undefined,
              })
            }
          />
          <Segmented
            value={customization.absolution ?? "us"}
            options={[
              { id: "us", label: "Us" },
              { id: "you", label: "You" },
            ]}
            accessibilityLabel="Absolution"
            onChange={(id) =>
              setOfficeChoice(officeId, {
                absolution: id === "us" ? "us" : "you",
              })
            }
          />
        </>
      );
    case "suffrages-a":
    case "suffrages-b":
      return (
        <Segmented
          value={customization.suffrages ?? choices.suffragesSuggested}
          options={[
            { id: "a", label: "A" },
            { id: "b", label: "B" },
          ]}
          accessibilityLabel="Suffrages"
          onChange={(id) =>
            setOfficeChoice(officeId, {
              suffrages: id === "a" ? "a" : "b",
            })
          }
        />
      );
    default:
      return null;
  }
}

export function PsalmPicker({
  officeId,
  citations,
}: {
  officeId: OfficeId;
  citations: string[];
}) {
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const customization = customizationFor(officeId);
  if (citations.length < 2) return null;
  const stored = customization.psalmChoice;
  const options: ControlOption[] = [
    { id: "all", label: allPsalmsLabel(citations.length), group: "Suggested" },
    ...citations.map((citation) => ({
      id: citation,
      label: `Psalm ${citation}`,
    })),
  ];
  return (
    <ChoiceMenu
      narrow
      variant="chip"
      value={stored && citations.includes(stored) ? stored : "all"}
      options={options}
      label="Psalm"
      accessibilityLabel="Psalm"
      onChange={(id) =>
        setOfficeChoice(officeId, {
          psalmChoice: id === "all" ? undefined : id,
        })
      }
    />
  );
}

export function PsalmCycleControl({ officeId }: { officeId: OfficeId }) {
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const customization = customizationFor(officeId);
  return (
    <Segmented
      value={customization.psalmCycle ?? "office"}
      options={[
        { id: "office", label: "Office" },
        { id: "psalter30", label: "30-Day" },
      ]}
      accessibilityLabel="Psalm source"
      onChange={(id) =>
        setOfficeChoice(officeId, {
          psalmCycle: id === "psalter30" ? "psalter30" : "office",
        })
      }
    />
  );
}

export function LordsPrayerControl() {
  const { lordsPrayerStyle, setLordsPrayerStyle } = useOfficeSettings();
  return (
    <Segmented
      value={lordsPrayerStyle === "default" ? "" : lordsPrayerStyle}
      options={[
        { id: "traditional", label: "Trad" },
        { id: "contemporary", label: "Cont" },
      ]}
      accessibilityLabel="The Lord's Prayer"
      onChange={(id) =>
        setLordsPrayerStyle(
          id === "contemporary" ? "contemporary" : "traditional",
        )
      }
    />
  );
}

// the Readings picker: the day's full set restores the default (a missing
// stored key), then the one- and two-reading subsets. a day without a
// gospel shows a disabled row where the gospel choices would sit

export function ReadingsControl({
  choices,
  value,
  onChange,
}: {
  choices: Pick<OfficeChoices, "lessonSlots">;
  value: string;
  onChange: (id: string) => void;
}) {
  const slots = choices.lessonSlots ?? [];
  const options: ControlOption[] = [{ id: "suggested", label: "All readings" }];
  options.push(
    ...slots.map((slot) => ({
      id: String(READING_NO[slot.key]),
      group: "One reading",
      label: `${slotName(slot)} only`,
    })),
  );
  // the 1962 office names a gospel lesson by its corpus while keeping its
  // "second" position, so the corpus descriptor is the reliable test
  if (!slots.some((slot) => slot.key === "gospel" || slot.desc === "Gospel")) {
    options.push({
      id: "disabled",
      group: "One reading",
      label: "No gospel appointed today",
      disabled: true,
    });
  }
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      options.push({
        id: `${READING_NO[slots[i].key]}${READING_NO[slots[j].key]}`,
        group: "Two readings",
        label: `${slotName(slots[i])} & ${slotName(slots[j])}`,
      });
    }
  }
  return (
    <ChoiceMenu
      value={value}
      options={options}
      label="Readings"
      accessibilityLabel="Readings"
      variant="chip"
      onChange={onChange}
    />
  );
}

export function MenuView({
  menu,
  set,
  officeId,
  fullWidth = false,
}: {
  menu: MenuKey;
  set: MenuChoices;
  officeId: OfficeId;
  fullWidth?: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const control = menuControl(menu, set, customizationFor(officeId), (change) =>
    setOfficeChoice(officeId, change),
  );
  return (
    <MenuAnchor style={styles.menuControlRow}>
      <ChoiceMenu
        fullWidth={fullWidth}
        variant="chip"
        value={control.value}
        options={control.options}
        label={control.label}
        accessibilityLabel={MENU_META[menu].a11y}
        onChange={control.onChange}
      />
    </MenuAnchor>
  );
}

// the canticle slot's stored choice, shared by the prose title menu and the
// rail row so both read and write the same field
export function useCanticleChoice(officeId: OfficeId, slot: 1 | 2) {
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const customization = customizationFor(officeId);
  const key = slot === 1 ? "canticle1" : "canticle2";
  const chosen = customization[key];
  return {
    value:
      chosen === undefined
        ? "suggested"
        : chosen === null
          ? "none"
          : String(chosen),
    onChange: (id: string) =>
      setOfficeChoice(officeId, {
        [key]:
          id === "suggested" ? undefined : id === "none" ? null : Number(id),
      }),
  };
}

// the rail's canticle picker: options come from the day's suggestion and rite
export function CanticleControl({
  document,
  slot,
}: {
  document: OfficeDocument;
  slot: 1 | 2;
}) {
  const { value, onChange } = useCanticleChoice(document.office, slot);
  const options = canticleOptions(
    document.choices.canticleSuggested[slot - 1],
    document.rite,
  );
  return (
    <ChoiceMenu
      variant="chip"
      value={value}
      options={options}
      label={`Canticle ${slot}`}
      accessibilityLabel={`Canticle after reading ${slot}`}
      onChange={onChange}
    />
  );
}
