import { type ReactNode, useState } from "react";
import { Text, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import type { KjvPassage } from "../../lib/content/types";
import { SERIF_FONT, SERIF_ITALIC_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { DropCapInitial } from "./DropCapInitial";

export type ScriptureSize = "reading" | "body";

// web-only multi-column flow for the split reader; the extra keys are CSS
// properties react-native-web forwards, not RN style props
type WebColumnStyle = import("react-native").ViewStyle & {
  columnCount?: number;
  columnGap?: number;
  columnRuleWidth?: number;
  columnRuleStyle?: string;
  columnRuleColor?: string;
};
const WEB_COLUMNS: WebColumnStyle = {
  // multicol only applies to a block container, and RNW's View is flex by
  // default
  // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
  // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
  display: "block" as unknown as import("react-native").ViewStyle["display"],
  columnCount: 2,
  columnGap: 30,
  columnRuleWidth: 1,
  columnRuleStyle: "solid",
  columnRuleColor: "var(--border)",
};

// the reader's body line height, which the drop cap's box is built on
const LINE_HEIGHT = 30;

// split a verse at its words-of-Jesus spans so the accented runs keep their
// place in the sentence; out-of-range or overlapping spans are clamped
function AccentedText({
  text,
  spans,
  style,
}: {
  text: string;
  spans: number[][];
  style: import("react-native").TextStyle;
}) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  spans.forEach(([from, to]) => {
    const start = Math.max(cursor, Math.min(from, text.length));
    const end = Math.max(start, Math.min(to, text.length));
    if (start > cursor) parts.push(text.slice(cursor, start));
    if (end > start) {
      parts.push(
        <Text key={`${start}-${end}`} style={style}>
          {text.slice(start, end)}
        </Text>,
      );
    }
    cursor = end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

// one verse's text, optionally without its first `skip` characters (the
// initial and any punctuation hanging before it)
function VerseText({
  verse,
  accentJesus,
  skip = 0,
}: {
  verse: KjvPassage["verses"][number];
  accentJesus: boolean;
  skip?: number;
}) {
  const styles = useThemedStyles(scriptureStyles);
  const text = skip > 0 ? verse.text.slice(skip) : verse.text;
  if (accentJesus && verse.wordsOfJesus && verse.wordsOfJesus.length > 0) {
    const spans =
      skip > 0
        ? verse.wordsOfJesus
            .map(([a, b]) => [Math.max(0, a - skip), Math.max(0, b - skip)])
            .filter(([a, b]) => b > a)
        : verse.wordsOfJesus;
    return (
      <AccentedText text={text} spans={spans} style={styles.wordsOfJesus} />
    );
  }
  return <>{text}</>;
}

function Verse({
  verse,
  size,
  accentJesus,
}: {
  verse: KjvPassage["verses"][number];
  size: ScriptureSize;
  accentJesus: boolean;
}) {
  const styles = useThemedStyles(scriptureStyles);
  return (
    <Text style={[styles.verse, size === "body" && styles.verseBody]}>
      <Text
        style={[styles.verseNumber, size === "body" && styles.verseNumberBody]}
      >
        {verse.number}
      </Text>
      <VerseText verse={verse} accentJesus={accentJesus} />
    </Text>
  );
}

// a run of verses as one flowing paragraph, verse numbers kept inline
function Paragraph({
  verses,
  size,
  accentJesus,
  from = 0,
}: {
  verses: KjvPassage["verses"];
  size: ScriptureSize;
  accentJesus: boolean;
  // the opening paragraph renders its first verse itself
  from?: number;
}) {
  const styles = useThemedStyles(scriptureStyles);
  return (
    <>
      {verses.map((v, i) => {
        if (i < from) return null;
        return (
          <Text key={`${v.chapter ?? ""}:${v.number}`}>
            {i > 0 ? " " : null}
            <Text
              style={[
                styles.verseNumber,
                size === "body" && styles.verseNumberBody,
              ]}
            >
              {v.number}
            </Text>
            <VerseText verse={v} accentJesus={accentJesus} />
          </Text>
        );
      })}
    </>
  );
}

// a paragraph flattened into renderable pieces, so a range can be split
// across verse numbers and accent spans without losing either
type Piece =
  | { kind: "number"; number: number }
  | { kind: "text"; text: string; spans: number[][] };

function pieceLength(p: Piece): number {
  return p.kind === "number" ? String(p.number).length : p.text.length;
}

function buildPieces(verses: KjvPassage["verses"], skip: number): Piece[] {
  const pieces: Piece[] = [];
  verses.forEach((v, i) => {
    if (i > 0) pieces.push({ kind: "text", text: " ", spans: [] });
    pieces.push({ kind: "number", number: v.number });
    const cut = i === 0 ? skip : 0;
    const text = v.text.slice(cut);
    const spans = (v.wordsOfJesus ?? [])
      .map(([a, b]) => [Math.max(0, a - cut), Math.max(0, b - cut)])
      .filter(([a, b]) => b > a && a < text.length);
    pieces.push({ kind: "text", text, spans });
  });
  return pieces;
}

function clipSpans(spans: number[][], from: number, to: number): number[][] {
  return spans
    .map(([a, b]) => [Math.max(0, a - from), Math.min(to - from, b - from)])
    .filter(([a, b]) => b > a);
}

// render the [from, to) character range of a paragraph's pieces
function RangeText({
  pieces,
  from,
  to,
  size,
  accentJesus,
}: {
  pieces: Piece[];
  from: number;
  to: number;
  size: ScriptureSize;
  accentJesus: boolean;
}) {
  const styles = useThemedStyles(scriptureStyles);
  const out: ReactNode[] = [];
  let cursor = 0;
  pieces.forEach((p) => {
    const start = cursor;
    cursor += pieceLength(p);
    const a = Math.max(from, start);
    const b = Math.min(to, cursor);
    if (a >= b) return;
    if (p.kind === "number") {
      out.push(
        <Text
          key={`n${start}`}
          style={[
            styles.verseNumber,
            size === "body" && styles.verseNumberBody,
          ]}
        >
          {p.number}
        </Text>,
      );
      return;
    }
    const text = p.text.slice(a - start, b - start);
    const spans = clipSpans(p.spans, a - start, b - start);
    out.push(
      accentJesus && spans.length > 0 ? (
        <AccentedText
          key={`t${start}`}
          text={text}
          spans={spans}
          style={styles.wordsOfJesus}
        />
      ) : (
        text
      ),
    );
  });
  return <>{out}</>;
}

// the offices' beside/below rule: the beside text ends at the last space
// within 140 characters or 18 words, whichever comes first
function besideCut(pieces: Piece[]): number {
  const flat = pieces
    .map((p) => (p.kind === "number" ? String(p.number) : p.text))
    .join("");
  let splitIndex = -1;
  let count = 0;
  for (const m of flat.matchAll(/\s+/g)) {
    if ((m.index ?? 0) > 140) break;
    splitIndex = m.index ?? -1;
    count++;
    if (count >= 18) break;
  }
  return splitIndex <= 0 ? Math.min(140, flat.length - 1) : splitIndex;
}

// native cannot float, so the opening is split like the offices do it: the
// beside range sits in a column next to the cap, the rest runs full width
function NativeOpening({
  verses,
  size,
  accentJesus,
  prefix,
  initial,
  initialColor,
}: {
  verses: KjvPassage["verses"];
  size: ScriptureSize;
  accentJesus: boolean;
  prefix: string;
  initial: string;
  initialColor: string | undefined;
}) {
  const styles = useThemedStyles(scriptureStyles);
  const pieces = buildPieces(verses, prefix.length + 1);
  const total = pieces.reduce((n, p) => n + pieceLength(p), 0);
  const cut = besideCut(pieces);
  const textStyle = [styles.verse, size === "body" && styles.verseBody];
  return (
    <>
      <View style={styles.openingRow}>
        <Text style={textStyle}>
          <Text
            style={[
              styles.verseNumber,
              size === "body" && styles.verseNumberBody,
            ]}
          >
            {verses[0].number}
          </Text>
          {prefix}
        </Text>
        <DropCapInitial letter={initial} color={initialColor} />
        <View style={styles.openingRest}>
          <Text style={textStyle}>
            <RangeText
              pieces={pieces}
              from={0}
              to={cut}
              size={size}
              accentJesus={accentJesus}
            />
          </Text>
        </View>
      </View>
      <Text style={[textStyle, styles.paragraph]}>
        <RangeText
          pieces={pieces}
          from={cut}
          to={total}
          size={size}
          accentJesus={accentJesus}
        />
      </Text>
    </>
  );
}

// the first paragraph of a chapter, with an initial: a drop cap when the
// paragraph wraps to at least as many lines as the cap is deep, a raised
// inline cap when it is shorter. the paragraph is measured once, before the
// initial changes the wrap
function OpeningParagraph({
  verses,
  size,
  accentJesus,
}: {
  verses: KjvPassage["verses"];
  size: ScriptureSize;
  accentJesus: boolean;
}) {
  const styles = useThemedStyles(scriptureStyles);
  const { illuminatedDropCaps, tokens } = useTheme();
  const [lines, setLines] = useState<number | null>(null);
  const first = verses[0];
  // leading punctuation (an opening quote) hangs left of the initial; the
  // initial itself is the first letter
  const match = /^([^A-Za-z]*)([A-Za-z])/.exec(first?.text ?? "");
  const prefix = match?.[1] ?? "";
  const initial = match?.[2] ?? "";
  const canInitial = initial.length > 0;
  const skip = prefix.length + 1;
  // the illuminated cap spans three lines, the plain one two
  const capLines = illuminatedDropCaps ? 3 : 2;
  const paragraphStyle = [
    styles.verse,
    size === "body" && styles.verseBody,
    styles.paragraph,
  ];

  if (lines === null) {
    return (
      <Text
        style={paragraphStyle}
        onLayout={(e) => {
          if (lines !== null) return;
          const h = e.nativeEvent.layout.height;
          if (h > 0) setLines(Math.max(1, Math.round(h / LINE_HEIGHT)));
        }}
        onTextLayout={(e) => {
          if (lines !== null) return;
          setLines(e.nativeEvent.lines.length);
        }}
      >
        <Paragraph verses={verses} size={size} accentJesus={accentJesus} />
      </Text>
    );
  }

  if (!canInitial) {
    return (
      <Text style={paragraphStyle}>
        <Paragraph verses={verses} size={size} accentJesus={accentJesus} />
      </Text>
    );
  }

  // the initial belongs to the words of Jesus when the verse opens inside
  // one of his spans
  const initialAccent = (first.wordsOfJesus ?? []).some(
    ([a, b]) => a <= prefix.length && b > prefix.length,
  );
  const initialColor = initialAccent ? tokens.accent : undefined;

  // short paragraph: the cap sits on the first line instead of dropping
  if (lines < capLines) {
    return (
      <Text style={paragraphStyle}>
        <Text
          style={[
            styles.verseNumber,
            size === "body" && styles.verseNumberBody,
          ]}
        >
          {first.number}
        </Text>
        {prefix}
        <Text
          style={[styles.upCap, initialColor ? { color: initialColor } : null]}
        >
          {initial}
        </Text>
        <VerseText verse={first} accentJesus={accentJesus} skip={skip} />
        {verses.length > 1 ? " " : null}
        <Paragraph
          verses={verses}
          size={size}
          accentJesus={accentJesus}
          from={1}
        />
      </Text>
    );
  }

  // web: the number and any leading punctuation float ahead of the cap for
  // the cap's full depth, so the text wraps at one left edge on every cap line
  if (typeof document !== "undefined") {
    // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
    // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
    const webBlock = {
      display: "block",
    } as unknown as import("react-native").ViewStyle;
    // SAFETY: web-only float layout, same as the cap itself.
    // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
    const webNumberFloat = {
      float: "left",
      height: capLines * LINE_HEIGHT,
    } as unknown as import("react-native").ViewStyle;
    return (
      <View style={webBlock}>
        <View style={webNumberFloat}>
          <Text style={styles.verse}>
            <Text
              style={[
                styles.verseNumber,
                size === "body" && styles.verseNumberBody,
              ]}
            >
              {first.number}
            </Text>
            {prefix}
          </Text>
        </View>
        <DropCapInitial letter={initial} color={initialColor} web />
        <Text style={paragraphStyle}>
          <VerseText verse={first} accentJesus={accentJesus} skip={skip} />
          {verses.length > 1 ? " " : null}
          <Paragraph
            verses={verses}
            size={size}
            accentJesus={accentJesus}
            from={1}
          />
        </Text>
      </View>
    );
  }

  return (
    <NativeOpening
      verses={verses}
      size={size}
      accentJesus={accentJesus}
      prefix={prefix}
      initial={initial}
      initialColor={initialColor}
    />
  );
}

export function ScriptureView({
  passage,
  size = "reading",
  blockStyle,
  showReference = true,
  accentJesus = false,
  paragraphs = false,
  initials = false,
  columns = false,
}: {
  passage: KjvPassage;
  size?: ScriptureSize;
  blockStyle?: import("react-native").StyleProp<
    import("react-native").ViewStyle
  >;
  // the lesson title already names the passage, so it can drop the echo
  showReference?: boolean;
  // the reader may accent the words of Jesus; the offices render plain text
  accentJesus?: boolean;
  // flow consecutive verses into paragraphs; the offices and the reader both
  // follow the user's paragraph setting
  paragraphs?: boolean;
  // open each chapter with an initial; the reader always does, the offices
  // do once their lessons read in paragraphs
  initials?: boolean;
  // web-only: flow the text into two columns with a rule between them
  columns?: boolean;
}) {
  const styles = useThemedStyles(scriptureStyles);
  const first = passage.verses[0];
  const last = passage.verses[passage.verses.length - 1];
  const spansChapters = (last?.chapter ?? passage.chapter) > passage.chapter;
  const reference = spansChapters
    ? `${passage.book} ${passage.chapter}:${first?.number}–${last?.chapter}:${last?.number}`
    : `${passage.book} ${passage.chapter}:${first?.number}${passage.verses.length > 1 ? `–${last?.number}` : ""}`;

  let runningChapter = passage.chapter;

  // a paragraph runs from a verse that opens a block to the verse before the
  // next opener; a chapter change always breaks it
  const groups: KjvPassage["verses"][] = [];
  if (paragraphs) {
    let current: KjvPassage["verses"] = [];
    let currentChapter = passage.chapter;
    for (const v of passage.verses) {
      const chapter = v.chapter ?? passage.chapter;
      if (
        current.length === 0 ||
        v.block !== undefined ||
        chapter !== currentChapter
      ) {
        if (current.length > 0) groups.push(current);
        current = [];
        currentChapter = chapter;
      }
      current.push(v);
    }
    if (current.length > 0) groups.push(current);
  }

  if (paragraphs) {
    let groupChapter = passage.chapter;
    // the first paragraph of each chapter carries the initial
    let seenChapter = false;
    return (
      <View
        style={[
          styles.block,
          blockStyle,
          columns && typeof document !== "undefined" && WEB_COLUMNS,
        ]}
      >
        {showReference ? (
          <Text style={styles.reference}>{reference}</Text>
        ) : null}
        {groups.map((group) => {
          const chapter = group[0].chapter ?? passage.chapter;
          const showBreak = chapter !== groupChapter;
          groupChapter = chapter;
          const opening = !seenChapter || showBreak;
          seenChapter = true;
          return (
            <View key={`${chapter}:${group[0].number}`}>
              {showBreak ? (
                <Text style={styles.chapterBreak}>Chapter {chapter}</Text>
              ) : null}
              {opening && initials ? (
                <OpeningParagraph
                  verses={group}
                  size={size}
                  accentJesus={accentJesus}
                />
              ) : (
                <Text
                  style={[
                    styles.verse,
                    size === "body" && styles.verseBody,
                    styles.paragraph,
                  ]}
                >
                  <Paragraph
                    verses={group}
                    size={size}
                    accentJesus={accentJesus}
                  />
                </Text>
              )}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.block,
        blockStyle,
        columns && typeof document !== "undefined" && WEB_COLUMNS,
      ]}
    >
      {showReference ? <Text style={styles.reference}>{reference}</Text> : null}
      {passage.verses.map((v) => {
        const chapter = v.chapter ?? passage.chapter;
        const showBreak = chapter !== runningChapter;
        runningChapter = chapter;
        return (
          <View key={`${chapter}:${v.number}`}>
            {showBreak ? (
              <Text style={styles.chapterBreak}>Chapter {chapter}</Text>
            ) : null}
            <Verse verse={v} size={size} accentJesus={accentJesus} />
          </View>
        );
      })}
    </View>
  );
}

export const scriptureStyles = defineThemedStyles({
  block: {
    marginTop: 4,
    marginBottom: 0,
  },
  reference: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
    marginBottom: 6,
  },
  verse: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
    marginBottom: 4,
  },
  verseBody: {
    fontSize: 18,
    lineHeight: 30,
  },
  // paragraphs separate by space, not by a per-verse margin
  paragraph: {
    marginBottom: 10,
  },
  citation: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
  },
  verseNumber: {
    fontFamily: SERIF_FONT,
    fontSize: 12,
    lineHeight: 16,
    color: "var(--text-secondary)",
    marginRight: 3,
    fontWeight: "400",
  },
  verseNumberBody: {
    fontSize: 13,
    lineHeight: 17,
  },
  // the words of Jesus take the theme accent, at the body's own weight
  wordsOfJesus: {
    color: "var(--accent)",
  },
  // a raised cap for a paragraph too short to drop one into: bigger than the
  // text, but sharing its line box
  upCap: {
    fontSize: 28,
    lineHeight: 30,
  },
  // the opening paragraph's web float wrapper and its number's float are
  // cast at the call site, since the sheet is shared with native
  openingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  openingRest: {
    flex: 1,
  },
  chapterBreak: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 15,
    lineHeight: 25,
    color: "var(--text-secondary)",
    marginTop: 4,
    marginBottom: 4,
  },
});
