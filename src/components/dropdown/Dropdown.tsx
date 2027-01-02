import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
// @ts-expect-error web-only portal to escape scroll clipping
import { createPortal } from "react-dom";
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from "react-native";

const IS_WEB = Platform.OS === "web";

import {
  bareHoverFill,
  chipFill,
  chipHover,
  useSurfaceTone,
} from "../../lib/theme/surfaceTone";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { registerEsc } from "../shell/AppModal";
import { Chevron } from "../shell/Chevron";
import { MenuAnchor, MenuAnchorContext } from "./MenuAnchor";
import { dropdownStyles } from "./styles";

export type DropdownWidth = "wide" | "compact" | "narrow" | "full" | number;

// a seat that asks its pickers to fit: the trigger spans the available width
// and the menu matches it. the office TOC uses it, where a picker shares a
// narrow column and a fixed-width chip would overflow
export const FitContainerContext = createContext(false);

// lets rows close the menu after a pick, while the caller's onChange still
// decides what the selection means
export const DropdownContext = createContext<() => void>(() => undefined);

// a page/prose dropdown: pick the width and where it opens, then fill it with
// content. owns its open state, Escape, outside-click dismiss, and the raised
// anchor chain that keeps the menu above later page content.
export function Dropdown({
  triggerLabel,
  accessibilityLabel,
  width = "wide",
  align = "start",
  placement = "down",
  accent = false,
  centered = false,
  variant = "chip",
  plain = false,
  triggerStyle,
  triggerTextStyle,
  chevronSlotStyle,
  children,
  menuStyle,
}: {
  triggerLabel: ReactNode;
  accessibilityLabel: string;
  width?: DropdownWidth;
  align?: "start" | "end";
  placement?: "down" | "up";
  accent?: boolean;
  centered?: boolean;
  /** "inline" renders the label as plain text with a trailing chevron, no chip chrome. */
  variant?: "chip" | "inline";
  /** keep the chip's layout but paint no resting fill; hover still tints. */
  plain?: boolean;
  triggerStyle?: StyleProp<ViewStyle>;
  triggerTextStyle?: StyleProp<TextStyle>;
  chevronSlotStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** extra style for the menu content wrapper (e.g. a wider custom menu) */
  menuStyle?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(dropdownStyles);
  const tone = useSurfaceTone();
  const fill = chipFill(tone);
  const hover = chipHover(tone);
  const bareHover = bareHoverFill(tone);
  const notifyParent = useContext(MenuAnchorContext);
  const fitContainer = useContext(FitContainerContext);
  const rootRef = useRef<View>(null);
  const triggerRef = useRef<View>(null);
  const menuRef = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const [menuRect, setMenuRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    notifyParent(true);
    return () => notifyParent(false);
  }, [open, notifyParent]);

  useEffect(() => {
    if (!open) return;
    return registerEsc(() => setOpen(false));
  }, [open]);

  // hardware back on native closes the dropdown before it would reach the
  // page/app; the shell's Esc path and this share the same dismiss
  useEffect(() => {
    if (Platform.OS === "web" || !open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  useEffect(() => {
    if (!IS_WEB || !open) {
      setMenuRect(null);
      return;
    }
    // SAFETY: on web, react-native-web refs expose DOM elements
    // a fitting picker matches its button; elsewhere the wrapper is the measure
    const el: unknown = fitContainer
      ? (triggerRef.current ?? rootRef.current)
      : rootRef.current;
    if (!(el instanceof HTMLElement)) return;
    const r = el.getBoundingClientRect();
    // keep the portaled menu on screen: near the right edge it shifts left
    // instead of clipping past the window, and it never outgrows the viewport
    const margin = 8;
    const width = Math.min(r.width, window.innerWidth - margin * 2);
    const left = Math.max(
      margin,
      Math.min(r.left, window.innerWidth - width - margin),
    );
    setMenuRect({
      top: r.bottom,
      left,
      width,
      height: r.height,
    });
  }, [open, fitContainer]);

  // web dismissal uses a document listener; a full-screen absolute backdrop
  // stretches scroll containers on web
  useEffect(() => {
    if (!IS_WEB || !open) return;
    const onPointerDown = (e: PointerEvent) => {
      // SAFETY: pointerdown targets are DOM nodes; anything else (the document,
      // a text node) reads as outside and closes the panel
      const target = e.target as Node | null;
      const root = rootRef.current;
      const menu = menuRef.current;
      if (target && root instanceof Node && root.contains(target)) return;
      if (target && menu instanceof Node && menu.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  // a fitting picker ignores its own width and takes the container's
  const stretch = width === "full" || fitContainer;
  const wrapWidth =
    variant === "inline"
      ? stretch
        ? styles.wrapFull
        : {}
      : typeof width === "number" && !fitContainer
        ? { width }
        : stretch
          ? styles.wrapFull
          : width === "narrow"
            ? styles.wrapNarrow
            : width === "compact"
              ? styles.wrapCompact
              : styles.wrapWide;

  return (
    <MenuAnchor
      raised={open}
      style={[styles.anchor, stretch && styles.anchorFull]}
    >
      <View
        ref={rootRef}
        style={[styles.wrap, wrapWidth, align === "end" && styles.alignEnd]}
      >
        <Pressable
          ref={triggerRef}
          dataSet={{ dropdownVariant: variant }}
          style={({ hovered }) => [
            variant === "inline" ? styles.triggerInline : styles.trigger,
            variant !== "inline" && plain && styles.triggerPlain,
            variant !== "inline" && stretch && styles.triggerFull,
            centered &&
              (variant === "inline"
                ? styles.triggerInlineCentered
                : styles.triggerCentered),
            variant !== "inline" && fill ? { backgroundColor: fill } : null,
            hovered &&
              (variant === "inline"
                ? styles.triggerInlineHover
                : plain
                  ? bareHover
                    ? { backgroundColor: bareHover }
                    : styles.triggerPlainHover
                  : hover
                    ? { backgroundColor: hover }
                    : styles.triggerHover),
            triggerStyle,
          ]}
          onPress={() => setOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={accessibilityLabel}
        >
          {variant === "inline" ? (
            <>
              {typeof triggerLabel === "string" ? (
                <Text
                  style={[
                    styles.triggerText,
                    stretch && styles.triggerTextFull,
                    accent && styles.triggerTextAccent,
                    triggerTextStyle,
                  ]}
                >
                  {triggerLabel}
                </Text>
              ) : (
                triggerLabel
              )}
              <View style={chevronSlotStyle}>
                <Chevron
                  direction={open ? "up" : "down"}
                  size={7}
                  color="var(--text)"
                />
              </View>
            </>
          ) : centered ? (
            <>
              <View style={[styles.chevronSlotCentered, chevronSlotStyle]}>
                <Chevron direction={open ? "up" : "down"} size={7} />
              </View>
              {typeof triggerLabel === "string" ? (
                <Text
                  style={[
                    styles.triggerText,
                    stretch && styles.triggerTextFull,
                    accent && styles.triggerTextAccent,
                    styles.triggerTextCentered,
                    triggerTextStyle,
                  ]}
                  numberOfLines={1}
                >
                  {triggerLabel}
                </Text>
              ) : (
                triggerLabel
              )}
            </>
          ) : (
            <>
              <Chevron direction={open ? "up" : "down"} size={7} />
              {typeof triggerLabel === "string" ? (
                <Text
                  style={[
                    styles.triggerText,
                    stretch && styles.triggerTextFull,
                    accent && styles.triggerTextAccent,
                    triggerTextStyle,
                  ]}
                  numberOfLines={1}
                >
                  {triggerLabel}
                </Text>
              ) : (
                triggerLabel
              )}
            </>
          )}
        </Pressable>
        {open ? (
          <DropdownContext.Provider value={() => setOpen(false)}>
            {IS_WEB ? null : (
              <Pressable
                style={styles.backdrop}
                onPress={() => setOpen(false)}
                accessibilityLabel="Close menu"
                accessibilityRole="button"
              />
            )}
            {(() => {
              const menu = (
                <View
                  ref={menuRef}
                  dataSet={
                    placement === "up"
                      ? { bcpMenu: "", bcpMenuUp: "" }
                      : { bcpMenu: "" }
                  }
                  style={[
                    styles.menu,
                    variant === "inline" && styles.menuInline,
                    variant === "inline" &&
                      centered &&
                      styles.menuInlineCentered,
                    placement === "up" && styles.menuUp,
                    IS_WEB && menuRect
                      ? {
                          position: "fixed" as const,
                          top:
                            placement === "up" ? undefined : menuRect.top + 6,
                          bottom:
                            placement === "up"
                              ? window.innerHeight - menuRect.top + 6
                              : undefined,
                          left: menuRect.left,
                          right: undefined,
                          width: menuRect.width,
                          marginTop: 0,
                          marginBottom: 0,
                          zIndex: 9999,
                        }
                      : null,
                    menuStyle,
                  ]}
                >
                  <ScrollView
                    style={styles.menuList}
                    contentContainerStyle={styles.menuListContent}
                    keyboardShouldPersistTaps="handled"
                  >
                    {children}
                  </ScrollView>
                </View>
              );
              return IS_WEB && typeof document !== "undefined"
                ? createPortal(menu, document.body)
                : menu;
            })()}
          </DropdownContext.Provider>
        ) : null}
      </View>
    </MenuAnchor>
  );
}
