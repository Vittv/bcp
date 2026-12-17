import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { OfficeDocument } from "../../../lib/office/types";
import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { Chevron } from "../../shell/Chevron";
import { OfficeHeaderActions } from "../OfficeHeader";
import {
  MenuView,
  PsalmCycleControl,
  SectionControl,
} from "../OfficeView.controls";
import { type OfficeRailEntry, railEntries } from "./railEntries";
import { railStyles } from "./railStyles";
import { useActiveOfficeEntry } from "./useActiveOfficeEntry";

// the rail's own column: a wide inspector for the outline and its pickers,
// since it only exists on big screens
export const RAIL_COLUMN = 308;

// the picker a section shows in the rail: the same control the prose renders
// inline on narrow screens
function railControl(document: OfficeDocument, sectionKey: string) {
  const section = document.sections.find((s) => s.key === sectionKey);
  if (!section) return null;
  if (section.menu) {
    const set = document.choices.menus?.[section.menu];
    return set ? (
      <MenuView menu={section.menu} set={set} officeId={document.office} />
    ) : null;
  }
  return (
    <>
      {/* the source switch reads first: it changes what the picker below means */}
      {section.key === "psalms" &&
      (document.choices.psalmCitations?.length ?? 0) > 0 ? (
        <PsalmCycleControl officeId={document.office} />
      ) : null}
      <SectionControl
        sectionKey={section.key}
        officeId={document.office}
        choices={document.choices}
      />
    </>
  );
}

function RailRow({
  entry,
  active,
  control,
  onPress,
  onRef,
}: {
  entry: OfficeRailEntry;
  active: boolean;
  control: ReactNode;
  onPress: () => void;
  onRef: (el: View | null) => void;
}) {
  const styles = useThemedStyles(railStyles);
  const [panelHeight, setPanelHeight] = useState(0);
  return (
    <View ref={onRef} style={[styles.rowWrap, active && styles.rowActive]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="link"
        accessibilityState={{ selected: active }}
        style={({ hovered }) => [
          styles.row,
          { paddingLeft: 8 + entry.depth * 12 },
          hovered && styles.rowHover,
        ]}
      >
        <View style={styles.twisty}>
          <Chevron
            direction={active ? "down" : "right"}
            size={7}
            stroke={1.4}
          />
        </View>
        <Text
          numberOfLines={1}
          style={[styles.rowText, active && styles.rowTextActive]}
        >
          {entry.label}
        </Text>
      </Pressable>
      <View style={[styles.panel, { maxHeight: active ? panelHeight : 0 }]}>
        <View
          style={[styles.panelInner, { paddingLeft: 18 + entry.depth * 12 }]}
          onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
        >
          {active ? control : null}
        </View>
      </View>
    </View>
  );
}

/**
 * The TOC switch: a floating chip at the top of the reading band, left of the
 * rail while it is open and at the screen edge while it is closed.
 */
export function OfficeRail({
  document,
  fullWidth = false,
}: {
  document: OfficeDocument;
  // mobile's settings bar has no rail column to share
  fullWidth?: boolean;
}) {
  const styles = useThemedStyles(railStyles);
  const entries = useMemo(() => railEntries(document), [document]);
  const ids = useMemo(() => entries.map((entry) => entry.id), [entries]);
  const { activeId, jumpTo } = useActiveOfficeEntry(ids);
  const scrollRef = useRef<View>(null);
  const rowRefs = useRef<Record<string, View | null>>({});

  // keep the active row visible by moving only the rail, never the page
  useEffect(() => {
    if (!activeId) return;
    const container: unknown = scrollRef.current;
    const row: unknown = rowRefs.current[activeId];
    if (!(container instanceof HTMLElement) || !(row instanceof HTMLElement)) {
      return;
    }
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < container.scrollTop) {
      container.scrollTop = top - 8;
    } else if (bottom > container.scrollTop + container.clientHeight) {
      container.scrollTop = bottom - container.clientHeight + 8;
    }
  }, [activeId]);

  return (
    <View
      role="navigation"
      accessibilityLabel="Office sections"
      style={[styles.rail, fullWidth && styles.railFull]}
    >
      {/* the masthead's controls live here on desktop, above the outline */}
      <View style={styles.railActions}>
        <OfficeHeaderActions showLectionaryChip verbose />
      </View>
      <View ref={scrollRef} style={styles.scroll}>
        {entries.map((entry) => (
          <RailRow
            key={entry.id}
            entry={entry}
            active={entry.id === activeId}
            control={
              entry.id === activeId
                ? railControl(document, entry.sectionKey)
                : null
            }
            onPress={() => jumpTo(entry.id)}
            onRef={(el) => {
              rowRefs.current[entry.id] = el;
            }}
          />
        ))}
      </View>
    </View>
  );
}
