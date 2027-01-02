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
import { useOfficeSettings } from "../../../context/OfficeSettingsContext";
import { EMPTY_CUSTOMIZATION } from "../../../lib/office/customization";
import type { MenuKey, OfficeDocument } from "../../../lib/office/types";
import { SurfaceToneProvider } from "../../../lib/theme/surfaceTone";
import { useThemedStyles } from "../../../lib/theme/themedStyles";
import { FitContainerContext } from "../../dropdown";
import {
  type HostedControlNode,
  OFFICE_RESET_TOKEN,
  useHostedControls,
} from "../OfficeControlHost";
import {
  type HighlightTarget,
  useOfficeSectionHighlight,
} from "../OfficeSectionHighlight";
import {
  CanticleControl,
  LordsPrayerControl,
  MenuView,
  PsalmCycleControl,
  SectionControl,
} from "../OfficeView.controls";
import {
  anchorToken,
  controlMatchesAnchor,
  type OfficeRailEntry,
  type RailControl,
  type RailOutlineSource,
  railControlKey,
  railEntries,
  railGroup,
} from "./railEntries";
import { rowModified } from "./railMarks";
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
  if (control.kind === "lords-prayer") return <LordsPrayerControl />;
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
  "prayer-option": "Prayers and Thanksgivings",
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
  expandable,
  modified,
  control,
  onChrome,
  onPress,
  onRef,
  onReveal,
  onHoverIn,
  onHoverOut,
}: {
  entry: OfficeRailEntry;
  active: boolean;
  expandable: boolean;
  modified: boolean;
  control: ReactNode;
  onChrome: boolean;
  onPress: () => void;
  onRef: (el: View | null) => void;
  onReveal: (id: string) => void;
  onHoverIn: () => void;
  onHoverOut: () => void;
}) {
  const styles = useThemedStyles(railStyles);
  const [panelHeight, setPanelHeight] = useState(0);
  // active means open: a TOC row carries no chevron to fold it away
  const open = active && expandable;
  // a picker can outgrow the rail (especially stacked under the sidebar):
  // once its panel settles, ask the rail to scroll it into view
  useEffect(() => {
    if (!open || panelHeight === 0) return;
    onReveal(entry.id);
  }, [open, panelHeight, entry.id, onReveal]);
  return (
    <View
      ref={onRef}
      style={[styles.rowWrap, active && styles.rowActive]}
      // the whole expanded container counts, title and picker alike
      onPointerEnter={onHoverIn}
      onPointerLeave={onHoverOut}
    >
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
          { paddingLeft: 6 + entry.depth * 12 },
          hovered && (onChrome ? styles.rowHoverOnChrome : styles.rowHover),
        ]}
      >
        {expandable ? <View style={styles.mark} /> : null}
        <Text
          numberOfLines={1}
          style={[
            styles.rowText,
            entry.depth > 0 && styles.rowTextSub,
            entry.depth > 0 && onChrome && styles.rowTextSubOnChrome,
            active && styles.rowTextActive,
          ]}
        >
          {entry.label}
        </Text>
        {modified ? <Text style={styles.modified}>*</Text> : null}
      </Pressable>
      <View style={[styles.panel, { maxHeight: open ? panelHeight : 0 }]}>
        <View
          style={[styles.panelInner, { paddingLeft: 18 + entry.depth * 12 }]}
          onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
        >
          {open ? (
            // the pickers read as controls, not page text: their tone
            // follows the seat, soft on the reading page and the full chip
            // surface when the rail rides the sidebar's chrome. fitting them
            // to the panel keeps every row's chip one width
            <SurfaceToneProvider tone={onChrome ? "chrome" : "soft"}>
              <FitContainerContext.Provider value>
                {control}
              </FitContainerContext.Provider>
            </SurfaceToneProvider>
          ) : null}
        </View>
      </View>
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
  drawer = false,
  onChrome = false,
  showReset = true,
  header,
}: {
  outline: RailOutlineSource;
  // the live 1979 document: only it has pickers the rail can open
  document?: OfficeDocument;
  // mobile's settings bar has no rail column to share
  fullWidth?: boolean;
  // the phone drawer: tighter gutters than the stacked sheet
  drawer?: boolean;
  // the rail rides on chrome (sidebar slot, phone drawer) instead of the page
  onChrome?: boolean;
  // the caller's bar already shows the office reset
  showReset?: boolean;
  // a page control the caller owns (the Offices page's text mode, the rail's
  // action bar)
  header?: ReactNode;
}) {
  const styles = useThemedStyles(railStyles);
  const hosted = useHostedControls();
  // the stored choices, so a row can show that it left the printed default
  const { customizationFor } = useOfficeSettings();
  const customization = document
    ? customizationFor(document.office)
    : EMPTY_CUSTOMIZATION;
  const entries = useMemo(() => railEntries(outline), [outline]);
  // resolve each hosted picker to the row its anchor names, the same way
  // the outline places its own controls
  const hostedByToken = useMemo(() => {
    const byToken = new Map<string, HostedControlNode[]>();
    const leftovers: HostedControlNode[] = [];
    for (const [anchor, nodes] of hosted) {
      if (anchor === OFFICE_RESET_TOKEN) continue;
      const row =
        entries.find((entry) =>
          entry.controls.some((control) =>
            controlMatchesAnchor(control, anchor),
          ),
        ) ?? entries.find((entry) => anchorToken(anchor) === entry.token);
      if (!row) {
        leftovers.push(...nodes);
        continue;
      }
      byToken.set(row.token, [...(byToken.get(row.token) ?? []), ...nodes]);
    }
    // a picker with no named row joins the last one rather than vanish
    const last = entries[entries.length - 1];
    if (last && leftovers.length > 0) {
      byToken.set(last.token, [
        ...(byToken.get(last.token) ?? []),
        ...leftovers,
      ]);
    }
    return byToken;
  }, [hosted, entries]);
  const resetControls = hosted.get(OFFICE_RESET_TOKEN) ?? [];
  const ids = useMemo(() => entries.map((entry) => entry.id), [entries]);
  const { activeId, jumpTo } = useActiveOfficeEntry(ids);
  // the office text tints the section under the pointer, or the last one
  // picked, until another row takes over
  const { setHighlighted } = useOfficeSectionHighlight();
  const [hoveredRow, setHoveredRow] = useState<HighlightTarget | null>(null);
  const [pickedRow, setPickedRow] = useState<HighlightTarget | null>(null);
  const pickTimer = useRef(0);
  // a pick tints only for a moment: a stuck state would keep recoloring the
  // office as the reader moves on
  const flashRow = (row: HighlightTarget) => {
    setPickedRow(row);
    window.clearTimeout(pickTimer.current);
    pickTimer.current = window.setTimeout(() => setPickedRow(null), 1600);
  };
  useEffect(() => {
    setHighlighted(hoveredRow ?? pickedRow);
  }, [hoveredRow, pickedRow, setHighlighted]);
  useEffect(
    () => () => {
      window.clearTimeout(pickTimer.current);
      setHighlighted(null);
    },
    [setHighlighted],
  );
  const scrollRef = useRef<View>(null);
  const rowRefs = useRef<Record<string, View | null>>({});
  // the active movement is the only one whose sub-entries stay in view: the
  // rail reads as one open section, not a wall of rows
  const openGroupId = useMemo(() => {
    if (!activeId) return null;
    const index = entries.findIndex((entry) => entry.id === activeId);
    for (let i = index; i >= 0; i--) {
      if (entries[i].depth === 0) return entries[i].id;
    }
    return null;
  }, [entries, activeId]);
  const visibleEntries = useMemo(() => {
    const out: OfficeRailEntry[] = [];
    let parent: string | null = null;
    for (const entry of entries) {
      if (entry.depth === 0) parent = entry.id;
      if (entry.depth === 0 || parent === openGroupId) out.push(entry);
    }
    return out;
  }, [entries, openGroupId]);
  // while a click pins its row, leave the rail alone so the two don't fight
  const pinUntil = useRef(0);

  // arrows walk the outline: the rail reads as one list instead of isolated
  // links
  useEffect(() => {
    const container: unknown = scrollRef.current;
    if (!(container instanceof HTMLElement)) return;
    const onKeyDown = (event: KeyboardEvent) => {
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
  }, []);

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
    <SurfaceToneProvider tone={onChrome ? "chrome" : "page"}>
      <View
        role="navigation"
        accessibilityLabel="Office sections"
        style={[
          styles.rail,
          fullWidth && styles.railFull,
          drawer && styles.railDrawer,
        ]}
      >
        {header ? <View style={styles.railHeader}>{header}</View> : null}
        <View style={styles.scrollWrap}>
          <View ref={scrollRef} style={styles.scroll}>
            {visibleEntries.map((entry, index) => {
              const previous = visibleEntries[index - 1];
              const startsGroup = previous
                ? railGroup(previous) !== railGroup(entry)
                : false;
              // the mounted office view's own pickers win over the outline's
              // captions for the same row
              const hostedNodes = hostedByToken.get(entry.token) ?? [];
              const controls = hostedNodes.length > 0 ? [] : entry.controls;
              const expandable = controls.length > 0 || hostedNodes.length > 0;
              const modified =
                rowModified(entry.controls, customization, document?.choices) ||
                hostedNodes.some((hosted) => hosted.modified);
              return (
                <Fragment key={entry.id}>
                  {startsGroup ? <RailDivider /> : null}
                  <RailRow
                    entry={entry}
                    active={entry.id === activeId}
                    onChrome={onChrome}
                    expandable={expandable}
                    modified={modified}
                    control={
                      entry.id === activeId && expandable ? (
                        <>
                          {hostedNodes.map(({ id, node }) => (
                            <Fragment key={id}>{node}</Fragment>
                          ))}
                          {controls.map((control) => {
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
                          })}
                        </>
                      ) : null
                    }
                    onPress={() => {
                      flashRow({ id: entry.id, sectionKey: entry.sectionKey });
                      // the active row is already open; a click just re-centers it
                      if (entry.id === activeId) {
                        jumpTo(entry.id);
                        return;
                      }
                      pinRow(entry.id);
                      jumpTo(entry.id);
                    }}
                    onRef={(el) => {
                      rowRefs.current[entry.id] = el;
                    }}
                    onReveal={scheduleReveal}
                    onHoverIn={() =>
                      setHoveredRow({
                        id: entry.id,
                        sectionKey: entry.sectionKey,
                      })
                    }
                    onHoverOut={() => setHoveredRow(null)}
                  />
                </Fragment>
              );
            })}
            {resetControls.length > 0 && showReset ? (
              <View style={styles.railReset}>
                {resetControls.map(({ id, node }) => (
                  <Fragment key={id}>{node}</Fragment>
                ))}
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </SurfaceToneProvider>
  );
}
