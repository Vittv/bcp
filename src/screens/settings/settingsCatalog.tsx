import type { ReactNode } from "react";
import {
  BibleIcon,
  BookIcon,
  DesktopIcon,
  DownloadIcon,
  FileTextIcon,
  HelpIcon,
  InfoIcon,
  SunIcon,
  TypographyIcon,
} from "../../components/shell/Icon";
import type { ModalType } from "../../components/shell/Sidebar";
import { type SettingsSectionId, visibleSettings } from "../../lib/settings";

export type SectionId = SettingsSectionId;

export const SECTION_ICONS: Record<SectionId, ReactNode> = {
  appearance: <SunIcon size={15} />,
  typography: <TypographyIcon size={15} />,
  office: <BookIcon size={15} />,
  bible: <BibleIcon size={15} />,
  desktop: <DesktopIcon size={15} />,
  install: <DownloadIcon size={15} />,
  sources: <FileTextIcon size={15} />,
  about: <InfoIcon size={15} />,
  help: <HelpIcon size={15} />,
};

// section order, split into blocks that a hairline separates. the blocks
// carry no titles, matching the nav sidebar's dividers
export const SECTION_BLOCKS: SectionId[][] = [
  ["appearance", "typography"],
  ["office", "bible"],
  ["desktop"],
  ["install", "help", "sources", "about"],
];

// every sidebar entry point and palette run lands directly as its section;
// the bare settings button returns null so phones start on the section list
// and desktop falls back to the first category. hidden sections (install on
// a desktop build, desktop in a browser tab) never appear as a landing spot
export function requestedSection(
  modal: ModalType | SettingsSectionId | undefined,
): SectionId | null {
  // settings and changelog are shell modals, not settings sections, so they
  // land on the default (null) instead of a nonexistent row
  if (!modal || modal === "settings" || modal === "changelog") return null;
  return modal;
}

export const visibleCategories = () =>
  visibleSettings().map((s) => ({ ...s, icon: SECTION_ICONS[s.id] }));
