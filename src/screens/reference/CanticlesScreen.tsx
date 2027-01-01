import { memo, type ReactNode, useCallback, useEffect, useMemo } from "react";
import { Text, View } from "react-native";
import { useSubheading } from "../../components/office/contentHeadings";
import { useEdition } from "../../context/EditionContext";
import { usePalette } from "../../context/PaletteContext";
import type { CanticleEntry, CanticleSource } from "../../lib/content/canticle";
import { verseCount } from "../../lib/content/canticle";
import {
  canticleSourceFor,
  resolveCanticleKeyForEdition,
} from "../../lib/content/canticleSources";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import {
  DetailPage,
  EmptyMessage,
  IndexRow,
  noSelect,
  PickerButton,
  SplitPane,
  useReference,
} from "./shared";
import { sharedStyles as styleDef } from "./styles";
import { useIndexKeyboard } from "./useIndexKeyboard";

function groupLabelFor(
  source: CanticleSource,
  key: string,
): string | undefined {
  return source.groups?.().find((group) => group.keys.includes(key))?.label;
}

export function CanticlesScreen({
  isMobile,
  fontScale,
  onScrollProgress,
}: {
  isMobile: boolean;
  fontScale: number;
  onScrollProgress?: (pct: number) => void;
}) {
  const { openCanticle, setOpenCanticle } = useReference();
  const { edition } = useEdition();
  const key = resolveCanticleKeyForEdition(edition, openCanticle) ?? "";

  // keep the URL/state on a canticle key that exists in the current edition
  useEffect(() => {
    if (!openCanticle) return;
    if (openCanticle === key) return;
    if (key) setOpenCanticle(key);
  }, [openCanticle, key, setOpenCanticle]);
  const styles = useThemedStyles(styleDef);
  if (isMobile) {
    return (
      <View style={styles.container}>
        <DetailPage compact>
          <CanticleDetailBody canticleKey={key} />
        </DetailPage>
      </View>
    );
  }
  return (
    <SplitPane
      fontScale={fontScale}
      onScrollProgress={onScrollProgress}
      detail={<CanticleDetailBody canticleKey={key} key={`c${key}`} />}
      detailOpen
    />
  );
}

// the canticles bar mirrors the psalms bar: the sidebar-show button and
// the current-pick chip that re-opens the floating picker
export function CanticlesBar({ leading }: { leading?: ReactNode }) {
  const { openCanticle } = useReference();
  const { edition } = useEdition();
  const source = canticleSourceFor(edition);
  const palette = usePalette();
  const styles = useThemedStyles(styleDef);
  const key = resolveCanticleKeyForEdition(edition, openCanticle);
  const entry = key ? source.byKey(key) : source.list()[0];
  if (!entry) return null;
  const verses = verseCount(entry);
  const group = groupLabelFor(source, entry.key);
  return (
    <View style={[styles.bar, noSelect]}>
      <View style={styles.barLeft}>
        {leading}
        <PickerButton
          label={entry.title}
          meta={[group, `${verses} verse${verses === 1 ? "" : "s"}`]
            .filter(Boolean)
            .join(" · ")}
          onPress={() => palette.open("canticles")}
        />
      </View>
    </View>
  );
}

// the single source of truth for the index: every entry in order, with its
// title and a verse count
function useCanticleMeta() {
  const { edition } = useEdition();
  return useMemo(() => {
    const source = canticleSourceFor(edition);
    return source.list().map((entry) => ({
      key: entry.key,
      title: entry.title,
      verses: verseCount(entry),
    }));
  }, [edition]);
}

// memoized canticle row: a cursor flip re-renders only the two rows whose
// active state changed, instead of rebuilding the whole list every move
const CanticleRow = memo(function CanticleRow({
  item,
  active,
  selected,
  onSelect,
}: {
  item: { key: string; title: string; verses: number };
  active: boolean;
  selected: string | null;
  onSelect: (key: string | null) => void;
}) {
  const styles = useThemedStyles(styleDef);
  return (
    <IndexRow
      cursor={active}
      onPress={() => onSelect(selected === item.key ? null : item.key)}
    >
      {(a) => (
        <View style={styles.collectRowInner}>
          <Text
            numberOfLines={1}
            style={[styles.canticleIndexTitle, a && styles.rowTextActive]}
          >
            {item.title}
          </Text>
          <Text style={[styles.rowMeta, a && styles.rowTextActive]}>
            {item.verses} verse{item.verses === 1 ? "" : "s"}
          </Text>
        </View>
      )}
    </IndexRow>
  );
});

