import { Text, View } from "react-native";
import { useTranslation } from "../../context/TranslationContext";
import { fullBookRef } from "../../lib/content/bible";
import type { OfficeDocumentNode } from "../../lib/content/officeDocument";
import type { EditionNodeStyles } from "./EditionOfficeView.helpers";
import { LessonCitation } from "./LessonCitation";
import { PsalmText } from "./PsalmText";
import { ScriptureView } from "./ScriptureView";

type LessonNode = Extract<OfficeDocumentNode, { kind: "lesson" }>;
type PsalmNode = Extract<OfficeDocumentNode, { kind: "psalm" }>;

/** one appointed lesson: label, reference, error and scripture text. */
export function LessonBlock({
  node,
  showError,
  flushTop = false,
  styles,
}: {
  node: LessonNode;
  showError: boolean;
  flushTop?: boolean;
  styles: Pick<
    EditionNodeStyles,
    "lessonBlock" | "lessonBlockFirst" | "lessonRef" | "rubric"
  >;
}) {
  const { paragraphs } = useTranslation();
  return (
    <View style={[styles.lessonBlock, flushTop && styles.lessonBlockFirst]}>
      <LessonCitation
        style={styles.lessonRef}
        label={node.label}
        citation={fullBookRef(node.normalized ?? node.ref ?? "Lesson")}
      />
      {node.error && showError ? (
        <Text style={styles.rubric}>{node.error}</Text>
      ) : null}
      {node.passages.map((p, i) => {
        const first = p.verses[0]?.number;
        const last = p.verses[p.verses.length - 1]?.number;
        return (
          <ScriptureView
            key={`${p.book}-${p.chapter}-${first ?? "x"}-${last ?? "x"}`}
            passage={p}
            paragraphs={paragraphs}
            // one initial per lesson, on its first passage
            initials={paragraphs && i === 0}
            showReference={false}
          />
        );
      })}
      {node.passages.length === 0 && !node.error ? (
        <Text style={styles.rubric}>Reading text not available.</Text>
      ) : null}
    </View>
  );
}

/** one appointed psalm set: citations, resolved passages, optional doxology. */
export function PsalmBlock({
  node,
  flushTop = false,
  styles,
}: {
  node: PsalmNode;
  flushTop?: boolean;
  styles: Pick<
    EditionNodeStyles,
    | "block"
    | "label"
    | "muted"
    | "psalmBlock"
    | "psalmBlockFirst"
    | "psalmSong"
    | "psalmSource"
    | "psalmTitle"
    | "text"
  >;
}) {
  const passages = node.passages ?? [];
  return (
    <View style={styles.block}>
      {passages.length > 0 ? (
        passages.map(({ ref, passage }, index) => (
          <View
            key={`${ref}-${passage.verses[0]?.number ?? 0}`}
            style={[
              styles.psalmBlock,
              flushTop && index === 0 && styles.psalmBlockFirst,
              node.song && styles.psalmSong,
            ]}
          >
            {node.song ? null : (
              <Text style={styles.psalmTitle}>
                {ref.startsWith("Psalm") ? ref : `Psalm ${ref}`}
              </Text>
            )}
            <PsalmText passage={passage} numbered={!node.song} />
            {node.gloriaPatri ? (
              <Text style={styles.text}>{node.gloriaPatri}</Text>
            ) : null}
          </View>
        ))
      ) : (
        <Text style={styles.label}>{(node.refs ?? []).join(", ")}</Text>
      )}
      {node.source ? (
        <Text style={[styles.muted, styles.psalmSource]}>
          {node.source === "proper"
            ? "Proper Psalms"
            : "Thirty Day Psalm Cycle"}
        </Text>
      ) : null}
    </View>
  );
}
