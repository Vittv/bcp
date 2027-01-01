import { useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { CHROME_FONT } from "../../lib/fonts";
import { CONTROL_TRANSITION } from "../../lib/theme/motion";
import { FLOATING_MENU_SURFACE } from "../../lib/theme/surfaces";
import {
  defineThemedStyles,
  useThemedStyles,
  useThemeVar,
} from "../../lib/theme/themedStyles";
import {
  type FaceDef,
  faceStack,
  isSystemFontId,
  systemFaceDef,
} from "../../lib/typography/faces";
import {
  detectSystemFonts,
  getCachedSystemFonts,
} from "../../lib/typography/systemFonts";
import { registerEsc } from "../shell/AppModal";
import { Chevron } from "../shell/Chevron";
import { CloseIcon } from "../shell/Icon";

const IS_WEB = Platform.OS === "web";

// a dropdown that floats: the trigger names the current face, and the open
// panel is a searchable list of every face the role offers. it uses the bar
// dropdown's machinery (a relative wrapper and an absolutely positioned menu
// pinned under the trigger), so opening it overlays the pane instead of
// reflowing it. an outside click dismisses it: on web a document listener, on
// native a full-plane backdrop, because an oversized absolute backdrop inside
// the settings pane's scroller would stretch that scroller's content into a
// large empty scroll range. the specimen lives in the pane below the pickers,
// not here, so this stays a picker.
//
// two layouts share that machinery. the default trigger is a full-width row
// naming the role and the current face. `compact` trades it for a settings row:
// the role and its `description` sit on the left, and a small control on the
// right holds the current face and a chevron. the menu is pinned under whichever
// box anchors it, so in compact mode it spans the control rather than the row.
export function FontPicker({
  label,
  value,
  options,
  onChange,
  compact = false,
  description,
}: {
  label: string;
  value: string;
  options: FaceDef[];
  onChange: (id: string) => void;
  compact?: boolean;
  description?: string;
}) {
  const styles = useThemedStyles(fontPickerStyles);
  const v = useThemeVar();
  const rootRef = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState<string | null>(null);
  const [systemFonts, setSystemFonts] =
    useState<FaceDef[]>(getCachedSystemFonts);

  // detect installed fonts when the picker opens (user gesture for permission)
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void detectSystemFonts().then((faces) => {
      if (!cancelled) setSystemFonts(faces);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // bundled options first, then installed system fonts not already represented
  const allOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const option of options) {
      seen.add(option.label.toLowerCase());
    }
    const extra = systemFonts.filter((face) => {
      const key = face.label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return [...options, ...extra];
  }, [options, systemFonts]);

  const current =
    allOptions.find((option) => option.id === value) ??
    (isSystemFontId(value)
      ? systemFaceDef(value.slice("sys:".length))
      : undefined);

  // rendering and navigation share this order, matching what the eye reads
  const flat = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? allOptions.filter((option) =>
          option.label.toLowerCase().includes(needle),
        )
      : allOptions;
  }, [allOptions, query]);

  useEffect(() => {
    if (!open) return;
    return registerEsc(() => setOpen(false));
  }, [open]);

  // web dismissal is a document listener so no oversized element sits in the
  // pane's scroller (see the header note); the listener is capture-phase so a
  // handler below cannot swallow the click before it closes the panel. the
  // scope is this picker's own root, not any picker, so pressing a sibling
  // picker closes this one before that sibling opens
  useEffect(() => {
    if (!IS_WEB || !open) return;
    const onPointerDown = (e: PointerEvent) => {
      // SAFETY: pointerdown targets are DOM nodes; anything else (the document,
      // a text node) reads as outside and closes the panel
      const target = e.target as Node | null;
      const root = rootRef.current;
      if (target && root instanceof Node && root.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  const toggle = () => setOpen((was) => !was);

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
    setQuery("");
    setHighlight(null);
  };

  const move = (delta: number) => {
    if (flat.length === 0) return;
    const at = flat.findIndex((face) => face.id === highlight);
    const next = at < 0 ? (delta > 0 ? 0 : flat.length - 1) : at + delta;
    const clamped = Math.max(0, Math.min(flat.length - 1, next));
    setHighlight(flat[clamped]?.id ?? null);
  };

  // the floating menu: it is pinned under whatever box holds it, so the caller
  // seats it either under the full-width trigger or under the compact control
  const menu = open ? (
    <>
      {/* native dismiss layer; web uses the document listener above, since
          this oversized absolute box would otherwise stretch the pane's
          scroller and hand it a large empty scroll range */}
      {IS_WEB ? null : (
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close font menu"
        />
      )}
      <View style={styles.panel}>
        <View style={styles.searchField}>
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            dataSet={{ pickerSearch: "" }}
            onKeyPress={(event) => {
              const key = event.nativeEvent.key;
              if (key === "ArrowDown") move(1);
              else if (key === "ArrowUp") move(-1);
              else if (key === "Enter") {
                // with nothing highlighted yet, Enter takes the first match
                const id = highlight ?? flat[0]?.id;
                if (id) pick(id);
              }
            }}
            placeholder="Search fonts"
            placeholderTextColor={v("var(--text-secondary)")}
            style={styles.searchInput}
            accessibilityLabel={`Search ${label} fonts`}
          />
          {query ? (
            <Pressable
              onPress={() => setQuery("")}
              accessibilityRole="button"
              accessibilityLabel="Clear font search"
              style={({ hovered }) => [
                styles.searchClear,
                hovered && styles.searchClearHover,
              ]}
            >
              <CloseIcon size={12} color={v("var(--text-secondary)")} />
            </Pressable>
          ) : null}
        </View>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {flat.map((face, index) => {
            const selected = face.id === value;
            const prev = flat[index - 1];
            const showInstalledLabel =
              isSystemFontId(face.id) && !(prev && isSystemFontId(prev.id));
            return (
              <View key={face.id}>
                {showInstalledLabel ? (
                  <Text style={styles.sectionLabel}>Installed fonts</Text>
                ) : null}
                <Pressable
                  onHoverIn={() => setHighlight(face.id)}
                  onPress={() => pick(face.id)}
                  style={({ hovered }) => [
                    styles.row,
                    (hovered || face.id === highlight) && styles.rowHover,
                    selected && styles.rowSelected,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text
                    style={[
                      styles.rowText,
                      { fontFamily: faceStack(face) },
                      selected && styles.rowTextSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {face.label}
                  </Text>
                </Pressable>
              </View>
            );
          })}
          {flat.length === 0 ? (
            <Text style={styles.note}>No matching fonts.</Text>
          ) : null}
        </ScrollView>
      </View>
    </>
  ) : null;

  return (
    <View
      dataSet={{ picker: "" }}
      style={[
        styles.wrap,
        compact && styles.wrapCompact,
        open && styles.wrapOpen,
      ]}
    >
      {compact ? (
        <View style={styles.compactRow}>
          <View style={styles.compactLabelWrap}>
            <Text style={styles.compactLabel}>{label}</Text>
            <Text style={styles.compactLabelSub} numberOfLines={2}>
              {description}
            </Text>
          </View>
          {/* the control anchors the menu, so the panel spans exactly the
              control's width instead of the full row. the ref scopes outside
              dismissal to the control and its menu, not the row's label */}
          <View ref={rootRef} style={styles.anchor}>
            <Pressable
              onPress={toggle}
              style={({ hovered }) => [
                styles.compactControl,
                hovered && styles.compactControlHover,
                open && styles.compactControlOpen,
              ]}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              accessibilityLabel={`${label}: ${current?.label ?? "default"}`}
            >
              <Text
                style={[
                  styles.compactControlText,
                  current ? { fontFamily: faceStack(current) } : null,
                ]}
                numberOfLines={1}
              >
                {current?.label ?? "Default"}
              </Text>
              <Chevron direction={open ? "up" : "down"} size={6} />
            </Pressable>
            {menu}
          </View>
        </View>
      ) : (
        <View ref={rootRef} style={styles.anchor}>
          <Pressable
            onPress={toggle}
            style={({ hovered }) => [
              styles.trigger,
              hovered && styles.triggerHover,
              open && styles.triggerOpen,
            ]}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={`${label}: ${current?.label ?? "default"}`}
          >
            <View style={styles.triggerValue}>
              <Chevron direction={open ? "up" : "down"} size={6} />
              <Text
                style={[
                  styles.triggerValueText,
                  current ? { fontFamily: faceStack(current) } : null,
                ]}
                numberOfLines={1}
              >
                {current?.label ?? "Default"}
              </Text>
            </View>
            <Text style={styles.triggerLabel}>{label}</Text>
          </Pressable>
          {menu}
        </View>
      )}
    </View>
  );
}

const fontPickerStyles = defineThemedStyles({
  // anchor for the menu; the wrapper stays at zIndex auto so the menu's own
  // zIndex floats it over later siblings regardless of DOM order
  wrap: {
    position: "relative",
    marginBottom: 16,
  },
  // the compact pickers sit in a group that supplies its own spacing
  wrapCompact: {
    marginBottom: 0,
  },
  // while open the wrapper becomes a stacking context, lifting the whole
  // picker above the sections that follow it in the pane (inline elements
  // otherwise win by DOM order); only the open one is lifted, so two pickers
  // never fight over the same layer
  wrapOpen: {
    zIndex: 3,
  },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface-soft)",
    ...CONTROL_TRANSITION,
  },
  triggerHover: {
    backgroundColor: "var(--control-hover)",
  },
  triggerOpen: {
    borderColor: "var(--accent)",
  },
  triggerLabel: {
    fontFamily: CHROME_FONT,
    fontSize: 13,
    color: "var(--text-secondary)",
  },
  triggerValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  // the leading element: the current face, previewed in its own typeface.
  // it is tinted secondary rather than --text so the section's 600-weight
  // heading still leads; the chevron and the role label share the tint
  triggerValueText: {
    fontFamily: CHROME_FONT,
    fontSize: 15,
    fontWeight: "500",
    color: "var(--text-secondary)",
    flexShrink: 1,
  },
  compactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  // the trigger's or compact control's positioning context: the panel is pinned
  // under it and takes its width, so the menu reads as the control's own list
  anchor: {
    position: "relative",
  },
  compactLabel: {
    fontFamily: CHROME_FONT,
    fontSize: 14,
    fontWeight: "500",
    color: "var(--text)",
  },
  compactLabelSub: {
    fontFamily: CHROME_FONT,
    fontSize: 12,
    lineHeight: 16,
    color: "var(--text-secondary)",
    marginTop: 2,
  },
  compactLabelWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  compactControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface-soft)",
    minWidth: 160,
    maxWidth: 240,
    justifyContent: "flex-end",
    ...CONTROL_TRANSITION,
  },
  compactControlHover: {
    backgroundColor: "var(--control-hover)",
  },
  compactControlOpen: {
    borderColor: "var(--accent)",
  },
  // the chosen face reads at full strength, so the control states its value;
  // the chevron stays quiet as the affordance
  compactControlText: {
    fontFamily: CHROME_FONT,
    fontSize: 13,
    fontWeight: "500",
    color: "var(--text)",
    flexShrink: 1,
  },
  // full-plane dismiss layer; the huge offsets escape the trigger's box
  backdrop: {
    position: "absolute",
    top: -10000,
    left: -10000,
    width: 30000,
    height: 30000,
    zIndex: 40,
  },
  // the floating menu: pinned under the trigger, spanning its width, painting
  // over the settings below instead of shoving them down. the app surface, so
  // it matches the rest of the shell (the lift comes from the picker section's
  // z-index, not a brighter fill)
  panel: {
    ...FLOATING_MENU_SURFACE,
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: 6,
    zIndex: 50,
    backgroundColor: "var(--bg)",
    overflow: "hidden",
  },
  // the input starts at the same inset as the font names below; a clear button
  // appears once there is a query. the field is borderless, seated by a rule
  // under it rather than a pill around it
  searchField: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "var(--border)",
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: CHROME_FONT,
    fontWeight: "500",
    // a 16px floor keeps iOS Safari from auto-zooming the page on focus
    fontSize: 16,
    color: "var(--text)",
    padding: 0,
    userSelect: "text",
  },
  searchClear: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    ...CONTROL_TRANSITION,
  },
  searchClearHover: {
    backgroundColor: "var(--chrome)",
  },
  list: {
    maxHeight: 300,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 4,
    ...CONTROL_TRANSITION,
  },
  rowHover: {
    backgroundColor: "var(--chrome)",
  },
  // the chosen face keeps a fill of its own, so hover and selection differ
  rowSelected: {
    backgroundColor: "var(--selected-bg)",
  },
  rowText: {
    fontSize: 15,
    color: "var(--text)",
    flexShrink: 1,
  },
  rowTextSelected: {
    color: "var(--accent)",
    fontWeight: "600",
  },
  sectionLabel: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: "var(--text-secondary)",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 4,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: "var(--border)",
  },
  note: {
    fontFamily: CHROME_FONT,
    fontSize: 13,
    lineHeight: 18,
    color: "var(--text-secondary)",
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
});
