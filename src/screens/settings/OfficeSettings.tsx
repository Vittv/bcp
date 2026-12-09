import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { registerEsc } from "../../components/shell/AppModal";
import { Chevron } from "../../components/shell/Chevron";

import type { BcpEdition } from "../../context/EditionContext";
import { useEdition } from "../../context/EditionContext";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { CHROME_FONT } from "../../lib/fonts";
import type { OfficeRite } from "../../lib/office/types";
import { FLOATING_MENU_SURFACE } from "../../lib/theme/surfaces";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { OptionChips } from "./SettingsUi";
import { settingsStyles } from "./settingsStyles";

const IS_WEB = Platform.OS === "web";

type OfficeSettingsProps = {
  showRubrics: boolean;
  setShowRubrics: (update: boolean | ((prev: boolean) => boolean)) => void;
  showSpeakers: boolean;
  setShowSpeakers: (update: boolean | ((prev: boolean) => boolean)) => void;
  showSections: boolean;
  setShowSections: (update: boolean | ((prev: boolean) => boolean)) => void;
  devotions: boolean;
  setDevotions: (v: boolean) => void;
  rite: OfficeRite;
  setRite: (r: OfficeRite) => void;
};

const EDITIONS: BcpEdition[] = ["1979", "1662", "1962", "1662ie"];

const SHORT_EDITION_LABELS: Record<BcpEdition, string> = {
  "1979": "1979 TEC BCP",
  "1662": "1662 CoE BCP",
  "1962": "1962 ACC BCP",
  "1662ie": "1662 IE BCP",
};

const RITE_OPTIONS = [
  { id: "One" as const, label: "Rite I" },
  { id: "Two" as const, label: "Rite II" },
];

type Option<T extends string> = { id: T; label: string };

function BookPicker<T extends string>({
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
    <View style={[styles.wrap, styles.wrapCompact, open && styles.wrapOpen]}>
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

function CompactToggleRow({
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
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        paddingHorizontal: 14,
        paddingVertical: 12,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text
          style={{
            fontFamily: CHROME_FONT,
            fontSize: 14,
            fontWeight: "500",
            color: "var(--text)",
          }}
        >
          {label}
        </Text>
        <Text
          style={{
            fontFamily: CHROME_FONT,
            fontSize: 12,
            lineHeight: 16,
            color: "var(--text-secondary)",
            marginTop: 2,
          }}
        >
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

export function OfficeSettingsPanel({
  showRubrics,
  setShowRubrics,
  showSpeakers,
  setShowSpeakers,
  showSections,
  setShowSections,
  devotions,
  setDevotions,
  rite,
  setRite,
}: OfficeSettingsProps) {
  const styles = useThemedStyles(settingsStyles);
  const { edition, setEdition } = useEdition();
  const {
    lectionaryForEdition,
    setLectionaryForEdition,
    resetChoicesDaily,
    setResetChoicesDaily,
  } = useOfficeSettings();

  const editionOptions = EDITIONS.map((id) => ({
    id,
    label: SHORT_EDITION_LABELS[id],
  }));
  const lectionaryOptions = editionOptions;
  const lectionaryValue = lectionaryForEdition(edition);

  return (
    <>
      <View style={[styles.section, styles.sectionRaised, styles.sectionFlush]}>
        <View style={styles.groupRow}>
          <Text style={styles.groupLabel}>Book</Text>
        </View>
        <View style={styles.fontGroup}>
          <BookPicker
            label="Edition"
            description="Prayer book used by the whole app"
            value={edition}
            options={editionOptions}
            onChange={setEdition}
          />
          <View style={styles.fontGroupDivider} />
          <BookPicker
            label="Lectionary"
            description="Readings used by office pages"
            value={lectionaryValue}
            options={lectionaryOptions}
            onChange={(id) => setLectionaryForEdition(edition, id)}
          />

          {edition === "1979" ? (
            <>
              <View style={styles.fontGroupDivider} />
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                }}
              >
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text
                    style={{
                      fontFamily: CHROME_FONT,
                      fontSize: 14,
                      fontWeight: "500",
                      color: "var(--text)",
                    }}
                  >
                    Default Rite
                  </Text>
                  <Text
                    style={{
                      fontFamily: CHROME_FONT,
                      fontSize: 12,
                      lineHeight: 16,
                      color: "var(--text-secondary)",
                      marginTop: 2,
                    }}
                  >
                    The default rite for Morning and Evening Prayer.
                  </Text>
                </View>
                <OptionChips
                  options={RITE_OPTIONS}
                  value={rite}
                  onSelect={setRite}
                />
              </View>
            </>
          ) : null}

          {edition === "1979" || edition === "1962" ? (
            <>
              <View style={styles.fontGroupDivider} />
              <CompactToggleRow
                label={edition === "1962" ? "Family Prayer" : "Daily Devotions"}
                value={devotions}
                onChange={setDevotions}
                description={
                  edition === "1962"
                    ? "Replace Morning and Evening Prayer with Family Prayer."
                    : "Replace each office with the shorter Daily Devotions prayers."
                }
              />
            </>
          ) : null}
        </View>
      </View>

      <View style={[styles.section, styles.sectionRaised, styles.sectionFlush]}>
        <View style={styles.groupRow}>
          <Text style={styles.groupLabel}>Global</Text>
        </View>
        <View style={styles.fontGroup}>
          <CompactToggleRow
            label="Reset choices daily"
            value={resetChoicesDaily}
            onChange={setResetChoicesDaily}
            description="Reset office choices on a new day so a one-off pick does not carry over."
          />
          <View style={styles.fontGroupDivider} />
          <CompactToggleRow
            label="Rubrics"
            value={showRubrics}
            onChange={setShowRubrics}
            description="The service's instructions, shown in italics as the prayer book prints them."
          />
          <View style={styles.fontGroupDivider} />
          <CompactToggleRow
            label="Speakers"
            value={showSpeakers}
            onChange={setShowSpeakers}
            description="Who speaks each part: Officiant, People, or All."
          />
          <View style={styles.fontGroupDivider} />
          <CompactToggleRow
            label="Sections"
            value={showSections}
            onChange={setShowSections}
            description="Show a table of contents for Morning and Evening Prayer on wider screens."
          />
        </View>
      </View>
    </>
  );
}

const pickerStyles = defineThemedStyles({
  wrap: {
    position: "relative",
    marginBottom: 16,
  },
  wrapCompact: {
    marginBottom: 0,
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
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "var(--border)",
    backgroundColor: "var(--surface)",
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
    backgroundColor: "var(--control-hover)",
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
