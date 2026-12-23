import { memo, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { ScriptureView } from "../../components/office/ScriptureView";
import { Chevron } from "../../components/shell/Chevron";
import { bibleBookName, useBible } from "../../context/BibleContext";
import { useTranslation } from "../../context/TranslationContext";
import { loadScriptureBook } from "../../lib/content/bible";
import { sliceKjvPassage } from "../../lib/content/kjv";
import type { KjvBook } from "../../lib/content/types";
import { HEADING_FONT, SERIF_FONT, SERIF_ITALIC_FONT } from "../../lib/fonts";
import { toRoman } from "../../lib/roman";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useViewport } from "../../lib/viewport";
import { sharedStyles as styleDef } from "../reference/styles";

export const BibleChapterBody = memo(function BibleChapterBody() {
  const { book, chapter, nextChapter, prevChapter, selectBook, books } =
    useBible();
  const { translation, apocrypha, paragraphs, columns } = useTranslation();
  const [bookData, setBookData] = useState<KjvBook | null | undefined>(
    undefined,
  );

  useEffect(() => {
    setBookData(undefined);
    if (!book) return;
    let active = true;
    loadScriptureBook({ translation, apocrypha }, book.abbrev).then((d) => {
      if (active) setBookData(d);
    });
    return () => {
      active = false;
    };
  }, [book, translation, apocrypha]);

  const styles = useThemedStyles(styleDef);
  const header = useThemedStyles(headerStyles);
  // the two-column option is never offered on mobile widths
  const viewport = useViewport();

  const passage = bookData && book ? sliceKjvPassage(bookData, chapter) : null;

  if (!book) return null;

  const total = book.chapters;
  const atStart = chapter <= 1;
  const atEnd = chapter >= total;

  const bookIdx = books.findIndex((b) => b.abbrev === book.abbrev);
  const prevBook = bookIdx > 0 ? books[bookIdx - 1] : null;
  const nextBook = bookIdx < books.length - 1 ? books[bookIdx + 1] : null;

  const handlePrev = () => {
    if (!atStart) {
      prevChapter();
    } else if (prevBook) {
      // step back onto the previous book's last chapter, mirroring the next arrow
      selectBook(prevBook.abbrev, prevBook.chapters);
    }
  };

  const handleNext = () => {
    if (!atEnd) {
      nextChapter();
    } else if (nextBook) {
      // a linear read: enter the next book at chapter 1, not at a place left there
      selectBook(nextBook.abbrev, 1);
    }
  };

  const showPrev = !atStart || prevBook;
  const showNext = !atEnd || nextBook;

  const range = passage
    ? passage.verses.length === 1
      ? String(passage.verses[0].number)
      : `${passage.verses[0].number}–${passage.verses[passage.verses.length - 1].number}`
    : null;

  return (
    <>
      <Text
        style={header.book}
        accessibilityLabel={`${bibleBookName(book.abbrev)}, chapter ${chapter}`}
      >
        {bibleBookName(book.abbrev)}
      </Text>
      <Text
        style={header.meta}
        accessibilityLabel={`Chapter ${chapter}${range ? `, verses ${range}` : ""}`}
      >
        <Text style={header.metaAccent}>Chapter {toRoman(chapter)}</Text>
        {range ? (
          <>
            {" | "}
            <Text style={header.range}>{range}</Text>
          </>
        ) : null}
      </Text>
      {passage ? (
        <ScriptureView
          passage={passage}
          size="body"
          accentJesus
          paragraphs={paragraphs}
          initials
          columns={columns && !viewport.isMobile}
          showReference={false}
        />
      ) : bookData === undefined ? (
        <Text style={styles.bibleLoading}>Loading…</Text>
      ) : (
        <Text style={styles.bibleLoading}>Text not available.</Text>
      )}

      <View style={styles.bibleBottomNav}>
        {showPrev ? (
          <Pressable
            style={({ hovered }) => [
              styles.bibleNavBtn,
              hovered && styles.bibleNavBtnHover,
            ]}
            onPress={handlePrev}
            accessibilityLabel={
              atStart ? `Previous book: ${prevBook?.book}` : "Previous chapter"
            }
          >
            <Chevron direction="left" size={8} />
            <Text style={styles.bibleNavLabel}>
              {atStart && prevBook ? prevBook.book : `Ch. ${chapter - 1}`}
            </Text>
          </Pressable>
        ) : (
          <View />
        )}
        {showNext ? (
          <Pressable
            style={({ hovered }) => [
              styles.bibleNavBtn,
              styles.bibleNavBtnRight,
              hovered && styles.bibleNavBtnHover,
            ]}
            onPress={handleNext}
            accessibilityLabel={
              atEnd ? `Next book: ${nextBook?.book}` : "Next chapter"
            }
          >
            <Text style={styles.bibleNavLabel}>
              {atEnd && nextBook ? nextBook.book : `Ch. ${chapter + 1}`}
            </Text>
            <Chevron direction="right" size={8} />
          </Pressable>
        ) : (
          <View />
        )}
      </View>
    </>
  );
});

// the chapter masthead: book over chapter and verse range, like a printed
// chapter opening
const headerStyles = defineThemedStyles({
  book: {
    fontFamily: HEADING_FONT,
    fontWeight: "500",
    fontSize: 36,
    lineHeight: 42,
    color: "var(--text)",
    marginTop: 2,
  },
  meta: {
    fontFamily: SERIF_FONT,
    fontSize: 15,
    color: "var(--text-secondary)",
    marginTop: 2,
    marginBottom: 32,
  },
  range: {
    fontFamily: SERIF_ITALIC_FONT,
    fontStyle: "italic",
  },
  // the chapter number takes the accent, the old rubricated red
  metaAccent: {
    color: "var(--accent)",
  },
});
