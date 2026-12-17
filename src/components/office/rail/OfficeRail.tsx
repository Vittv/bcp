import {
  Fragment,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
import { type OfficeRailEntry, railEntries, railGroup } from "./railEntries";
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

// whether the rail has anything to offer under a section: the chevron only
// means something when it does. mirrors the pickers SectionControl and
// MenuView provide, so keep the two in step.
function hasRailControl(document: OfficeDocument, sectionKey: string): boolean {
  const section = document.sections.find((s) => s.key === sectionKey);
  if (!section) return false;
  if (section.menu) return Boolean(document.choices.menus?.[section.menu]);
  switch (section.key) {
    case "opening":
      return document.choices.openingGroups.length > 0;
    case "psalms":
      return (document.choices.psalmCitations?.length ?? 0) > 0;
    case "lessons":
      return (document.choices.lessonSlots?.length ?? 0) > 0;
    case "invitatory":
    case "confession":
    case "suffrages-a":
    case "suffrages-b":
      return true;
    default:
      return false;
  }
}

function RailRow({
  entry,
  active,
  expanded,
  expandable,
  control,
  onPress,
  onRef,
}: {
  entry: OfficeRailEntry;
  active: boolean;
  expanded: boolean;
  expandable: boolean;
  control: ReactNode;
  onPress: () => void;
  onRef: (el: View | null) => void;
}) {
  const styles = useThemedStyles(railStyles);
  const [panelHeight, setPanelHeight] = useState(0);
  const open = active && expanded && expandable;
  return (
    <View ref={onRef} style={[styles.rowWrap, active && styles.rowActive]}>
      <Pressable
        dataSet={{ railRow: "" }}
        onPress={onPress}
        accessibilityRole="link"
        accessibilityState={{
          selected: active,
          expanded: expandable ? open : undefined,
        }}
        style={({ hovered }) => [
          styles.row,
          { paddingLeft: 8 + entry.depth * 12 },
          hovered && styles.rowHover,
        ]}
      >
        <View style={styles.twisty}>
          {expandable ? (
            <Chevron
              direction={open ? "down" : "right"}
              size={7}
              stroke={1.4}
            />
          ) : (
            // nothing to open: a quiet diamond instead of a misleading chevron
            <View style={styles.neutralMark} />
          )}
        </View>
        <Text
          numberOfLines={1}
          style={[styles.rowText, active && styles.rowTextActive]}
        >
          {entry.label}
        </Text>
      </Pressable>
      <View style={[styles.panel, { maxHeight: open ? panelHeight : 0 }]}>
        <View
          style={[styles.panelInner, { paddingLeft: 18 + entry.depth * 12 }]}
          onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
        >
          {open ? control : null}
        </View>
      </View>
      {/* the diamond terminal closes the accent line at its end */}
      {active ? <View style={styles.terminal} /> : null}
    </View>
  );
}

// a plain hairline marks a change of movement in the office
function RailDivider() {
  const styles = useThemedStyles(railStyles);
  return (
    <View style={styles.divider} aria-hidden>
      <View style={styles.dividerRule} />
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
  // the active picker folds on a second click; a new active entry reopens it
  // because only the entry it was folded on stays remembered
  const [collapsedId, setCollapsedId] = useState<string | null>(null);
  const pickerOpen = activeId !== null && collapsedId !== activeId;
  // while a click pins its row, leave the rail alone so the two don't fight
  const pinUntil = useRef(0);

  // arrows walk the outline, Enter follows the focused row, Escape folds the
  // picker: the rail reads as one list instead of isolated links
  useEffect(() => {
    const container: unknown = scrollRef.current;
    if (!(container instanceof HTMLElement)) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCollapsedId(activeId);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const rows = Array.from(
        container.querySelectorAll<HTMLElement>("[data-rail-row]"),
      );
      if (rows.length === 0) return;
      const current = rows.findIndex(
        (row) =>
          row === window.document.activeElement ||
          row.contains(window.document.activeElement),
      );
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = Math.max(
        0,
        Math.min(rows.length - 1, current === -1 ? 0 : current + step),
      );
      rows[next]?.focus();
      event.preventDefault();
    };
    container.addEventListener("keydown", onKeyDown);
    return () => container.removeEventListener("keydown", onKeyDown);
  }, [activeId]);

  // keep the active row visible by moving only the rail, never the page
  useEffect(() => {
    if (!activeId) return;
    if (performance.now() < pinUntil.current) return;
    const container: unknown = scrollRef.current;
    const row: unknown = rowRefs.current[activeId];
    if (!(container instanceof HTMLElement) || !(row instanceof HTMLElement)) {
      return;
    }
    // rect math, so the offsets stay right whatever the scroll's ancestors
    const containerTop = container.getBoundingClientRect().top;
    const rowRect = row.getBoundingClientRect();
    const top = rowRect.top - containerTop + container.scrollTop;
    const bottom = top + rowRect.height;
    if (top < container.scrollTop) {
      container.scrollTop = top - 8;
    } else if (bottom > container.scrollTop + container.clientHeight) {
      container.scrollTop = bottom - container.clientHeight + 8;
    }
  }, [activeId]);

  // hold the pressed row in place while the open picker swaps to it: the
  // panel collapsing above would otherwise drag the row up mid-click
  const pinRow = (id: string) => {
    const container: unknown = scrollRef.current;
    const row: unknown = rowRefs.current[id];
    if (!(container instanceof HTMLElement) || !(row instanceof HTMLElement)) {
      return;
    }
    const startTop = row.getBoundingClientRect().top;
    const started = performance.now();
    pinUntil.current = started + 260;
    const tick = () => {
      const top = row.getBoundingClientRect().top;
      if (Math.abs(top - startTop) > 0.5) {
        container.scrollTop += top - startTop;
      }
      if (performance.now() - started < 260) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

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
        {entries.map((entry, index) => {
          const previous = entries[index - 1];
          const startsGroup = previous
            ? railGroup(previous.sectionKey) !== railGroup(entry.sectionKey)
            : false;
          const expandable = hasRailControl(document, entry.sectionKey);
          return (
            <Fragment key={entry.id}>
              {startsGroup ? <RailDivider /> : null}
              <RailRow
                entry={entry}
                active={entry.id === activeId}
                expanded={pickerOpen}
                expandable={expandable}
                control={
                  entry.id === activeId && expandable
                    ? railControl(document, entry.sectionKey)
                    : null
                }
                onPress={() => {
                  // the active row toggles its picker instead of scrolling
                  // the page again under the reader; a row with nothing to
                  // configure just re-centers its section
                  if (entry.id === activeId) {
                    if (!expandable) {
                      jumpTo(entry.id);
                    } else {
                      setCollapsedId((id) =>
                        id === activeId ? null : activeId,
                      );
                    }
                    return;
                  }
                  pinRow(entry.id);
                  jumpTo(entry.id);
                }}
                onRef={(el) => {
                  rowRefs.current[entry.id] = el;
                }}
              />
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}
