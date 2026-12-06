import type { ReactNode } from "react";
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
} from "../../components/shell/Icon";
import { useThemedStyles, useThemeVar } from "../../lib/theme/themedStyles";
import { SettingsSearch } from "./SettingsUi";
import type { SectionId } from "./settingsCatalog";
import { settingsStyles as styleDef } from "./settingsStyles";

type Category = {
  id: SectionId;
  title: string;
  description: string;
  railTitle?: string;
  icon: ReactNode;
};

type Props = {
  mobile: boolean;
  onClose: () => void;
  query: string;
  setQuery: (q: string) => void;
  blocks: SectionId[][];
  categories: Category[];
  activeCategory: SectionId | null;
  setActiveCategory: (id: SectionId | null) => void;
  active: Category | undefined;
  contentFor: (id: SectionId | undefined) => ReactNode;
};

export function SettingsLayout({
  mobile,
  onClose,
  query,
  setQuery,
  blocks,
  categories,
  activeCategory,
  setActiveCategory,
  active,
  contentFor,
}: Props) {
  const styles = useThemedStyles(styleDef);
  const v = useThemeVar();
  const visible = categories;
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
                <Text style={styles.mobileHeadTitle}>Settings</Text>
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
              <View style={styles.mobileHeadSearch}>
                <SettingsSearch query={query} onChange={setQuery} />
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
                  {mobileActive?.railTitle ?? mobileActive?.title}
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
                  <Text style={styles.paneTitle}>{mobileActive?.title}</Text>
                  <Text style={styles.paneDescription}>
                    {mobileActive?.description}
                  </Text>
                </View>
                {contentFor(mobileActive?.id)}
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
