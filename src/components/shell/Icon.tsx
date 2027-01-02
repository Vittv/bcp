import { type CSSProperties, createElement } from "react";
import { GLYPHS } from "./icons.lucide.generated";

type IconProps = {
  size?: number;
  strokeWidth?: number;
  color?: string;
  style?: CSSProperties;
};

// ui icons are a vendored subset of lucide glyphs (24x24 grid, 2px stroke)
// in icons.lucide.generated.ts; only the glyphs the app uses are bundled.

// inline svg builder: renders to a real DOM <svg> (the app is web/PWA plus
// the Tauri webview), inherits color via currentColor, and rasterizes at 2x
// then scales down to `size` px so strokes read sharp; stroke weight
// defaults to 2 for a confident outline at chrome sizes.
function icon(
  size: number,
  strokeWidth: number,
  color: string | undefined,
  style: CSSProperties | undefined,
  children: React.ReactNode,
): React.ReactElement {
  return createElement(
    "span",
    {
      style: {
        display: "inline-flex",
        color,
        ...style,
      },
    },
    createElement(
      "svg",
      {
        width: size * 2,
        height: size * 2,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
        style: { width: size, height: size },
      },
      children,
    ),
  );
}

// one vendored glyph under bcp's usual props, rendered through the same
// 2x supersampled svg as the hand-rolled icons
function glyph(name: string) {
  return function IconWrapper({
    size = 16,
    strokeWidth = 2,
    color,
    style,
  }: IconProps) {
    const nodes = GLYPHS[name];
    if (!nodes) {
      throw new Error(`unknown icon glyph: ${name}`);
    }
    return icon(
      size,
      strokeWidth,
      color,
      style,
      nodes.map(([tag, attrs], index) =>
        createElement(tag, { ...attrs, key: index }),
      ),
    );
  };
}

export const DownloadIcon = glyph("Download");
export const CoffeeIcon = glyph("Coffee");
export const FileTextIcon = glyph("FileText");
export const SettingsIcon = glyph("Settings");
export const SparklesIcon = glyph("Sparkles");
export const SunIcon = glyph("Sun");
export const MoonIcon = glyph("Moon");
export const SystemIcon = glyph("DeviceDesktop");
export const BookIcon = glyph("Book");
export const BookmarkIcon = glyph("Bookmark");
export const BibleIcon = glyph("Bible");
export const DesktopIcon = glyph("DeviceLaptop");
export const InfoIcon = glyph("InfoCircle");
export function SidebarIcon({
  size = 16,
  strokeWidth = 2,
  color,
  style,
  open = true,
}: IconProps & { open?: boolean }) {
  const chipW = open ? 6 : 3.5;
  return icon(size, strokeWidth, color, style, [
    createElement("rect", {
      x: 0.5,
      y: 3,
      width: 23,
      height: 18,
      rx: 4.5,
      key: 0,
    }),
    createElement("rect", {
      x: 3,
      y: 5.5,
      width: chipW,
      height: 13,
      rx: 1.25,
      fill: "currentColor",
      stroke: "none",
      key: 1,
    }),
  ]);
}
export function PanelRightIcon({
  size = 16,
  strokeWidth = 2,
  color,
  style,
  open = true,
}: IconProps & { open?: boolean }) {
  const chipW = open ? 6 : 3.5;
  return icon(size, strokeWidth, color, style, [
    createElement("rect", {
      x: 0.5,
      y: 3,
      width: 23,
      height: 18,
      rx: 4.5,
      key: 0,
    }),
    createElement("rect", {
      x: 20.5 - chipW,
      y: 5.5,
      width: chipW,
      height: 13,
      rx: 1.25,
      fill: "currentColor",
      stroke: "none",
      key: 1,
    }),
  ]);
}

export const TocIcon = glyph("List");
export const CloseIcon = glyph("X");
export const HelpIcon = glyph("Help");
export const GithubIcon = glyph("BrandGithub");
export const CopyIcon = glyph("Copy");
export const CheckIcon = glyph("Check");
export const ChevronLeftIcon = glyph("ChevronLeft");
export const ChevronRightIcon = glyph("ChevronRight");
export const MagnifierIcon = glyph("Search");
export const Share2Icon = glyph("Share2");
export const ListIcon = glyph("List");
export const CalendarIcon = glyph("Calendar");
export const ClockIcon = glyph("Clock");
export const MusicIcon = glyph("Music");
export const StarIcon = glyph("Star");
export const CrownIcon = glyph("Crown");
export const CrossIcon = glyph("Cross");
export const TypographyIcon = glyph("Typography");
export const DiscordIcon = glyph("BrandDiscord");
export const WifiOffIcon = glyph("WifiOff");
export const PrinterIcon = glyph("Printer");
