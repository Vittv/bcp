import {
  memo,
  type ReactNode,
  useCallback,
  useDeferredValue,
  useMemo,
} from "react";
import { Text, View } from "react-native";
import { DropCapParagraph } from "../../components/office/DropCapParagraph";
import { useEdition } from "../../context/EditionContext";
import { usePalette } from "../../context/PaletteContext";
import { collectPassage } from "../../lib/content/collects";
import {
  editionCollectPassage,
  type OlderEdition,
  searchEditionCollects,
} from "../../lib/content/collectsEdition";
import type {
  CollectPassage,
  CollectRite,
  CollectSection,
} from "../../lib/content/types";
import {
  type CollectHit,
  groupCollectHits,
  searchCollects,
} from "../../lib/reference/search";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import {
  type CollectSel,
  DetailPage,
  EmptyMessage,
  FIRST_COLLECT,
  IndexRow,
  noSelect,
  PickerButton,
  SplitPane,
  useReference,
} from "./shared";
import { defaultCollect } from "./shared/model";
import { sharedStyles as styleDef } from "./styles";
import { useIndexKeyboard } from "./useIndexKeyboard";

const RITE_LABELS: Record<CollectRite, string> = {
  traditional: "Traditional (Rite I)",
  contemporary: "Contemporary (Rite II)",
};

const SECTION_LABELS: Record<string, string> = {
  "church-year": "The Church Year",
  "holy-days": "Holy Days",
  "common-of-saints": "Common of Saints",
  "various-occasions": "Various Occasions",
};

function sectionLabel(section: string): string {
  return SECTION_LABELS[section] ?? section;
}

function churchYearSeason(title: string): string {
  if (
    /^Proper \d+/i.test(title) ||
    /after Pentecost|Trinity Sunday|after Trinity/i.test(title)
  ) {
    return "Season after Pentecost";
  }
  if (/Advent/i.test(title)) return "Advent";
  if (/Christmas|Holy Name|after Christmas/i.test(title)) return "Christmas";
  if (/Epiphany/i.test(title)) return "Epiphany";
  if (
    /Ash Wednesday|Lent|Palm Sunday|Holy Week|Maundy Thursday|Good Friday|Holy Saturday|Passion/i.test(
      title,
    )
  ) {
    return "Lent";
  }
  if (/Easter|Ascension|Pentecost|Whitsunday/i.test(title)) return "Easter";
  return "The Church Year";
}

function collectMetaLabel(section: string, title: string): string {
  if (section === "church-year") {
    const season = churchYearSeason(title);
    return season === "The Church Year"
      ? season
      : `The Church Year - ${season}`;
  }
  return sectionLabel(section);
}

function isOlderEdition(edition: string): edition is OlderEdition {
  return (
    edition === "1662ie" ||
    edition === "1662" ||
    edition === "1928" ||
    edition === "1962"
  );
}

// a selection restored from history or the palette may belong to another
// edition; fall back to the current day's collect (or first) so the pane never
// renders a title that the current corpus cannot resolve.
export function effectiveCollectSelection(
  edition: string,
  selected: CollectSel | null | undefined,
): CollectSel {
  if (isOlderEdition(edition)) {
    const fallback = defaultCollect(edition);
    return selected &&
      editionCollectPassage(edition, selected.section, selected.title)
      ? selected
      : fallback;
  }
  const fallback = edition === "1979" ? defaultCollect("1979") : FIRST_COLLECT;
  return selected &&
    collectPassage("traditional", selected.section, selected.title)
    ? selected
    : fallback;
}

export function CollectsScreen({
  isMobile,
  fontScale,
  onScrollProgress,
}: {
  isMobile: boolean;
  fontScale: number;
  onScrollProgress?: (pct: number) => void;
}) {
  const { edition } = useEdition();
  const { selectedCollect } = useReference();
  const styles = useThemedStyles(styleDef);
  const sel = effectiveCollectSelection(edition, selectedCollect);
  if (isMobile) {
    return (
      <View style={styles.container}>
        <DetailPage compact>
          <CollectCompare sel={sel} edition={edition} />
        </DetailPage>
      </View>
    );
  }
  return (
    <SplitPane
      fontScale={fontScale}
      onScrollProgress={onScrollProgress}
      detail={<CollectCompare sel={sel} edition={edition} key={sel.title} />}
      detailOpen
    />
  );
}

// the collects bar mirrors the psalms bar: the sidebar-show button and
// the current-pick chip that re-opens the floating picker
export function CollectsBar({ leading }: { leading?: ReactNode }) {
  const { edition } = useEdition();
  const { selectedCollect } = useReference();
  const palette = usePalette();
  const styles = useThemedStyles(styleDef);
  const sel = effectiveCollectSelection(edition, selectedCollect);
  return (
    <View style={[styles.bar, noSelect]}>
      <View style={styles.barLeft}>
        {leading}
        <PickerButton
          label={sel.title}
          meta={
            sel.section === "church-year"
              ? churchYearSeason(sel.title)
              : sectionLabel(sel.section)
          }
          onPress={() => palette.open("collects")}
        />
      </View>
    </View>
  );
}

