import { Fragment, useState } from "react";
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { Chevron } from "../../components/shell/Chevron";
import {
  booksFor,
  clearBookPos,
  clearSavedPositions,
  hasSavedPosition,
  useBible,
} from "../../context/BibleContext";
import { useTranslation } from "../../context/TranslationContext";
import {
  type BibleProgress,
  clearProgress,
  getAllProgress,
  resetBook,
} from "../../lib/content/bibleProgress";
import type { ScriptureBookMeta } from "../../lib/content/scripture";
import {
  formatBytes,
  KJV_BOOK_SIZES,
  KJVA_BOOK_SIZES,
  type ScriptureBookSize,
  totalBytes,
  WEB_BOOK_SIZES,
} from "../../lib/content/scriptureSizes";
import { CHROME_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { APOCRYPHA_OPTIONS, TRANSLATION_OPTIONS } from "../../lib/translations";
import { settingsStyles } from "./settingsStyles";
import { InlineToggleRow, SelectRow } from "./ui/SelectRow";
export function BibleSettingsPanel() {
  const styles = useThemedStyles(settingsStyles);
  const progress = useThemedStyles(progressStyles);
  const {
    translation,
    setTranslation,
    paragraphs,
    setParagraphs,
    columns,
    setColumns,
  } = useTranslation();
  // the corpus the reader has selected, and the switch that changes it. the
  // switch lives in the bible provider because it lands the reader on the
  // new corpus's own position, so the row means the same thing here as the
  // chip on the bar
  const { corpus, switchCorpus } = useBible();
  // storage is the source of truth; the counter is only ever bumped, so the
  // reset forces a fresh read below rather than caching a stale answer
  const [, reread] = useState(0);
  const marks = getAllProgress();
  // every chapter the reader can open in the corpus they have selected,
  // deuterocanonical included: reaching Sirach 40 is reading progress, so
  // it counts toward the same aggregate, and the total follows the corpus's
  // own book list
  const corpusBooks = booksFor(corpus);
  const books = [...corpusBooks.OT, ...corpusBooks.NT, ...corpusBooks.DC];
  const total = books.reduce((n, b) => n + b.chapters, 0);
  // clamped, so a stale mark can never push the total past a full bible
  const reached = books.reduce(
    (n, b) => n + Math.min(marks[b.abbrev] ?? 0, b.chapters),
    0,
  );
  // a position with no mark is an upgrading reader, so the reset stays live.
  // the gate spans both corpora, so a reader who read in the other one can
  // still clear it from here
  const hasProgress = reached > 0 || hasSavedPosition();
  const reset = () => {
    clearProgress();
    clearSavedPositions();
    reread((v) => v + 1);
  };

  const handleResetBook = (abbrev: string) => {
    resetBook(abbrev);
    clearBookPos(abbrev);
    reread((v) => v + 1);
  };

  return (
    <>
      <View style={[styles.section, styles.sectionRaised, styles.sectionFlush]}>
        <View style={styles.groupRow}>
          <Text style={styles.groupLabel}>Bible</Text>
        </View>
        <View style={styles.fontGroup}>
          <SelectRow
            label="Translation"
            description={
              TRANSLATION_OPTIONS.find((o) => o.id === translation)
                ?.description ?? ""
            }
            value={translation}
            options={TRANSLATION_OPTIONS.map(({ id, label }) => ({
              id,
              label,
            }))}
            onChange={setTranslation}
          />
          <View style={styles.fontGroupDivider} />
          <SelectRow
            label="Apocrypha"
            description={
              APOCRYPHA_OPTIONS.find((o) => o.id === corpus)?.description ?? ""
            }
            value={corpus}
            options={APOCRYPHA_OPTIONS.map(({ id, label }) => ({ id, label }))}
            onChange={switchCorpus}
          />
          <View style={styles.fontGroupDivider} />
          <InlineToggleRow
            label="Paragraph Layout"
            value={paragraphs}
            onChange={setParagraphs}
            description="Flow verses into paragraphs like a printed Bible. Off reads one verse per line."
          />
          <View style={styles.fontGroupDivider} />
          <InlineToggleRow
            label="Two-Column Layout"
            value={columns}
            onChange={setColumns}
            description="Flow the Bible text into two columns with a rule between them. Not offered on mobile widths."
          />
        </View>
      </View>
      <View style={[styles.section, styles.sectionFlush]}>
        <View style={styles.groupRow}>
          <Text style={styles.groupLabel}>Scripture Data</Text>
          <Text style={styles.settingDescription}>
            Size of scripture included in the app.
          </Text>
        </View>
        <View style={styles.dataGroups}>
          <TranslationGroup
            title="King James Version"
            sections={[
              {
                title: "Old Testament",
                items: KJV_BOOK_SIZES.filter((b) => b.testament === "OT"),
              },
              {
                title: "New Testament",
                items: KJV_BOOK_SIZES.filter((b) => b.testament === "NT"),
              },
              { title: "Apocrypha (KJVA)", items: KJVA_BOOK_SIZES },
            ]}
          />
          <TranslationGroup
            title="World English Bible"
            sections={[
              {
                title: "Old Testament",
                items: WEB_BOOK_SIZES.filter((b) => b.testament === "OT"),
              },
              {
                title: "New Testament",
                items: WEB_BOOK_SIZES.filter((b) => b.testament === "NT"),
              },
              {
                title: "Apocrypha (WEB)",
                items: WEB_BOOK_SIZES.filter((b) => b.testament === "DC"),
              },
            ]}
          />
        </View>
      </View>
      <View style={[styles.section, styles.sectionFlush]}>
        <View style={styles.groupRow}>
          <Text style={styles.groupLabel}>Reading Progress</Text>
        </View>
        <View style={styles.fontGroup}>
          <View style={progress.row}>
            <View style={progress.copy}>
              <Text style={progress.value}>
                {`${Math.round((reached / total) * 100)}% reached`}
              </Text>
              <Text style={progress.detail}>
                {`${reached} of ${total} chapters`}
              </Text>
            </View>
            <Text
              style={[
                styles.option,
                styles.resetBtn,
                !hasProgress && styles.optionDisabled,
              ]}
              onPress={reset}
              aria-disabled={!hasProgress}
            >
              Reset
            </Text>
          </View>
          <View style={styles.fontGroupDivider} />
          {[
            { title: "Old Testament", books: corpusBooks.OT },
            { title: "New Testament", books: corpusBooks.NT },
            { title: "Apocrypha", books: corpusBooks.DC },
          ]
            .filter((g) => g.books.length > 0)
            .map((g) => (
              <Fragment key={g.title}>
                <ProgressGroup
                  title={g.title}
                  books={g.books}
                  marks={marks}
                  onResetBook={handleResetBook}
                />
                <View style={styles.fontGroupDivider} />
              </Fragment>
            ))}
          <Text style={[styles.settingDescription, progress.note]}>
            Forgets which chapters you have reached and where you left off, so
            both start over.
          </Text>
        </View>
      </View>
    </>
  );
}

type SizeSection = { title: string; items: ScriptureBookSize[] };

function TranslationGroup({
  title,
  sections,
}: {
  title: string;
  sections: SizeSection[];
}) {
  const styles = useThemedStyles(settingsStyles);
  const [open, setOpen] = useState(false);
  const allItems = sections.flatMap((section) => section.items);
  return (
    <View style={styles.dataGroup}>
      <Pressable
        style={({ hovered }) => [
          styles.dataGroupHeader,
          styles.dataGroupHeaderPressable,
          hovered && styles.dataGroupHeaderHover,
        ]}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={styles.dataGroupTitleRow}>
          <Chevron direction={open ? "down" : "right"} size={5} stroke={1.5} />
          <Text style={styles.dataGroupTitle}>{title}</Text>
        </View>
        <Text style={styles.dataGroupTotal}>
          {formatBytes(totalBytes(allItems))}
        </Text>
      </Pressable>
      {open ? (
        <View style={styles.dataList}>
          {sections.map((section) => (
            <View key={section.title} style={styles.dataRow}>
              <Text style={styles.dataName} numberOfLines={1}>
                {section.title}
              </Text>
              <Text style={styles.dataSize}>
                {formatBytes(totalBytes(section.items))}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// the progress row's own voice, matching the dropdown rows around it

function ProgressLine({ fraction }: { fraction: number }) {
  const progress = useThemedStyles(progressStyles);
  const clamped = Math.max(0, Math.min(1, fraction));
  return (
    <View
      style={progress.track}
      accessibilityLabel={`${Math.round(clamped * 100)} percent`}
    >
      <View style={[progress.fill, { width: `${clamped * 100}%` }]} />
    </View>
  );
}

// one testament: a bar over its books, expanded to a bar per book
function ProgressGroup({
  title,
  books,
  marks,
  onResetBook,
}: {
  title: string;
  books: ScriptureBookMeta[];
  marks: BibleProgress;
  onResetBook: (abbrev: string) => void;
}) {
  const progress = useThemedStyles(progressStyles);
  const [open, setOpen] = useState(false);
  const total = books.reduce((n, b) => n + b.chapters, 0);
  const reached = books.reduce(
    (n, b) => n + Math.min(marks[b.abbrev] ?? 0, b.chapters),
    0,
  );
  return (
    <View>
      <Pressable
        style={({ hovered }) => [
          progress.groupRow,
          hovered && progress.rowHover,
        ]}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Chevron direction={open ? "down" : "right"} size={5} stroke={1.5} />
        <Text style={progress.groupTitle}>{title}</Text>
        <ProgressLine fraction={total ? reached / total : 0} />
        <Text style={progress.count}>{`${reached}/${total}`}</Text>
      </Pressable>
      {open
        ? books.map((b) => {
            const read = Math.min(marks[b.abbrev] ?? 0, b.chapters);
            const hasMark = read > 0;
            return (
              <View key={b.abbrev} style={progress.bookRow}>
                <Text style={progress.bookName} numberOfLines={1}>
                  {b.book}
                </Text>
                <ProgressLine fraction={read / b.chapters} />
                <Text style={progress.bookCount}>
                  {`${read}/${b.chapters}`}
                </Text>
                <Text
                  style={[
                    progress.resetBtn,
                    !hasMark && progress.resetDisabled,
                  ]}
                  onPress={hasMark ? () => onResetBook(b.abbrev) : undefined}
                  aria-disabled={!hasMark}
                >
                  ×
                </Text>
              </View>
            );
          })
        : null}
    </View>
  );
}

// hover fades in and out instead of snapping
const ROW_TRANSITION: ViewStyle = {
  transitionProperty: "background-color",
  transitionDuration: "160ms",
  transitionTimingFunction: "ease-out",
};

const progressStyles = defineThemedStyles({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  value: {
    fontFamily: CHROME_FONT,
    fontSize: 14,
    fontWeight: "500",
    color: "var(--text)",
  },
  detail: {
    fontFamily: CHROME_FONT,
    fontSize: 12,
    lineHeight: 16,
    color: "var(--text-secondary)",
  },
  groupRow: {
    ...ROW_TRANSITION,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  // the soft surface is one step above the page, so the row tints instead
  // of reading as a solid button
  rowHover: {
    backgroundColor: "var(--surface-soft)",
  },
  groupTitle: {
    fontFamily: CHROME_FONT,
    fontSize: 13,
    fontWeight: "600",
    color: "var(--text)",
    width: 110,
  },
  count: {
    fontFamily: CHROME_FONT,
    fontSize: 11,
    color: "var(--text-secondary)",
    width: 58,
    textAlign: "right",
  },
  bookRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 29,
    paddingRight: 14,
    paddingVertical: 4,
  },
  bookName: {
    fontFamily: CHROME_FONT,
    fontSize: 12,
    color: "var(--text)",
    width: 110,
  },
  bookCount: {
    fontFamily: CHROME_FONT,
    fontSize: 10,
    color: "var(--text-secondary)",
    width: 58,
    textAlign: "right",
  },
  resetBtn: {
    fontFamily: CHROME_FONT,
    fontSize: 14,
    color: "var(--text-secondary)",
    width: 16,
    textAlign: "center",
    cursor: "pointer",
  },
  resetDisabled: {
    opacity: 0.3,
    cursor: "default",
  },
  track: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "var(--border)",
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: "var(--accent)",
  },
  note: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
