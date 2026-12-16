import {
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
// @ts-expect-error web-only portal to escape scroll clipping
import { createPortal } from "react-dom";
import {
  Platform,
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { type BcpEdition, useEdition } from "../../context/EditionContext";
import { IS_STANDALONE, IS_TAURI } from "../../lib/desktop";
import { openExternal } from "../../lib/openExternal";
import { DISCORD_URL, KO_FI_URL } from "../../lib/release";
import { useThemedStyles, useThemeVar } from "../../lib/theme/themedStyles";
import { useAppVersion } from "../../lib/version";
import { registerEsc } from "./AppModal";
import { Chevron } from "./Chevron";
import {
  CoffeeIcon,
  DiscordIcon,
  DownloadIcon,
  FileTextIcon,
  GithubIcon,
  HelpIcon,
  InfoIcon,
  SettingsIcon,
  SidebarIcon,
} from "./Icon";
import {
  type ModalType,
  NAV,
  noSelect,
  type PageId,
  REPO_URL,
  SECTIONS,
  type SidebarDetail,
} from "./Sidebar.model";
import { sidebarStyles } from "./Sidebar.styles";

const IS_WEB = Platform.OS === "web";

export type { ModalType, PageId, SidebarDetail };
export { REPO_URL };

const EDITION_OPTIONS: readonly { id: BcpEdition; label: string }[] = [
  { id: "1979", label: "1979 - The Episcopal Church BCP" },
  { id: "1662", label: "1662 - Church of England BCP" },
  { id: "1962", label: "1962 - Anglican Church of Canada BCP" },
  { id: "1662ie", label: "1662 - International Edition (IVP)" },
];

export function SidebarTooltip({
  label,
  keycap,
  placement = "above",
  visible = true,
  anchorRef,
}: {
  label: string;
  keycap?: string;
  placement?: "above" | "below" | "right";
  visible?: boolean;
  anchorRef?: RefObject<View | null>;
}) {
  const styles = useThemedStyles(sidebarStyles);
  const el: unknown = anchorRef?.current;
  const r =
    IS_WEB && el instanceof HTMLElement ? el.getBoundingClientRect() : null;
  // portaled to body and seated from the trigger's box, so the tooltip escapes
  // scroll clipping and the sidebar's stacking context
  const fixedStyle: StyleProp<ViewStyle> = !r
    ? null
    : placement === "right"
      ? {
          left: r.right + 6,
          top: r.top + 2,
          transform: [{ translateY: "-100%" }],
        }
      : placement === "below"
        ? { left: r.left, top: r.bottom + 4 }
        : {
            left: r.left,
            top: r.top - 4,
            transform: [{ translateY: "-100%" }],
          };

  const node = (
    <View
      dataSet={{ bcpTooltip: "", visible: visible ? "true" : "false" }}
      style={[
        styles.tooltip,
        !fixedStyle && placement === "below" && styles.tooltipBelow,
        !fixedStyle && placement === "right" && styles.tooltipRight,
        fixedStyle && styles.tooltipFixed,
        fixedStyle,
      ]}
    >
      <Text style={styles.tooltipText} numberOfLines={1}>
        {label}
      </Text>
      {keycap ? <Text style={styles.tooltipKeycap}>{keycap}</Text> : null}
    </View>
  );

  if (fixedStyle && typeof document !== "undefined") {
    return createPortal(node, document.body);
  }
  return node;
}

// a toolbar pill: bordered, icon plus optional label, hover fill, no pressed
// state; `subtle` drops border and plate while keeping the pill anatomy
function ToolButton({
  label,
  onPress,
  accessibilityLabel,
  subtle = false,
  footer = false,
  children,
}: {
  label?: string;
  onPress: () => void;
  accessibilityLabel: string;
  subtle?: boolean;
  footer?: boolean;
  children: (color: string) => ReactNode;
}) {
  const styles = useThemedStyles(sidebarStyles);
  const v = useThemeVar();
  return (
    <Pressable
      dataSet={{ bcpBtn: "" }}
      style={({ hovered }) => [
        styles.toolBtn,
        subtle && styles.toolBtnSubtle,
        label ? styles.toolBtnLabeled : null,
        footer && styles.toolBtnFooter,
        hovered && styles.toolBtnHover,
      ]}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
    >
      {({ hovered }) => (
        <>
          {children(hovered ? v("var(--text)") : v("var(--text-secondary)"))}
          {footer && !label ? (
            <SidebarTooltip label={accessibilityLabel} visible={hovered} />
          ) : null}
          {label ? (
            <Text
              style={[styles.toolBtnText, hovered && styles.toolBtnTextHover]}
              numberOfLines={1}
            >
              {label}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

type SidebarProps = {
  active: PageId;
  onSelect: (id: PageId) => void;
  onHide: () => void;
  onOpenModal: (modal: ModalType) => void;
  // per-row trailing context (the season, countdown, office of the hour...);
  // rows without a detail keep today's single label
  detail?: Partial<Record<PageId, SidebarDetail>>;
  // true while a drawer drag tracks the finger; a drag released over a row
  // is a gesture, not a tap, so it must not navigate on release
  dragging?: boolean;
  // true when the toolbar has room for icon+label pills (the desktop pane
  // above ~272px); narrow panes and native keep icon-only squares
  showLabels?: boolean;
};

export function Sidebar({
  active,
  onSelect,
  onHide,
  onOpenModal,
  detail,
  dragging,
  showLabels = true,
}: SidebarProps) {
  const styles = useThemedStyles(sidebarStyles);
  const v = useThemeVar();
  const version = useAppVersion();
  const { edition, setEdition } = useEdition();
  const [editionOpen, setEditionOpen] = useState(false);
  const [hoveredEdition, setHoveredEdition] = useState<string | null>(null);
  const [narrowFooter, setNarrowFooter] = useState(true);
  const hideBtnRef = useRef<View>(null);

  useEffect(() => {
    if (!editionOpen) {
      setHoveredEdition(null);
      return;
    }
    return registerEsc(() => setEditionOpen(false));
  }, [editionOpen]);
  const sections = SECTIONS.map((id) => ({
    id,
    items: NAV.filter((item) => (item.section ?? "") === id),
  }));
  const currentEditionLabel =
    EDITION_OPTIONS.find((o) => o.id === edition)?.label ?? edition;

  return (
    <View style={[styles.sidebar, noSelect]}>
      {editionOpen ? (
        <Pressable
          dataSet={{ bcpEditionBackdrop: "" }}
          style={styles.editionBackdrop}
          onPress={() => setEditionOpen(false)}
          accessibilityLabel="Close edition picker"
          accessibilityRole="button"
        />
      ) : null}
      <View style={styles.toolbar}>
        <Pressable
          ref={hideBtnRef}
          dataSet={{ bcpBtn: "" }}
          style={({ hovered }) => [
            styles.toolBtn,
            hovered && styles.toolBtnHover,
          ]}
          onPress={onHide}
          accessibilityLabel="Toggle sidebar"
          accessibilityRole="button"
        >
          {({ hovered }) => (
            <>
              <SidebarIcon
                size={14}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
              <SidebarTooltip
                label="Toggle sidebar"
                keycap="B"
                placement="above"
                visible={hovered}
                anchorRef={hideBtnRef}
              />
            </>
          )}
        </Pressable>
        <View style={styles.toolbarSpacer} />
        {!IS_TAURI && !IS_STANDALONE ? (
          <ToolButton
            label={showLabels ? "Install" : undefined}
            onPress={() => onOpenModal("install")}
            accessibilityLabel="Install"
          >
            {(color) => <DownloadIcon size={14} color={color} />}
          </ToolButton>
        ) : null}
        <ToolButton
          label={showLabels ? "Settings" : undefined}
          onPress={() => onOpenModal("settings")}
          accessibilityLabel="Settings"
        >
          {(color) => <SettingsIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          label={showLabels ? "Help" : undefined}
          onPress={() => onOpenModal("help")}
          accessibilityLabel="Help and shortcuts"
        >
          {(color) => <HelpIcon size={14} color={color} />}
        </ToolButton>
      </View>
      <View style={styles.scroll}>
        <View style={styles.nav}>
          {sections.map(({ id, items }, idx) => (
            <View key={id || "main"} style={styles.section}>
              {id && idx > 0 ? <View style={styles.sectionDivider} /> : null}
              {items.map((item) => {
                const isActive = active === item.id;
                const itemDetail = detail?.[item.id];
                return (
                  <Pressable
                    key={item.id}
                    dataSet={{ bcpNav: "" }}
                    accessibilityRole="link"
                    onPress={() => {
                      if (dragging) return;
                      onSelect(item.id);
                    }}
                    style={({ hovered, pressed }) => [
                      styles.navItem,
                      hovered && styles.navItemHover,
                      pressed && styles.navItemPressed,
                    ]}
                  >
                    <View style={styles.navLabel}>
                      <View
                        // SAFETY: the icon wrapper carries `color` (so the svg
                        // strokes inherit it via currentColor), which RN's
                        // ViewStyle type rejects; it is a plain ViewStyle at
                        // runtime, same as the settings rail's icon column.
                        style={
                          [
                            styles.navIcon,
                            isActive && styles.navIconActive,
                          ] as StyleProp<ViewStyle>
                        }
                      >
                        {item.icon}
                      </View>
                      <Text
                        style={[
                          styles.navText,
                          isActive && styles.navTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                    </View>
                    {itemDetail ? (
                      <Text
                        style={[
                          styles.navDetail,
                          itemDetail.isToday && styles.navDetailToday,
                        ]}
                        numberOfLines={1}
                      >
                        {itemDetail.text}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
      <View style={styles.editionWrap}>
        {editionOpen ? (
          <View dataSet={{ bcpEditionList: "" }} style={styles.editionList}>
            {EDITION_OPTIONS.filter((o) => o.id !== edition).map((o) => {
              const [year, sep, ...rest] = o.label.split(" ");
              return (
                <Pressable
                  key={o.id}
                  style={({ hovered }) => [
                    styles.editionItem,
                    hovered && styles.editionItemActive,
                  ]}
                  onHoverIn={() => setHoveredEdition(o.id)}
                  onHoverOut={() =>
                    setHoveredEdition((current) =>
                      current === o.id ? null : current,
                    )
                  }
                  onPress={() => {
                    setEdition(o.id);
                    setEditionOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={o.label}
                >
                  <Text style={styles.editionItemText} numberOfLines={1}>
                    <Text style={styles.editionYearAccent}>{year}</Text>
                    {sep === "•" || sep === "-" ? (
                      <>
                        {" "}
                        {sep === "•" ? (
                          <Text style={styles.editionBullet}>•</Text>
                        ) : (
                          "-"
                        )}
                        {rest.length ? ` ${rest.join(" ")}` : ""}
                      </>
                    ) : (
                      ` ${[sep, ...rest].filter(Boolean).join(" ")}`
                    )}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <Pressable
          style={({ hovered }) => [
            styles.editionTrigger,
            (hovered || (editionOpen && !hoveredEdition)) &&
              styles.editionItemActive,
          ]}
          onPress={() => setEditionOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: editionOpen }}
          accessibilityLabel={`Prayer book edition: ${currentEditionLabel}`}
        >
          <Text style={styles.editionTriggerText} numberOfLines={1}>
            {(() => {
              const [year, sep, ...rest] = currentEditionLabel.split(" ");
              return (
                <>
                  <Text style={styles.editionYearAccent}>{year}</Text>
                  {sep === "•" || sep === "-" ? (
                    <>
                      {" "}
                      {sep === "•" ? (
                        <Text style={styles.editionBullet}>•</Text>
                      ) : (
                        "-"
                      )}
                      {rest.length ? ` ${rest.join(" ")}` : ""}
                    </>
                  ) : (
                    ` ${[sep, ...rest].filter(Boolean).join(" ")}`
                  )}
                </>
              );
            })()}
          </Text>
          <Chevron direction={editionOpen ? "down" : "up"} size={5} />
        </Pressable>
      </View>
      <View
        style={styles.footer}
        onLayout={(e) => setNarrowFooter(e.nativeEvent.layout.width < 240)}
      >
        <View style={styles.footerLabel}>
          {narrowFooter ? null : (
            <>
              <Text style={styles.footerText} numberOfLines={1}>
                BCP
              </Text>
              <Text style={styles.footerBullet}>•</Text>
            </>
          )}
          <Text style={styles.footerText} numberOfLines={1}>
            {`v${version}`}
          </Text>
        </View>
        <View style={styles.toolbarSpacer} />
        <ToolButton
          subtle
          footer
          onPress={() => openExternal(DISCORD_URL)}
          accessibilityLabel="Join the Discord community"
        >
          {(color) => <DiscordIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          subtle
          footer
          onPress={() => openExternal(KO_FI_URL)}
          accessibilityLabel="Support BCP on Ko-fi"
        >
          {(color) => <CoffeeIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          subtle
          footer
          onPress={() => openExternal(REPO_URL)}
          accessibilityLabel="Visit the repository on GitHub"
        >
          {(color) => <GithubIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          subtle
          footer
          onPress={() => onOpenModal("changelog")}
          accessibilityLabel="Changelog"
        >
          {(color) => <FileTextIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          subtle
          footer
          onPress={() => onOpenModal("about")}
          accessibilityLabel="About"
        >
          {(color) => <InfoIcon size={14} color={color} />}
        </ToolButton>
      </View>
    </View>
  );
}
