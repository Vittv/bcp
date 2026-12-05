import { type ReactNode, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
} from "../components/shell/Icon";
import type { ModalType } from "../components/shell/Sidebar";
import { filterSearch } from "../lib/search";
import type { SettingsSectionId } from "../lib/settings";
import { useThemedStyles, useThemeVar } from "../lib/theme/themedStyles";
import { useUpdateStatus } from "../lib/updater";
import type { WindowControlStyleId } from "../lib/windowDecorations";
import { SettingsSectionContent } from "./settings/SettingsSectionContent";
import { SettingsSearch } from "./settings/SettingsUi";
import {
  requestedSection,
  SECTION_BLOCKS,
  type SectionId,
  visibleCategories,
} from "./settings/settingsCatalog";
import {
  loadLastSection,
  persistLastSection,
} from "./settings/settingsSession";
import { settingsStyles as styleDef } from "./settings/settingsStyles";

type SettingsScreenProps = {
  // phones replace the rail with a settings list that drills into sections;
  // the modal turns sheet-like
  mobile?: boolean;
  onClose: () => void;
  // the sidebar button or global palette that opened the modal lands on
  // this section
  initialSection?: ModalType | SettingsSectionId;
  // window controls are a tauri-shell setting, hidden in a browser tab
  showWindowControls?: boolean;
  windowControlStyle?: WindowControlStyleId;
  onWindowControlStyleChange?: (style: WindowControlStyleId) => void;
};