export function CanticleIndex({
  query,
  selected,
  onSelect,
}: {
  query: string;
  selected: string | null;
  onSelect: (key: string | null) => void;
}) {
  const { edition } = useEdition();
  const source = canticleSourceFor(edition);
  const all = useCanticleMeta();
  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (q === "") return all;
    return all.filter(
      (c) =>
        c.key.toLowerCase().startsWith(q) || c.title.toLowerCase().includes(q),
    );
  }, [all, q]);

  const onEnter = useCallback(
    (_i: number, c: { key: string; title: string; verses: number }) =>
      onSelect(c.key === selected ? null : c.key),
    [selected, onSelect],
  );
  const { cursor } = useIndexKeyboard(filtered, onEnter);
  const styles = useThemedStyles(styleDef);
  const cursorItem = filtered[cursor];
  if (filtered.length === 0) {
    return <EmptyMessage message={`No canticle matches “${query}”.`} />;
  }

  // when the query is empty the list keeps the edition's printed groups; a
  // filtered search collapses to a flat result set
  const printedGroups = source.groups?.() ?? [];
  const groups = printedGroups
    .map((group) => ({
      label: group.label,
      items: filtered.filter((c) => group.keys.includes(c.key)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <View style={styles.indexBody} dataSet={{ indexList: "" }}>
      {(q === "" && groups.length > 0
        ? groups
        : [{ label: null, items: filtered }]
      ).map((group) => (
        <View key={group.label ?? "results"} style={styles.collectGroup}>
          {group.label ? (
            <Text style={[styles.groupHeading, styles.groupHeadingIndex]}>
              {group.label}
            </Text>
          ) : null}
          {group.items.map((c) => (
            <CanticleRow
              key={c.key}
              item={c}
              active={c === cursorItem}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

// memoized: query keystrokes re-render the bar and index; the reading
// pane should sit still unless its canticle actually changes
const CanticleDetailBody = memo(function CanticleDetailBody({
  canticleKey,
}: {
  canticleKey: string;
}) {
  const { edition } = useEdition();
  const source = canticleSourceFor(edition);
  const entry = source.byKey(canticleKey);
  const styles = useThemedStyles(styleDef);
  if (!entry) return null;
  const verses = verseCount(entry);
  const group = groupLabelFor(source, entry.key);
  const printedNumber = /^\d+$/.test(entry.key)
    ? `Canticle ${entry.key}`
    : undefined;
  return (
    <>
      <Text style={styles.detailTitle}>{entry.title}</Text>
      <Text style={styles.detailSubtitle}>
        {[printedNumber, group, entry.latin, entry.source]
          .filter(Boolean)
          .join(" · ")}
        {printedNumber || group || entry.latin || entry.source ? " · " : ""}
        {verses} verse{verses === 1 ? "" : "s"}
      </Text>
      {entry.note ? (
        <Text style={styles.canticleNote}>{entry.note}</Text>
      ) : null}
      <CanticleText entry={entry} />
    </>
  );
});

// renders one canticle's sections and plain verses; unlike psalms the
// verses are unnumbered, so each section is a serif block of its own
function CanticleText({ entry }: { entry: CanticleEntry }) {
  const styles = useThemedStyles(styleDef);
  const subheading = useSubheading();
  return (
    <View>
      {entry.sections.map((section, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static sections, never reorder
        <View key={i} style={styles.canticleSection}>
          {section.title ? (
            <Text style={[subheading, styles.canticleSectionTitle]}>
              {section.title}
            </Text>
          ) : null}
          {section.verses.map((verse, j) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static verses, never reorder
            <Text key={j} style={styles.canticleVerse}>
              {verse}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}
