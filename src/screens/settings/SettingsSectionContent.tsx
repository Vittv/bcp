import type { ReactNode } from "react";
import { HelpScreen } from "../../components/shell/HelpScreen";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { useTheme } from "../../context/ThemeContext";
import { useTranslation } from "../../context/TranslationContext";
import type { SettingsSectionId } from "../../lib/settings";
import type { useUpdateStatus } from "../../lib/updater";
import type { WindowControlStyleId } from "../../lib/windowDecorations";
import { AboutScreen } from "../AboutScreen";
import { InstallScreen } from "../InstallScreen";
import { SourcesScreen } from "../SourcesScreen";
import { AppearanceSettings } from "./AppearanceSettings";
import { BibleSettingsPanel } from "./BibleSettings";
import { DesktopSettingsPanel } from "./DesktopSettings";
import { OfficeSettingsPanel } from "./OfficeSettings";
import { TypographySettings } from "./TypographySettings";

type SectionId = SettingsSectionId;

export function SettingsSectionContent({
  id,
  showWindowControls,
  windowControlStyle,
  onWindowControlStyleChange,
  updater,
}: {
  id: SectionId | undefined;
  showWindowControls: boolean;
  windowControlStyle: WindowControlStyleId;
  onWindowControlStyleChange?: (style: WindowControlStyleId) => void;
  updater: ReturnType<typeof useUpdateStatus>;
}): ReactNode {
  const theme = useTheme();
  const { translation, setTranslation } = useTranslation();
  const office = useOfficeSettings();

  switch (id) {
    case "appearance":
      return (
        <AppearanceSettings
          mode={theme.mode}
          setMode={theme.setMode}
          theme={theme.theme}
          setTheme={theme.setTheme}
          resolved={theme.resolved}
          uiScale={theme.uiScale}
          setUiScale={theme.setUiScale}
        />
      );
    case "typography":
      return (
        <TypographySettings
          fontPx={theme.fontPx}
          setFontPx={theme.setFontPx}
          interfaceFont={theme.interfaceFont}
          setInterfaceFont={theme.setInterfaceFont}
          headingFont={theme.headingFont}
          setHeadingFont={theme.setHeadingFont}
          subheadingFont={theme.subheadingFont}
          minheadingFont={theme.minheadingFont}
          setSubheadingFont={theme.setSubheadingFont}
          setMinheadingFont={theme.setMinheadingFont}
          readingFont={theme.readingFont}
          setReadingFont={theme.setReadingFont}
          interfaceFaces={theme.interfaceFaces}
          headingFaces={theme.headingFaces}
          subheadingFaces={theme.subheadingFaces}
          minheadingFaces={theme.minheadingFaces}
          readingFaces={theme.readingFaces}
          illuminatedDropCaps={theme.illuminatedDropCaps}
          setIlluminatedDropCaps={theme.setIlluminatedDropCaps}
          allCaps={theme.allCaps}
          setAllCaps={theme.setAllCaps}
          onResetFonts={() => {
            theme.resetInterfaceFont();
            theme.resetHeadingFont();
            theme.resetSubheadingFont();
            theme.resetMinheadingFont();
            theme.resetReadingFont();
          }}
        />
      );
    case "office":
      return (
        <OfficeSettingsPanel
          showRubrics={office.showRubrics}
          setShowRubrics={office.setShowRubrics}
          showSpeakers={office.showSpeakers}
          setShowSpeakers={office.setShowSpeakers}
          showSections={office.showSections}
          setShowSections={office.setShowSections}
          devotions={office.devotions}
          setDevotions={office.setDevotions}
          rite={office.rite}
          setRite={office.setRite}
        />
      );
    case "bible":
      return (
        <BibleSettingsPanel
          translation={translation}
          setTranslation={setTranslation}
        />
      );
    case "desktop":
      return (
        <DesktopSettingsPanel
          showWindowControls={showWindowControls}
          windowControlStyle={windowControlStyle}
          onWindowControlStyleChange={onWindowControlStyleChange}
          status={updater.status}
          version={updater.version}
          message={updater.message}
          check={updater.check}
          install={updater.install}
        />
      );
    case "install":
      return <InstallScreen />;
    case "sources":
      return <SourcesScreen />;
    case "about":
      return <AboutScreen />;
    case "help":
      return <HelpScreen />;
    default:
      return null;
  }
}
