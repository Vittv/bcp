import {
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pressable, Text, View } from "react-native";
import type { MenuKey, OfficeDocument } from "../../../lib/office/types";
import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { Chevron } from "../../shell/Chevron";
import { OfficeHeaderActions } from "../OfficeHeader";
import {
  CanticleControl,
  MenuView,
  PsalmCycleControl,
  SectionControl,
} from "../OfficeView.controls";
import {
  type OfficeRailEntry,
  type RailControl,
  type RailOutlineSource,
  railControlKey,
  railEntries,
  railGroup,
} from "./railEntries";
import { railStyles } from "./railStyles";
import { useActiveOfficeEntry } from "./useActiveOfficeEntry";

// the rail's own column: a wide inspector for the outline and its pickers,
// since it only exists on big screens
export const RAIL_COLUMN = 308;

// one row control as a node; the row decides which ones it opens
function railControlNode(
  document: OfficeDocument | undefined,
  control: RailControl,
): ReactNode {
  if (!document) return null;
  switch (control.kind) {
    case "section":
      return (
        <SectionControl sectionKey={control.sectionKey} document={document} />
      );
    case "menu": {
      const set = document.choices.menus?.[control.menu];
      return set ? (
        <MenuView menu={control.menu} set={set} officeId={document.office} />
      ) : null;
    }
    case "canticle":
      return <CanticleControl document={document} slot={control.slot} />;
    case "choice":
      // edition pickers still render in their own prose views; the rail
      // takes them over once their state moves here
      return null;
    case "psalm-cycle":
      return <PsalmCycleControl officeId={document.office} />;
  }
}

// what an edition row can configure, printed under the row until the picker
// itself moves into the rail
const MENU_CAPTIONS: Record<MenuKey, string> = {
  psalm: "Psalm",
  reading: "Reading",
  collect: "Collect",
  mission: "Prayers for Mission",
  blessing: "Closing Blessing",
  "added-prayer": "Additional Prayer",
};

function controlCaption(
  control: RailControl,
  hasPicker: boolean,
): string | undefined {
  if (control.kind === "choice" || control.kind === "canticle")
    return control.caption;
  if (control.kind === "menu" && !hasPicker) return MENU_CAPTIONS[control.menu];
  return undefined;
}

// moves only the rail, never the page, so a row and its picker stay in view
function revealRow(container: View | null, row: View | null) {
  if (!(container instanceof HTMLElement) || !(row instanceof HTMLElement)) {
    return;
  }
  // rect math, so the offsets stay right whatever the scroll's ancestors
  const containerTop = container.getBoundingClientRect().top;
  const rowRect = row.getBoundingClientRect();
  const top = rowRect.top - containerTop + container.scrollTop;
  const bottom = top + rowRect.height;
  if (rowRect.height >= container.clientHeight) {
    // taller than the rail: pin its head so the rest is reachable below
    container.scrollTop = top - 8;
  } else if (top < container.scrollTop) {
    container.scrollTop = top - 8;
  } else if (bottom > container.scrollTop + container.clientHeight) {
    container.scrollTop = bottom - container.clientHeight + 8;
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
  onReveal,
}: {
  entry: OfficeRailEntry;
  active: boolean;
  expanded: boolean;
  expandable: boolean;
  control: ReactNode;
  onPress: () => void;
  onRef: (el: View | null) => void;
  onReveal: (id: string) => void;
}) {
  const styles = useThemedStyles(railStyles);
  const [panelHeight, setPanelHeight] = useState(0);
  const open = active && expanded && expandable;
  // a picker can outgrow the rail (especially stacked under the sidebar):
  // once its panel settles, ask the rail to scroll it into view
  useEffect(() => {
    if (!open || panelHeight === 0) return;
    onReveal(entry.id);
  }, [open, panelHeight, entry.id, onReveal]);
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
  outline,
  document,
  fullWidth = false,
  headerActions = true,
}: {
  outline: RailOutlineSource;
  // the live 1979 document: only it has pickers the rail can open
  document?: OfficeDocument;
  // mobile's settings bar has no rail column to share
  fullWidth?: boolean;
  // the Offices page keeps its own masthead actions
  headerActions?: boolean;
}) {
  const styles = useThemedStyles(railStyles);
  const entries = useMemo(() => railEntries(outline), [outline]);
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

  const revealTimers = useRef<Record<string, number>>({});
  // wait out the panel's max-height transition and any click pinning
  const scheduleReveal = useCallback((id: string) => {
    window.clearTimeout(revealTimers.current[id]);
    const delay = Math.max(200, pinUntil.current - performance.now() + 20);
    revealTimers.current[id] = window.setTimeout(
      () => revealRow(scrollRef.current, rowRefs.current[id]),
      delay,
    );
  }, []);

  // keep the active row visible
  useEffect(() => {
    if (!activeId) return;
    if (performance.now() < pinUntil.current) return;
    revealRow(scrollRef.current, rowRefs.current[activeId]);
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
      {headerActions ? (
        <View style={styles.railActions}>
          <OfficeHeaderActions showLectionaryChip verbose />
        </View>
      ) : null}
      <View ref={scrollRef} style={styles.scroll}>
        {entries.map((entry, index) => {
          const previous = entries[index - 1];
          const startsGroup = previous
            ? railGroup(previous) !== railGroup(entry)
            : false;
          const expandable = entry.controls.length > 0;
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
                    ? entry.controls.map((control) => {
                        const caption = controlCaption(
                          control,
                          Boolean(document),
                        );
                        return (
                          <Fragment key={railControlKey(control)}>
                            {caption ? (
                              <Text style={styles.controlCaption}>
                                {caption}
                              </Text>
                            ) : null}
                            {railControlNode(document, control)}
                          </Fragment>
                        );
                      })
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
                onReveal={scheduleReveal}
              />
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}