// memoized collect row: a cursor flip re-renders only the two rows whose
// active state changed, instead of rebuilding the whole list every move
const CollectRow = memo(function CollectRow({
  hit,
  active,
  selected,
  onSelect,
}: {
  hit: CollectHit;
  active: boolean;
  selected: CollectSel | null;
  onSelect: (c: CollectSel | null) => void;
}) {
  const styles = useThemedStyles(styleDef);
  const isSelected =
    selected?.section === hit.section && selected?.title === hit.title;
  return (
    <IndexRow
      cursor={active}
      onPress={() =>
        onSelect(isSelected ? null : { section: hit.section, title: hit.title })
      }
    >
      {(a) => (
        <View style={styles.collectRowInner}>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[styles.collectIndexTitle, a && styles.rowTextActive]}
          >
            {hit.title}
          </Text>
        </View>
      )}
    </IndexRow>
  );
});

// selectable collect index for the floating picker: one row per collect
// (both rites share titles), grouped by section in printed order. same
// deferred-query logic as the psalm index so typing never blocks
export function CollectIndex({
  query,
  selected,
  onSelect,
}: {
  query: string;
  selected: CollectSel | null;
  onSelect: (c: CollectSel | null) => void;
}) {
  const { edition } = useEdition();
  const deferredQuery = useDeferredValue(query);
  const hits = useMemo<CollectHit[]>(() => {
    const found = isOlderEdition(edition)
      ? searchEditionCollects(edition, deferredQuery).map((c) => ({
          section: c.section,
          title: c.title,
          snippet: null,
        }))
      : searchCollects(deferredQuery);
    return groupCollectHits(found);
  }, [deferredQuery, edition]);
  const sections = useMemo(() => {
    const gs: CollectSection[] = [];
    for (const hit of hits) {
      if (!gs.some((s) => s === hit.section)) {
        gs.push(hit.section);
      }
    }
    return gs;
  }, [hits]);
  const effective = effectiveCollectSelection(edition, selected);
  const onEnter = useCallback(
    (_i: number, hit: CollectHit) =>
      onSelect(
        effective?.section === hit.section && effective?.title === hit.title
          ? null
          : { section: hit.section, title: hit.title },
      ),
    [effective, onSelect],
  );
  const { cursor } = useIndexKeyboard(hits, onEnter);
  const styles = useThemedStyles(styleDef);
  const cursorHit = hits[cursor];
  if (hits.length === 0) {
    return <EmptyMessage message={`No collects match “${deferredQuery}”.`} />;
  }
  return (
    <View style={styles.indexBody} dataSet={{ indexList: "" }}>
      {sections.map((section) => (
        <View key={section} style={styles.collectGroup}>
          <Text style={[styles.groupHeading, styles.groupHeadingIndex]}>
            {sectionLabel(section)}
          </Text>
          {hits
            .filter((h) => h.section === section)
            .map((hit) => (
              <CollectRow
                key={`${hit.section}:${hit.title}`}
                hit={hit}
                active={hit === cursorHit}
                selected={effective}
                onSelect={onSelect}
              />
            ))}
        </View>
      ))}
    </View>
  );
}

// stacked rites: Traditional on top, Contemporary below. the data pairs
// 1:1 by section and title, so a missing half is data rot.
// memoized so query keystrokes leave the reading pane alone
const CollectCompare = memo(function CollectCompare({
  sel,
  edition,
}: {
  sel: CollectSel;
  edition: string;
}) {
  const styles = useThemedStyles(styleDef);

  if (isOlderEdition(edition)) {
    const collect = editionCollectPassage(edition, sel.section, sel.title);
    if (!collect) return null;
    return (
      <>
        <Text style={styles.detailTitle}>{collect.title}</Text>
        <Text style={styles.detailSubtitle}>
          {collectMetaLabel(collect.section, collect.title)}
        </Text>
        <DropCapParagraph text={collect.text} style={styles.collectBody} />
      </>
    );
  }

  const traditional = collectPassage("traditional", sel.section, sel.title);
  const contemporary = collectPassage("contemporary", sel.section, sel.title);
  const columns = [traditional, contemporary].filter(
    (c): c is CollectPassage => c !== undefined,
  );
  if (columns.length === 0) return null;
  return (
    <>
      <Text style={styles.detailTitle}>{sel.title}</Text>
      <Text style={styles.detailSubtitle}>
        {collectMetaLabel(sel.section, sel.title)}
      </Text>
      <View style={styles.compareRow}>
        {columns.map((c) => (
          <View key={c.rite} style={styles.compareCol}>
            <Text style={styles.compareRite}>{RITE_LABELS[c.rite]}</Text>
            <DropCapParagraph text={c.text} style={styles.collectBody} />
          </View>
        ))}
      </View>
    </>
  );
});
