import { type ReactNode, useEffect, useRef, useState } from "react";
import {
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
  Share2Icon,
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
import { Tooltip } from "./Tooltip";

export type { ModalType, PageId, SidebarDetail };
export { REPO_URL };

const EDITION_OPTIONS: readonly { id: BcpEdition; label: string }[] = [
  { id: "1979", label: "1979 - The Episcopal Church BCP" },
  { id: "1928", label: "1928 - Protestant Episcopal Church of USA BCP" },
  { id: "1662", label: "1662 - Church of England BCP" },
  { id: "1962", label: "1962 - Anglican Church of Canada BCP" },
  { id: "1662ie", label: "1662 - International Edition (IVP)" },
];

function ToolButton({
  onPress,
  accessibilityLabel,
  footer = false,
  placement = "above",
  children,
}: {
  onPress: () => void;
  accessibilityLabel: string;
  footer?: boolean;
  placement?: "above" | "below" | "above-left";
  children: (color: string) => ReactNode;
}) {
  const styles = useThemedStyles(sidebarStyles);
  const v = useThemeVar();
  const ref = useRef<View>(null);
  return (
    <Pressable
      ref={ref}
      dataSet={{ bcpBtn: "" }}
      style={({ hovered }) => [
        styles.toolBtn,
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
          <Tooltip
            label={accessibilityLabel}
            placement={placement}
            visible={hovered}
            anchorRef={ref}
          />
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
  // optional TOC/rail rendered under the nav when sidebar and TOC share
  // one left container on tight screens; open gives it the larger share
  toc?: ReactNode;
  tocOpen?: boolean;
};

export function Sidebar({
  active,
  onSelect,
  onHide,
  onOpenModal,
  detail,
  dragging,
  toc,
  tocOpen = false,
}: SidebarProps) {
  const styles = useThemedStyles(sidebarStyles);
  const v = useThemeVar();
  const version = useAppVersion();
  const { edition, setEdition } = useEdition();
  const [editionOpen, setEditionOpen] = useState(false);
  const [hoveredEdition, setHoveredEdition] = useState<string | null>(null);
  const [narrowFooter, setNarrowFooter] = useState(true);
  const hideBtnRef = useRef<View>(null);
  const shareSidebarRef = useRef<View>(null);
  const [shareCopied, setShareCopied] = useState(false);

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
              <Tooltip
                label="Toggle sidebar"
                keybind="B"
                placement="above-left"
                visible={hovered}
                anchorRef={hideBtnRef}
              />
            </>
          )}
        </Pressable>
        <View style={styles.toolbarSpacer} />
        {!IS_TAURI && !IS_STANDALONE ? (
          <ToolButton
            onPress={() => onOpenModal("install")}
            accessibilityLabel="Install"
          >
            {(color) => <DownloadIcon size={14} color={color} />}
          </ToolButton>
        ) : null}
        <ToolButton
          onPress={() => onOpenModal("settings")}
          accessibilityLabel="Settings"
        >
          {(color) => <SettingsIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          onPress={() => onOpenModal("help")}
          accessibilityLabel="Help and shortcuts"
        >
          {(color) => <HelpIcon size={14} color={color} />}
        </ToolButton>
        <Pressable
          ref={shareSidebarRef}
          dataSet={{ bcpBtn: "" }}
          style={({ hovered }) => [
            styles.toolBtn,
            hovered && styles.toolBtnHover,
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
          accessibilityLabel="Share current page link"
          accessibilityRole="button"
        >
          {({ hovered }) => (
            <>
              <Share2Icon
                size={14}
                color={hovered ? v("var(--text)") : v("var(--text-secondary)")}
              />
              {shareCopied ? (
                <Tooltip label="Copied" visible anchorRef={shareSidebarRef} />
              ) : hovered ? (
                <Tooltip
                  label="Share current page link"
                  visible
                  anchorRef={shareSidebarRef}
                />
              ) : null}
            </>
          )}
        </Pressable>
      </View>
      <View style={styles.bodyWrap}>
        {toc && tocOpen ? (
          // the TOC takes the body over: one list at a time, never both
          <View style={styles.tocSlotOpen}>{toc}</View>
        ) : (
          <>
            <View style={styles.scroll}>
              <View style={styles.nav}>
                {sections.map(({ id, items }, idx) => (
                  <View key={id || "main"} style={styles.section}>
                    {id && idx > 0 ? (
                      <View style={styles.sectionDivider} />
                    ) : null}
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
            {toc ? <View style={styles.tocSlot}>{toc}</View> : null}
          </>
        )}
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
          <Chevron
            direction={editionOpen ? "down" : "up"}
            size={7}
            stroke={1.5}
          />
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
          footer
          onPress={() => openExternal(DISCORD_URL)}
          accessibilityLabel="Join the Discord community"
        >
          {(color) => <DiscordIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          footer
          onPress={() => openExternal(KO_FI_URL)}
          accessibilityLabel="Support BCP on Ko-fi"
        >
          {(color) => <CoffeeIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          footer
          onPress={() => openExternal(REPO_URL)}
          accessibilityLabel="Visit the repository on GitHub"
        >
          {(color) => <GithubIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
          footer
          onPress={() => onOpenModal("changelog")}
          accessibilityLabel="Changelog"
        >
          {(color) => <FileTextIcon size={14} color={color} />}
        </ToolButton>
        <ToolButton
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
