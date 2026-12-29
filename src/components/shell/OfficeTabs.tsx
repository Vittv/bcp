import { type ReactNode, useEffect, useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { useEdition } from "../../context/EditionContext";
import type { CalendarDate } from "../../lib/calendar/types";
import type { OfficeId } from "../../lib/content/types";
import type { OfficeRite } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { useViewport, WIDTH_COMPACT } from "../../lib/viewport";
import { TocChip } from "../office/rail/TocChip";
import { BarDropdown, type DropdownOption } from "./BarDropdown";
import {
  is1662ieOfficeTab,
  is1662OfficeTab,
  is1962OfficeTab,
  type TabId,
} from "./model/shellUtils";
import { OfficeDatePicker } from "./OfficeDatePicker";
import { officeBarStyles } from "./officeBarStyles";

const noSelect = {
  userSelect: "none" as const,
  WebkitUserSelect: "none" as const,
};

const RITE_OPTIONS: readonly DropdownOption<OfficeRite>[] = [
  { id: "One", label: "Rite I" },
  { id: "Two", label: "Rite II" },
];

// daily devotions (BCP pp. 136-140) replace each office in devotions mode.
type DevotionTab = Exclude<TabId, "litany">;

export const DEVOTIONS: Record<DevotionTab, OfficeId> = {
  morning: "devotions-morning",
  noonday: "devotions-noon",
  evening: "devotions-evening",
  compline: "devotions-close",
};

const TABS: { id: TabId; label: string }[] = [
  { id: "morning", label: "Morning" },
  { id: "noonday", label: "Noonday" },
  { id: "evening", label: "Evening" },
  { id: "compline", label: "Compline" },
];

// the Great Litany has no devotions-mode counterpart, so it joins the full
// office bar next to Compline but drops out when devotions are on
const TABS_1979: { id: TabId; label: string }[] = [
  ...TABS,
  { id: "litany", label: "The Litany" },
];

// an invisible bold twin reserves the label's widest metrics, so the visible
// text can bold on activate without reflowing the bar
function SteadyToggleText({ text, on }: { text: string; on: boolean }) {
  const styles = useThemedStyles(officeBarStyles);
  return (
    <View style={styles.steadyText}>
      <Text style={[styles.toggleText, styles.steadyTextGhost]}>{text}</Text>
      <Text
        style={[
          styles.toggleText,
          styles.steadyTextLabel,
          on && styles.toggleTextOn,
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

type OfficeTabsProps = {
  leading?: ReactNode;
  active: TabId;
  onSelect: (id: TabId) => void;
  date: CalendarDate;
  onPickDate: (date: CalendarDate) => void;
  showRubrics: boolean;
  onToggleRubrics: () => void;
  showSpeakers: boolean;
  onToggleSpeakers: () => void;
  devotions: boolean;
  onToggleDevotions: () => void;
  rite: OfficeRite;
  onRiteChange: (r: OfficeRite) => void;
  isMobile?: boolean;
  tocOpen?: boolean;
  onToggleToc?: () => void;
};

export function OfficeTabs({
  leading,
  active,
  onSelect,
  date,
  onPickDate,
  showRubrics,
  onToggleRubrics,
  showSpeakers,
  onToggleSpeakers,
  devotions,
  onToggleDevotions,
  rite,
  onRiteChange,
  isMobile = false,
  tocOpen = false,
  onToggleToc,
}: OfficeTabsProps) {
  const { edition } = useEdition();
  const styles = useThemedStyles(officeBarStyles);
  const { width } = useViewport();
  const tabs = useMemo(
    () =>
      edition === "1662ie"
        ? ([
            { id: "morning", label: "Morning" },
            { id: "evening", label: "Evening" },
            { id: "litany", label: "The Litany" },
          ] as const)
        : edition === "1928" && devotions
          ? ([
              { id: "morning", label: "Morning" },
              { id: "evening", label: "Evening" },
            ] as const)
          : edition === "1928"
            ? ([
                { id: "morning", label: "Morning" },
                { id: "evening", label: "Evening" },
                { id: "litany", label: "The Litany" },
              ] as const)
            : edition === "1962" && devotions
              ? ([
                  { id: "morning", label: "Morning" },
                  { id: "evening", label: "Evening" },
                ] as const)
              : edition === "1662"
                ? ([
                    { id: "morning", label: "Matins" },
                    { id: "evening", label: "Evensong" },
                    { id: "litany", label: "The Litany" },
                  ] as const)
                : edition === "1962"
                  ? ([
                      { id: "morning", label: "Morning" },
                      { id: "noonday", label: "Mid-day" },
                      { id: "evening", label: "Evening" },
                      { id: "compline", label: "Compline" },
                      { id: "litany", label: "The Litany" },
                    ] as const)
                  : devotions
                    ? TABS
                    : TABS_1979,
    [devotions, edition],
  );
  useEffect(() => {
    if (
      (edition === "1662ie" && !is1662ieOfficeTab(active)) ||
      (edition === "1662" && !is1662OfficeTab(active)) ||
      (edition === "1928" &&
        devotions &&
        active !== "morning" &&
        active !== "evening") ||
      (edition === "1928" &&
        !devotions &&
        active !== "morning" &&
        active !== "evening" &&
        active !== "litany") ||
      (edition === "1962" && !is1962OfficeTab(active)) ||
      (edition === "1962" &&
        devotions &&
        active !== "morning" &&
        active !== "evening")
    ) {
      onSelect("morning");
    }
  }, [active, devotions, edition, onSelect]);
  // the full row needs about 700px of bar, which a desktop window only has
  // from 900px with the sidebar open
  const tabsAsMenu = width < 900;
  // the reading toggles abbreviate first, then the bar's padding tightens
  const shortLabels = width < 640;
  const compact = width < WIDTH_COMPACT;
  const devotionsLabel =
    edition === "1962" || edition === "1928"
      ? width >= 640
        ? "Family Prayers"
        : width < 400
          ? "Family"
          : "Prayers"
      : width >= 640
        ? "Daily Devotions"
        : width < 400
          ? "Dev"
          : "Devotions";
  const showRite =
    edition !== "1662ie" &&
    edition !== "1662" &&
    edition !== "1928" &&
    edition !== "1962" &&
    !devotions &&
    (active === "morning" || active === "evening");
  const showDevotionsToggle = edition !== "1662ie" && edition !== "1662";
  return (
    <View style={[styles.bar, noSelect]}>
      <View style={[styles.tabsLeft, compact && styles.groupCompact]}>
        {leading}
        {showDevotionsToggle ? (
          <Pressable
            style={({ hovered }) => [
              styles.toggle,
              styles.modeToggle,
              compact && styles.itemCompact,
              hovered && styles.tabHover,
              devotions && styles.modeToggleOn,
            ]}
            onPress={onToggleDevotions}
            accessibilityRole="button"
            accessibilityState={{ selected: devotions }}
            accessibilityLabel={
              edition === "1962" ? "Family Prayers" : "Daily Devotions"
            }
          >
            <SteadyToggleText text={devotionsLabel} on={devotions} />
          </Pressable>
        ) : null}
        {tabsAsMenu ? (
          <BarDropdown
            value={active}
            options={tabs}
            onChange={onSelect}
            align="start"
            accent
            plain
            steadyWidth
            accessibilityLabel="Office"
          />
        ) : (
          tabs.map((t) => {
            const isActive = active === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => onSelect(t.id)}
                style={({ hovered }) => [
                  styles.tab,
                  compact && styles.itemCompact,
                  hovered && styles.tabHover,
                ]}
              >
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })
        )}
      </View>
      <View style={[styles.togglesRight, compact && styles.groupCompact]}>
        <OfficeDatePicker date={date} onPickDate={onPickDate} />
        <Pressable
          style={({ hovered }) => [
            styles.toggle,
            compact && styles.itemCompact,
            hovered && styles.tabHover,
          ]}
          onPress={onToggleRubrics}
          accessibilityRole="button"
          accessibilityState={{ selected: showRubrics }}
          accessibilityLabel="Rubrics"
        >
          <SteadyToggleText
            text={shortLabels ? "Rubr" : "Rubrics"}
            on={showRubrics}
          />
        </Pressable>
        <Pressable
          style={({ hovered }) => [
            styles.toggle,
            compact && styles.itemCompact,
            hovered && styles.tabHover,
          ]}
          onPress={onToggleSpeakers}
          accessibilityRole="button"
          accessibilityState={{ selected: showSpeakers }}
          accessibilityLabel="Speakers"
        >
          <SteadyToggleText
            text={shortLabels ? "Spk" : "Speakers"}
            on={showSpeakers}
          />
        </Pressable>
        {showRite ? (
          <BarDropdown
            value={rite}
            options={RITE_OPTIONS}
            onChange={onRiteChange}
            accent
            steadyWidth
            accessibilityLabel="Office rite"
          />
        ) : null}
        {isMobile && onToggleToc ? (
          <TocChip open={tocOpen} onToggle={onToggleToc} compact bare />
        ) : null}
      </View>
    </View>
  );
}

export type { TabId };
