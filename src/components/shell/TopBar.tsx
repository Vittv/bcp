import { useRef, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { useEdition } from "../../context/EditionContext";
import { usePalette } from "../../context/PaletteContext";
import { useTheme } from "../../context/ThemeContext";

import { feastBySlug } from "../../lib/calendar/feastsByTradition";
import { seasonLabel } from "../../lib/calendar/observances";
import {
  sanctoraleBySlug,
  sanctoraleTitle,
} from "../../lib/calendar/sanctorale";
import { traditionForEdition } from "../../lib/calendar/tradition";
import type { Season } from "../../lib/calendar/types";
import { IS_MACOS_TAURI, IS_TAURI } from "../../lib/desktop";
import { useThemedStyles, useThemeVar } from "../../lib/theme/themedStyles";
import {
  MAX_FONT_PX,
  MIN_FONT_PX,
  stepFontSize,
} from "../../lib/typography/sizes";
import { useViewport } from "../../lib/viewport";
import {
  decorationFor,
  type ResolvedWindowControlStyle,
} from "../../lib/windowDecorations";
import { HOTKEY_MOD } from "../../screens/reference/shared";
import { Dropdown, DropdownItem } from "../dropdown";
import { useSaintPopover } from "../office/SaintPopover";
import {
  MagnifierIcon,
  MoonIcon,
  Share2Icon,
  SunIcon,
  SystemIcon,
} from "./Icon";
import { Tooltip } from "./Tooltip";
import {
  DRAG_DATA,
  formatHolyDay,
  useWindowControlsOverlay,
  WCO_DATA,
  WCO_STOP,
} from "./TopBar.helpers";
import { CROSS_ICON, noSelect, topBarStyles } from "./TopBar.styles";
import { WindowControls } from "./WindowControls";

const EDITIONS = ["1979", "1928", "1662", "1962", "1662ie"] as const;

type TopBarProps = {
  isMobile: boolean;
  season: Season;
  daysUntilNext: number;
  nextSeason: string;
  // the day's holy day for the active edition; linked only when a matching page exists
  holyDay?: { label: string; slug?: string } | string | null;
  // resolved window-control style; undefined until the shell loads the choice
  windowControlStyle?: ResolvedWindowControlStyle;
};

export function TopBar({
  isMobile,
  season,
  daysUntilNext,
  nextSeason,
  holyDay,
  windowControlStyle = "none",
}: TopBarProps) {
  const { edition, setEdition } = useEdition();
  const { mode, setMode, fontPx, setFontPx, tokens, uiScale } = useTheme();
  const styles = useThemedStyles(topBarStyles);
  const v = useThemeVar();
  const { openSaint } = useSaintPopover();
  const palette = usePalette();
  const wco = useWindowControlsOverlay();
  const shareRef = useRef<View>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // the same ladder the Settings slider steps through, shown in px
  const sizeLabel = `${fontPx}px`;
  const atMinSize = fontPx <= MIN_FONT_PX;
  const atMaxSize = fontPx >= MAX_FONT_PX;

  // the bar sheds segments by measured width, widest first, so a narrow
  // desktop collapses like a phone: cap, then countdown. the size readout
  // stays put: it is the only feedback for what A−/A+ just did.
  const { compact } = useViewport();
  // a scaled-up mobile bar has no room for the season name; the edition chip
  // then sits directly beside the cross icon
  const showSeasonLabel = !isMobile || uiScale <= 1;

  // longer edition ids get a tighter chevron slot and smaller menu text
  const longEditionLabel = edition.length > 4;

  const showingControls = IS_TAURI && !wco && windowControlStyle !== "none";
  const decoration = decorationFor(windowControlStyle);
  const nativeMac = IS_MACOS_TAURI && windowControlStyle === "macos";
  const showCustomControls = showingControls && !nativeMac;
  const controlsOnLeft = decoration.side === "left";

  // on a feast of a saint, the countdown gives way to the feast name so
  // the day's observance is visible at a glance; it's a single source of
  // truth (the office data), rendered nowhere else in the chrome
  const holyDaySlug =
    typeof holyDay === "string" ? holyDay : (holyDay?.slug ?? undefined);
  const holyDayFeast = holyDaySlug ? feastBySlug(holyDaySlug) : undefined;
  const holyDayTraditionObs = holyDayFeast?.observations.find(
    (o) => o.tradition === traditionForEdition(edition),
  );
  const holyDayLabel =
    typeof holyDay === "string"
      ? (holyDayTraditionObs?.name ??
        sanctoraleTitle(holyDay) ??
        formatHolyDay(holyDay))
      : (holyDay?.label ?? null);
  const holyDayOpenable =
    !!holyDaySlug && (!!holyDayFeast || !!sanctoraleBySlug(holyDaySlug));

  return (
    <View
      style={[
        styles.bar,
        noSelect,
        showCustomControls && controlsOnLeft && styles.barCustomLeft,
      ]}
      dataSet={wco ? WCO_DATA : IS_TAURI ? DRAG_DATA : undefined}
    >
      {nativeMac && (
        <View style={styles.macGap} dataSet={wco ? WCO_STOP : undefined} />
      )}
      {showCustomControls && controlsOnLeft ? (
        <WindowControls style={windowControlStyle} />
      ) : null}

      <View
        style={styles.seasonLabel}
        dataSet={IS_TAURI ? DRAG_DATA : undefined}
      >
        <Image
          source={CROSS_ICON}
          tintColor={tokens.textSecondary}
          style={styles.appIcon}
          resizeMode="contain"
          accessibilityLabel="BCP"
        />
        {showSeasonLabel ? (
          <Text
            style={styles.seasonText}
            numberOfLines={1}
            dataSet={IS_TAURI ? DRAG_DATA : undefined}
          >
            {seasonLabel(season, edition)}
          </Text>
        ) : null}
        {!compact && (holyDayLabel || daysUntilNext > 0) && (
          <>
            <Text style={styles.countdownSep}>•</Text>
            {holyDayLabel ? (
              holyDayOpenable ? (
                <Pressable
                  style={({ hovered }) => [
                    styles.countdown,
                    hovered && styles.countdownHover,
                  ]}
                  onPress={() => holyDaySlug && openSaint(holyDaySlug)}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${holyDayLabel} in Holy Days`}
                  dataSet={wco ? WCO_STOP : IS_TAURI ? DRAG_DATA : undefined}
                >
                  <Text
                    style={styles.countdownText}
                    numberOfLines={1}
                    dataSet={wco ? WCO_STOP : IS_TAURI ? DRAG_DATA : undefined}
                  >
                    {holyDayLabel}
                  </Text>
                </Pressable>
              ) : (
                <Text
                  style={styles.countdownText}
                  dataSet={IS_TAURI ? DRAG_DATA : undefined}
                >
                  {holyDayLabel}
                </Text>
              )
            ) : (
              <Text
                style={styles.countdownText}
                dataSet={IS_TAURI ? DRAG_DATA : undefined}
              >
                {daysUntilNext}d to {nextSeason}
              </Text>
            )}
          </>
        )}
        <View
          style={[
            styles.editionChip,
            !showSeasonLabel && styles.editionChipBesideCross,
          ]}
        >
          <Dropdown
            triggerLabel={edition}
            accessibilityLabel="Prayer book edition"
            width={58}
            centered
            plain
            triggerTextStyle={styles.editionYear}
            chevronSlotStyle={longEditionLabel && styles.editionChevronSlotLong}
            // inline so the sheet stays solid whatever the class engine does
            menuStyle={{ backgroundColor: tokens.bg }}
          >
            {EDITIONS.map((id) => (
              <DropdownItem
                key={id}
                label={id}
                selected={id === edition}
                centered
                textStyle={id.length > 4 && styles.editionItemTextLong}
                onPress={() => setEdition(id)}
              />
            ))}
          </Dropdown>
        </View>
      </View>

      <View
        style={styles.controls}
        dataSet={wco ? WCO_STOP : IS_TAURI ? DRAG_DATA : undefined}
      >
        <Pressable
          ref={shareRef}
          dataSet={{ bcpBtn: "" }}
          style={({ hovered, pressed }) => [
            styles.searchBtn,
            hovered && !pressed && styles.hover,
            pressed && styles.pressed,
          ]}
          onPress={() => {
            const url =
              typeof window !== "undefined" ? window.location.href : "";
            if (url) {
              void navigator.clipboard?.writeText(url);
              setShareCopied(true);
              setTimeout(() => setShareCopied(false), 1500);
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Share current page link"
        >
          {({ hovered, pressed }) => (
            <>
              <Share2Icon
                size={15}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
              {shareCopied ? (
                <Tooltip label="Copied" visible anchorRef={shareRef} />
              ) : hovered ? (
                <Tooltip
                  label="Share current page link"
                  placement="below"
                  visible={!pressed}
                  anchorRef={shareRef}
                />
              ) : null}
            </>
          )}
        </Pressable>
        <Pressable
          dataSet={{ bcpBtn: "" }}
          style={({ hovered, pressed }) => [
            styles.searchBtn,
            hovered && !pressed && styles.hover,
            pressed && styles.pressed,
          ]}
          onPress={() => palette.open("search")}
          accessibilityRole="button"
          accessibilityLabel="Search the whole prayer book"
        >
          {({ hovered, pressed }) => (
            <>
              <MagnifierIcon
                size={15}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
              <Tooltip
                label="Search"
                keybind={`${HOTKEY_MOD} K`}
                placement="below"
                visible={hovered && !pressed}
              />
            </>
          )}
        </Pressable>

        <View style={styles.fontControl}>
          {/* keyed by the value so each change replays the pop */}
          <Text
            key={sizeLabel}
            dataSet={{ bcpSizeBump: "" }}
            style={styles.fontSizeLabel}
          >
            {sizeLabel}
          </Text>
          <Pressable
            dataSet={{ bcpBtn: "" }}
            style={({ hovered, pressed }) => [
              styles.fontBtn,
              hovered && !pressed && styles.hover,
              pressed && styles.pressed,
              atMinSize && styles.fontBtnDisabled,
            ]}
            onPress={() => setFontPx(stepFontSize(fontPx, -1))}
            disabled={atMinSize}
            accessibilityRole="button"
            accessibilityLabel="Decrease text size"
            accessibilityState={{ disabled: atMinSize }}
          >
            {({ hovered, pressed }) => (
              <>
                <Text style={styles.controlText}>A−</Text>
                <Tooltip
                  label="Decrease text size"
                  keybind={`${HOTKEY_MOD} -`}
                  placement="below"
                  visible={hovered && !pressed}
                />
              </>
            )}
          </Pressable>
          <Pressable
            dataSet={{ bcpBtn: "" }}
            style={({ hovered, pressed }) => [
              styles.fontBtn,
              hovered && !pressed && styles.hover,
              pressed && styles.pressed,
              atMaxSize && styles.fontBtnDisabled,
            ]}
            onPress={() => setFontPx(stepFontSize(fontPx, 1))}
            disabled={atMaxSize}
            accessibilityRole="button"
            accessibilityLabel="Increase text size"
            accessibilityState={{ disabled: atMaxSize }}
          >
            {({ hovered, pressed }) => (
              <>
                <Text style={styles.controlText}>A+</Text>
                <Tooltip
                  label="Increase text size"
                  keybind={`${HOTKEY_MOD} +`}
                  placement="below"
                  visible={hovered && !pressed}
                />
              </>
            )}
          </Pressable>
        </View>

        <Pressable
          dataSet={{ bcpBtn: "" }}
          style={({ hovered, pressed }) => [
            styles.themeBtn,
            hovered && !pressed && styles.hover,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            setMode(
              mode === "light" ? "dark" : mode === "dark" ? "system" : "light",
            )
          }
          accessibilityRole="button"
          accessibilityLabel={`Theme: ${mode}. Switch theme`}
        >
          {({ hovered }) =>
            mode === "light" ? (
              <SunIcon
                size={16}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
            ) : mode === "dark" ? (
              <MoonIcon
                size={16}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
            ) : (
              <SystemIcon
                size={16}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
            )
          }
        </Pressable>
      </View>

      {showCustomControls && !controlsOnLeft ? (
        <WindowControls style={windowControlStyle} />
      ) : null}
    </View>
  );
}
