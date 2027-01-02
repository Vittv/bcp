import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import type { CalendarEdition as BcpEdition } from "../lib/calendar/types";
import type { OfficeId } from "../lib/content/types";
import {
  EMPTY_CUSTOMIZATION,
  type OfficeCustomization,
  type OfficeCustomizations,
} from "../lib/office/customization";
import type { OfficeRite } from "../lib/office/types";
import {
  applyOfficeChoice,
  type Bcp1928Lectionary,
  customizationFor as customizationForState,
  DEFAULT_BCP1928_LECTIONARY,
  DEFAULT_DEVOTIONS,
  DEFAULT_LORDS_PRAYER,
  DEFAULT_RESET_CHOICES_DAILY,
  DEFAULT_RITE,
  DEFAULT_RUBRICS,
  DEFAULT_SECTIONS,
  DEFAULT_SPEAKERS,
  KEY_DEVOTIONS,
  KEY_RESET_CHOICES_DAILY,
  KEY_RUBRICS,
  KEY_SECTIONS,
  KEY_SPEAKERS,
  type LectionaryOverrides,
  type LordsPrayerStyle,
  lectionaryForEdition as lectionaryForEditionState,
  loadBcp1928Lectionary,
  loadBoolean,
  loadCustomizations,
  loadLectionaryOverrides,
  loadLordsPrayerStyle,
  loadRite,
  persistBcp1928Lectionary,
  persistBoolean,
  persistCustomizations,
  persistLectionaryOverrides,
  persistLordsPrayerStyle,
  persistRite,
  removeOfficeCustomization,
  type ToggleUpdate,
} from "./OfficeSettingsContext.storage";

// how the daily office reads on screen. rubrics, speakers, rite and devotions
// are persistence toggles surfaced both in the office bar and in Settings, so
// they live in one source of truth here (the same role TranslationContext
// plays for the Bible translation). devotions swaps the full office for the
// short office. inline choices for each office are stored here too: only the
// reader's explicit overrides live in storage, so the printed defaults keep
// following the calendar.

type OfficeSettingsValue = {
  showRubrics: boolean;
  showSpeakers: boolean;
  showSections: boolean;
  devotions: boolean;
  rite: OfficeRite;
  resetChoicesDaily: boolean;
  lectionaryOverrides: LectionaryOverrides;
  bcp1928Lectionary: Bcp1928Lectionary;
  lordsPrayerStyle: LordsPrayerStyle;
  customizations: OfficeCustomizations;
  setShowRubrics: (update: ToggleUpdate) => void;
  setShowSpeakers: (update: ToggleUpdate) => void;
  setShowSections: (update: ToggleUpdate) => void;
  setDevotions: (v: boolean) => void;
  setRite: (r: OfficeRite) => void;
  setResetChoicesDaily: (v: boolean) => void;
  lectionaryForEdition: (edition: BcpEdition) => BcpEdition;
  setLectionaryForEdition: (edition: BcpEdition, value: BcpEdition) => void;
  setBcp1928Lectionary: (v: Bcp1928Lectionary) => void;
  setLordsPrayerStyle: (v: LordsPrayerStyle) => void;
  customizationFor: (officeId: OfficeId) => OfficeCustomization;
  setOfficeChoice: (
    officeId: OfficeId,
    patch: Partial<OfficeCustomization>,
  ) => void;
  resetOffice: (officeId: OfficeId) => void;
};

const Ctx = createContext<OfficeSettingsValue>({
  showRubrics: DEFAULT_RUBRICS,
  showSpeakers: DEFAULT_SPEAKERS,
  showSections: DEFAULT_SECTIONS,
  devotions: DEFAULT_DEVOTIONS,
  rite: DEFAULT_RITE,
  resetChoicesDaily: DEFAULT_RESET_CHOICES_DAILY,
  lectionaryOverrides: {},
  bcp1928Lectionary: DEFAULT_BCP1928_LECTIONARY,
  lordsPrayerStyle: DEFAULT_LORDS_PRAYER,
  customizations: {},
  setShowRubrics: () => {},
  setShowSpeakers: () => {},
  setShowSections: () => {},
  setDevotions: () => {},
  setRite: () => {},
  setResetChoicesDaily: () => {},
  lectionaryForEdition: (edition) => edition,
  setLectionaryForEdition: () => {},
  setBcp1928Lectionary: () => {},
  setLordsPrayerStyle: () => {},
  customizationFor: () => EMPTY_CUSTOMIZATION,
  setOfficeChoice: () => {},
  resetOffice: () => {},
});

