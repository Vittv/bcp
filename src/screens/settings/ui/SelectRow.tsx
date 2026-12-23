import { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { registerEsc } from "../../../components/shell/AppModal";
import { Chevron } from "../../../components/shell/Chevron";
import { CHROME_FONT } from "../../../lib/fonts";
import { FLOATING_MENU_SURFACE } from "../../../lib/theme/surfaces";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../../lib/theme/themedStyles";
import { OptionChips } from "./OptionChips";

const IS_WEB = Platform.OS === "web";

type Option<T extends string> = { id: T; label: string };

// a labelled row whose control is a dropdown: the current value in a bordered
// button, the options in a floating panel under it
export function SelectRow<T extends string>({
  label,
  description,
  value,
  options,
  onChange,
}: {
  label: string;
  description: string;
  value: T;
  options: Option<T>[];
  onChange: (id: T) => void;
}) {
  const styles = useThemedStyles(pickerStyles);
  const rootRef = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value);

  useEffect(() => {
    if (!open) return;
    return registerEsc(() => setOpen(false));
  }, [open]);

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

  const pick = (id: T) => {
    onChange(id);
    setOpen(false);
  };

  const menu = open ? (
    <>
      {IS_WEB ? null : (
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close menu"
        />
      )}
      <View style={styles.panel}>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {options.map((opt) => {
            const selected = opt.id === value;
            return (
              <Pressable
                key={opt.id}
                onPress={() => pick(opt.id)}
                style={({ hovered }) => [
                  styles.row,
                  hovered && styles.rowHover,
                  selected && styles.rowSelected,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text
                  style={[styles.rowText, selected && styles.rowTextSelected]}
                  numberOfLines={1}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </>
  ) : null;

  return (
    <View style={[styles.wrap, open && styles.wrapOpen]}>
      <View style={styles.compactRow}>
        <View style={styles.compactLabelWrap}>
          <Text style={styles.compactLabel}>{label}</Text>
          <Text style={styles.compactLabelSub} numberOfLines={2}>
            {description}
          </Text>
        </View>
        <View ref={rootRef} style={styles.anchor}>
          <Pressable
            onPress={() => setOpen((was) => !was)}
            style={({ hovered }) => [
              styles.compactControl,
              hovered && styles.compactControlHover,
              open && styles.compactControlOpen,
            ]}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={`${label}: ${current?.label ?? value}`}
          >
            <Text style={styles.compactControlText} numberOfLines={1}>
              {current?.label ?? value}
            </Text>
            <Chevron direction={open ? "up" : "down"} size={6} />
          </Pressable>
          {menu}
        </View>
      </View>
    </View>
  );
}

// a labelled row with an on/off chip pair on the right
export function InlineToggleRow({
  label,
  value,
  onChange,
  description,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  description: string;
}) {
  const styles = useThemedStyles(pickerStyles);
  return (
    <View style={styles.compactRow}>
      <View style={styles.compactLabelWrap}>
        <Text style={styles.compactLabel}>{label}</Text>
        <Text style={styles.compactLabelSub} numberOfLines={2}>
          {description}
        </Text>
      </View>
      <OptionChips
        options={[
          { id: true as const, label: "On" },
          { id: false as const, label: "Off" },
        ]}
        value={value}
        onSelect={onChange}
      />
    </View>
  );
}

// hover fades in and out instead of snapping
const CONTROL_TRANSITION: ViewStyle = {
  transitionProperty: "background-color, border-color",
  transitionDuration: "160ms",
  transitionTimingFunction: "ease-out",
};

const pickerStyles = defineThemedStyles({
  wrap: {
    position: "relative",
  },
  wrapOpen: {
    zIndex: 3,
  },
  compactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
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
    ...CONTROL_TRANSITION,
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
  },
  compactControlHover: {
    backgroundColor: "var(--control-hover)",
  },
  compactControlOpen: {
    borderColor: "var(--accent)",
  },
  compactControlText: {
    fontFamily: CHROME_FONT,
    fontSize: 13,
    fontWeight: "500",
    color: "var(--text)",
    flexShrink: 1,
    textAlign: "right",
  },
  backdrop: {
    position: "absolute",
    top: -10000,
    left: -10000,
    width: 30000,
    height: 30000,
    zIndex: 40,
  },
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
  list: {
    maxHeight: 300,
  },
  row: {
    ...CONTROL_TRANSITION,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 4,
  },
  rowHover: {
    backgroundColor: "var(--chrome)",
  },
  rowSelected: {
    backgroundColor: "var(--selected-bg)",
  },
  rowText: {
    fontSize: 13,
    fontWeight: "500",
    color: "var(--text)",
    flexShrink: 1,
    textAlign: "right",
  },
  rowTextSelected: {
    color: "var(--accent)",
    fontWeight: "600",
  },
});
