import { type ReactNode, useEffect, useState } from "react";
import type { ModalType } from "../components/shell/Sidebar";
import { filterSearch } from "../lib/search";
import type { SettingsSectionId } from "../lib/settings";
import { useThemedStyles, useThemeVar } from "../lib/theme/themedStyles";
import { useUpdateStatus } from "../lib/updater";
import type { WindowControlStyleId } from "../lib/windowDecorations";
import { SettingsLayout } from "./settings/SettingsLayout";
import { SettingsSectionContent } from "./settings/SettingsSectionContent";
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
  const _styles = useThemedStyles(styleDef);
  const _v = useThemeVar();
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

  return (
    <SettingsLayout
      mobile={mobile}
      onClose={onClose}
      query={query}
      setQuery={setQuery}
      blocks={blocks}
      categories={categories}
      activeCategory={activeCategory}
      setActiveCategory={setActiveCategory}
      active={active}
      contentFor={contentFor}
    />
  );
}
