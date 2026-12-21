import { Text, View } from "react-native";
import type { PsalmPassage } from "../../lib/content/types";
import { SERIF_FONT, SERIF_ITALIC_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";

const MEDIANT = "\u2009";

export type PsalmSize = "reading" | "body";

function Verse({
  verse,
  size,
  numbered,
}: {
  verse: PsalmPassage["verses"][number];
  size: PsalmSize;
  numbered: boolean;
}) {
  const styles = useThemedStyles(psalmStyles);
  return (
    <Text style={[styles.verse, size === "body" && styles.verseBody]}>
      {numbered ? (
        <Text
          style={[
            styles.verseNumber,
            size === "body" && styles.verseNumberBody,
          ]}
        >
          {verse.number}
        </Text>
      ) : null}
      {verse.text.replaceAll("*", MEDIANT)}
      {verse.stanza ? <Text style={styles.stanza}> {verse.stanza}</Text> : null}
    </Text>
  );
}

export function PsalmText({
  passage,
  size = "reading",
  numbered = true,
}: {
  passage: PsalmPassage;
  size?: PsalmSize;
  /** a song prints its lines without verse numbers */
  numbered?: boolean;
}) {
  const styles = useThemedStyles(psalmStyles);
  return (
    <View style={[styles.block, !numbered && styles.songBlock]}>
      {passage.verses.map((v) => (
        <Verse key={v.number} verse={v} size={size} numbered={numbered} />
      ))}
    </View>
  );
}

const psalmStyles = defineThemedStyles({
  block: {
    marginTop: 4,
  },
  // a song's lines follow its title directly
  songBlock: {
    marginTop: 0,
  },
  verse: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
  },
  verseBody: {
    fontSize: 18,
    lineHeight: 30,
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
  mediant: {
    fontSize: 18,
  },
  stanza: {
    fontFamily: SERIF_ITALIC_FONT,
    color: "var(--text-secondary)",
  },
});