export function SettingsScreen({
  mobile = false,
  onClose,
  initialSection: requested,
  showWindowControls = false,
  windowControlStyle = "system",
  onWindowControlStyleChange,
}: SettingsScreenProps) {
  const styles = useThemedStyles(styleDef);
  const v = useThemeVar();
  const visible = visibleCategories();
  const [activeCategory, setActiveCategory] = useState<SectionId | null>(() => {
    const requestedId = requestedSection(requested);
    if (requestedId !== null) {
      return visible.some((c) => c.id === requestedId)
        ? requestedId
        : "appearance";
    }
    // no explicit target: reopen where the user last was this session. a
    // stored id that no longer names a visible section is ignored
    const last = loadLastSection();
    const recalled = last ? visible.find((c) => c.id === last) : undefined;
    if (recalled) return recalled.id;
    // otherwise phones land on the section list; desktop on the first category
    return mobile ? null : "appearance";
  });

  const updater = useUpdateStatus();
  const [query, setQuery] = useState("");

  const categories = filterSearch(query, visibleCategories());
  const blocks = SECTION_BLOCKS.map((ids) =>
    ids.filter((id) => categories.some((c) => c.id === id)),
  ).filter((ids) => ids.length > 0);

  const active =
    categories.find((c) => c.id === activeCategory) ?? categories[0];

  // remember the open section for the rest of the session, so a bare reopen
  // lands where the user left; backing out to the phone list keeps the last one
  useEffect(() => {
    if (activeCategory) persistLastSection(activeCategory);
  }, [activeCategory]);

  const contentFor = (id: SectionId | undefined): ReactNode => (
    <SettingsSectionContent
      id={id}
      showWindowControls={showWindowControls}
      windowControlStyle={windowControlStyle}
      onWindowControlStyleChange={onWindowControlStyleChange}
      updater={updater}
    />
  );

  // phones only reach this branch with a section open, so the active
  // category is always a real section
  const mobileActive =
    visible.find((c) => c.id === activeCategory) ?? visible[0];

  // SAFETY: the rail icon wrapper carries `color` (so the svg strokes inherit
  // it via currentColor), which RN's ViewStyle type rejects; it is a plain
  // ViewStyle at runtime.
  const railIconStyle = (active: boolean): StyleProp<ViewStyle> =>
    [styles.railIcon, active && styles.railIconActive] as StyleProp<ViewStyle>;

  return (
    <View style={styles.frame}>
      <View style={mobile ? styles.chromeMobile : styles.chrome}>
        {mobile ? (
          activeCategory === null ? (
            <>
              <View style={styles.mobileHead}>
                <View style={styles.mobileHeadSearch}>
                  <SettingsSearch query={query} onChange={setQuery} />
                </View>
                <Pressable
                  onPress={onClose}
                  style={({ hovered }) => [
                    styles.paneCloseBtn,
                    hovered && styles.paneCloseBtnHover,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Close settings"
                >
                  {({ hovered }) => (
                    <CloseIcon
                      size={16}
                      color={
                        hovered ? v("var(--text)") : v("var(--text-secondary)")
                      }
                    />
                  )}
                </Pressable>
              </View>
              {blocks.length > 0 ? (
                <ScrollView
                  style={styles.mobileList}
                  showsVerticalScrollIndicator={false}
                >
                  {blocks.map((ids, blockIdx) => (
                    <View key={ids.join("-")}>
                      {blockIdx > 0 ? (
                        <View style={styles.mobileDivider} />
                      ) : null}
                      {ids.map((id) => {
                        const cat =
                          categories.find((c) => c.id === id) ?? categories[0];
                        return (
                          <Pressable
                            key={id}
                            onPress={() => setActiveCategory(id)}
                            style={({ hovered }) => [
                              styles.mobileRow,
                              hovered && styles.mobileRowHover,
                            ]}
                          >
                            <View style={railIconStyle(false)}>{cat.icon}</View>
                            <Text
                              style={styles.mobileRowLabel}
                              numberOfLines={1}
                            >
                              {cat.railTitle ?? cat.title}
                            </Text>
                            <ChevronRightIcon
                              size={14}
                              color={v("var(--text-secondary)")}
                            />
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <Text style={styles.mobileEmpty}>
                  No settings match the search.
                </Text>
              )}
            </>
          ) : (
            <>
              <View style={styles.mobileHead}>
                <Pressable
                  onPress={() => setActiveCategory(null)}
                  style={({ hovered }) => [
                    styles.backButton,
                    hovered && styles.backButtonHover,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Back to settings"
                >
                  {({ hovered }) => (
                    <>
                      <ChevronLeftIcon
                        size={14}
                        color={
                          hovered
                            ? v("var(--text)")
                            : v("var(--text-secondary)")
                        }
                      />
                      <Text
                        style={[
                          styles.backText,
                          hovered && styles.backTextHover,
                        ]}
                      >
                        Settings
                      </Text>
                    </>
                  )}
                </Pressable>
                <Text style={styles.mobileHeadTitle} numberOfLines={1}>
                  {mobileActive.railTitle ?? mobileActive.title}
                </Text>
                <Pressable
                  onPress={onClose}
                  style={({ hovered }) => [
                    styles.paneCloseBtn,
                    hovered && styles.paneCloseBtnHover,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Close settings"
                >
                  {({ hovered }) => (
                    <CloseIcon
                      size={16}
                      color={
                        hovered ? v("var(--text)") : v("var(--text-secondary)")
                      }
                    />
                  )}
                </Pressable>
              </View>
              <ScrollView
                style={styles.paneScroll}
                contentContainerStyle={styles.mobilePaneScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.paneIntro}>
                  <Text style={styles.paneTitle}>{mobileActive.title}</Text>
                  <Text style={styles.paneDescription}>
                    {mobileActive.description}
                  </Text>
                </View>
                {contentFor(mobileActive.id)}
              </ScrollView>
            </>
          )
        ) : (
          <>
            <View style={styles.rail}>
              <View style={styles.railHead}>
                <SettingsSearch query={query} onChange={setQuery} />
              </View>
              <ScrollView style={styles.railScroll}>
                {blocks.map((ids, blockIdx) => (
                  <View key={ids.join("-")}>
                    {blockIdx > 0 ? <View style={styles.railDivider} /> : null}
                    {ids.map((id) => {
                      const cat =
                        categories.find((c) => c.id === id) ?? categories[0];
                      const activeRow = active?.id === id;
                      return (
                        <Pressable
                          key={id}
                          onPress={() => setActiveCategory(id)}
                          style={({ hovered }) => [
                            styles.railRow,
                            hovered && styles.railRowHover,
                          ]}
                        >
                          <View style={railIconStyle(activeRow)}>
                            {cat.icon}
                          </View>
                          <Text
                            style={[
                              styles.railRowLabel,
                              activeRow && styles.railRowLabelActive,
                            ]}
                            numberOfLines={1}
                          >
                            {cat.railTitle ?? cat.title}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>
              <View style={styles.railFoot}>
                <Text style={styles.railFootText}>
                  Settings save automatically on this device.
                </Text>
              </View>
            </View>

            <View style={styles.pane}>
              <View style={styles.paneHead}>
                <Text style={styles.eyebrow} numberOfLines={1}>
                  {active ? (active.railTitle ?? active.title) : "Search"}
                </Text>
                <Pressable
                  onPress={onClose}
                  style={({ hovered }) => [
                    styles.paneCloseBtn,
                    hovered && styles.paneCloseBtnHover,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Close settings"
                >
                  {({ hovered }) => (
                    <CloseIcon
                      size={16}
                      color={
                        hovered ? v("var(--text)") : v("var(--text-secondary)")
                      }
                    />
                  )}
                </Pressable>
              </View>
              <ScrollView
                style={styles.paneScroll}
                contentContainerStyle={styles.paneScrollContent}
                showsVerticalScrollIndicator={false}
              >
                {active ? (
                  <>
                    <View style={styles.paneIntro}>
                      <Text style={styles.paneTitle}>{active.title}</Text>
                      <Text style={styles.paneDescription}>
                        {active.description}
                      </Text>
                    </View>
                    {contentFor(active?.id)}
                  </>
                ) : (
                  <Text style={styles.noMatches}>
                    No settings match the search.
                  </Text>
                )}
              </ScrollView>
            </View>
          </>
        )}
      </View>
    </View>
  );
}