export function OfficeSettingsProvider({ children }: { children: ReactNode }) {
  const [showRubrics, setShowRubricsState] = useState(() =>
    loadBoolean(KEY_RUBRICS, DEFAULT_RUBRICS),
  );
  const [showSpeakers, setShowSpeakersState] = useState(() =>
    loadBoolean(KEY_SPEAKERS, DEFAULT_SPEAKERS),
  );
  const [showSections, setShowSectionsState] = useState(() =>
    loadBoolean(KEY_SECTIONS, DEFAULT_SECTIONS),
  );
  const [devotions, setDevotionsState] = useState(() =>
    loadBoolean(KEY_DEVOTIONS, DEFAULT_DEVOTIONS),
  );
  const [rite, setRiteState] = useState(loadRite);
  const [resetChoicesDaily, setResetChoicesDailyState] = useState(() =>
    loadBoolean(KEY_RESET_CHOICES_DAILY, DEFAULT_RESET_CHOICES_DAILY),
  );
  const [lectionaryOverrides, setLectionaryOverrides] = useState(
    loadLectionaryOverrides,
  );
  const [bcp1928Lectionary, setBcp1928LectionaryState] = useState(
    loadBcp1928Lectionary,
  );
  const [lordsPrayerStyle, setLordsPrayerStyleState] =
    useState(loadLordsPrayerStyle);
  const [customizations, setCustomizations] =
    useState<OfficeCustomizations>(loadCustomizations);

  const setShowRubrics = useCallback((update: ToggleUpdate) => {
    setShowRubricsState((prev) => {
      const next = typeof update === "function" ? update(prev) : update;
      persistBoolean(KEY_RUBRICS, next);
      return next;
    });
  }, []);
  const setShowSpeakers = useCallback((update: ToggleUpdate) => {
    setShowSpeakersState((prev) => {
      const next = typeof update === "function" ? update(prev) : update;
      persistBoolean(KEY_SPEAKERS, next);
      return next;
    });
  }, []);
  const setShowSections = useCallback((update: ToggleUpdate) => {
    setShowSectionsState((prev) => {
      const next = typeof update === "function" ? update(prev) : update;
      persistBoolean(KEY_SECTIONS, next);
      return next;
    });
  }, []);
  const setDevotions = useCallback((v: boolean) => {
    setDevotionsState(v);
    persistBoolean(KEY_DEVOTIONS, v);
  }, []);
  const setRite = useCallback((r: OfficeRite) => {
    setRiteState(r);
    persistRite(r);
  }, []);
  const setResetChoicesDaily = useCallback((v: boolean) => {
    setResetChoicesDailyState(v);
    persistBoolean(KEY_RESET_CHOICES_DAILY, v);
  }, []);
  const lectionaryForEdition = useCallback(
    (edition: BcpEdition) =>
      lectionaryForEditionState(lectionaryOverrides, edition),
    [lectionaryOverrides],
  );

  const setLectionaryForEdition = useCallback(
    (edition: BcpEdition, value: BcpEdition) => {
      setLectionaryOverrides((prev) => {
        const next = { ...prev };
        if (value === edition) delete next[edition];
        else next[edition] = value;
        persistLectionaryOverrides(next);
        return next;
      });
      // 1979 is the only book with an office/30-day psalm toggle; when using
      // another book's lectionary, force 30-day so the psalm section is not empty
      if (edition === "1979" && value !== "1979") {
        const officeIds: OfficeId[] = [
          "morning-rite-one",
          "morning-rite-two",
          "evening-rite-one",
          "evening-rite-two",
        ];
        setCustomizations((prev) => {
          let next = prev;
          for (const officeId of officeIds) {
            next = applyOfficeChoice(next, officeId, {
              psalmCycle: "psalter30",
            });
          }
          if (next === prev) return prev;
          persistCustomizations(next);
          return next;
        });
      }
    },
    [],
  );

  const setBcp1928Lectionary = useCallback((v: Bcp1928Lectionary) => {
    setBcp1928LectionaryState(v);
    persistBcp1928Lectionary(v);
  }, []);
  const setLordsPrayerStyle = useCallback((v: LordsPrayerStyle) => {
    setLordsPrayerStyleState(v);
    persistLordsPrayerStyle(v);
  }, []);
  const customizationFor = useCallback(
    (officeId: OfficeId) => customizationForState(customizations, officeId),
    [customizations],
  );
  const setOfficeChoice = useCallback(
    (officeId: OfficeId, patch: Partial<OfficeCustomization>) => {
      setCustomizations((prev) => {
        const next = applyOfficeChoice(prev, officeId, patch);
        persistCustomizations(next);
        return next;
      });
    },
    [],
  );
  const resetOffice = useCallback((officeId: OfficeId) => {
    setCustomizations((prev) => {
      const next = removeOfficeCustomization(prev, officeId);
      if (!next) return prev;
      persistCustomizations(next);
      return next;
    });
  }, []);

  return (
    <Ctx.Provider
      value={{
        showRubrics,
        showSpeakers,
        showSections,
        devotions,
        rite,
        resetChoicesDaily,
        lectionaryOverrides,
        bcp1928Lectionary,
        lordsPrayerStyle,
        customizations,
        setShowRubrics,
        setShowSpeakers,
        setShowSections,
        setDevotions,
        setRite,
        setResetChoicesDaily,
        lectionaryForEdition,
        setLectionaryForEdition,
        setBcp1928Lectionary,
        setLordsPrayerStyle,
        customizationFor,
        setOfficeChoice,
        resetOffice,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useOfficeSettings(): OfficeSettingsValue {
  return useContext(Ctx);
}
