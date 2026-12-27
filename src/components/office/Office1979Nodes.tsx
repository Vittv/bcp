/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "../../context/TranslationContext";
import {
  fullBookRef,
  getScripturePassagesFromDolRef,
} from "../../lib/content/bible";
import { appointmentInCollectTitle } from "../../lib/content/collects";
import type { OfficeDocumentNode } from "../../lib/content/officeDocument";
import type {
  CanticlePassage,
  KjvPassage,
  OfficeId,
  OfficeSpeaker,
} from "../../lib/content/types";
import type { ComposedLesson } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { useMinheading } from "./contentHeadings";
import { DropCapParagraph } from "./DropCapParagraph";
import { LessonCitation } from "./LessonCitation";
import { MentionedText } from "./MentionedText";
import { MenuAnchor } from "./OfficeControls";
import { type ScriptureConfig, SPEAKER_LABEL } from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { PsalmText } from "./PsalmText";
import { ScriptureView } from "./ScriptureView";
import { SectionHeadingRule } from "./SectionHeadingRule";

type NodeViewProps = {
  node: OfficeDocumentNode;
  showRubrics: boolean;
  showSpeakers: boolean;
  todaySlug?: string;
  officeId: OfficeId;
  scripture: ScriptureConfig;
  dropCap?: boolean;
  flushTop?: boolean;
  speakerColWidth?: number;
  continuationSpeaker?: string;
};

function SpeakerLabel({ speaker }: { speaker: OfficeSpeaker }) {
  const styles = useThemedStyles(officeViewStyles);
  return (
    <Text style={[styles.speaker, styles.speakerLabelLeft]}>
      {SPEAKER_LABEL[speaker]}
    </Text>
  );
}

export function LessonRow({
  lesson,
  scripture,
  flushTop = false,
}: {
  lesson: ComposedLesson;
  scripture: ScriptureConfig;
  flushTop?: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const { paragraphs } = useTranslation();
  const [passages, setPassages] = useState<KjvPassage[]>([]);

  useEffect(() => {
    let cancelled = false;
    getScripturePassagesFromDolRef(scripture, lesson.ref).then((ps) => {
      if (!cancelled) setPassages(ps);
    });
    return () => {
      cancelled = true;
    };
  }, [lesson.ref, scripture]);

  return (
    <View style={[styles.lessonRow, flushTop && styles.lessonRowFirst]}>
      <LessonCitation
        style={styles.lessonRef}
        label={lesson.label}
        citation={`${fullBookRef(lesson.ref)}${lesson.optional ? "  (optional)" : ""}`}
      />
      {passages.map((p, i) => {
        const first = p.verses[0]?.number;
        const last = p.verses[p.verses.length - 1]?.number;
        return (
          <ScriptureView
            key={`${p.book}-${p.chapter}-${first ?? "x"}-${last ?? "x"}`}
            passage={p}
            paragraphs={paragraphs}
            accentJesus={scripture.accentJesus}
            // one initial per lesson, on its first passage
            initials={paragraphs && i === 0}
            showReference={false}
          />
        );
      })}
      {passages.length === 0 ? (
        <Text style={styles.lessonMissing}>Reading text not available</Text>
      ) : null}
    </View>
  );
}

export function CanticleView({
  passage,
  flushTop = false,
}: {
  passage: CanticlePassage | null;
  flushTop?: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const minheading = useMinheading();
  return (
    <MenuAnchor
      style={[styles.canticleBlock, flushTop && styles.canticleBlockFirst]}
    >
      {passage ? (
        <>
          <Text style={[minheading, styles.canticleHeading]}>
            {passage.title}
          </Text>
          {passage.latin ? (
            <Text style={styles.canticleLatin}>{passage.latin}</Text>
          ) : null}
          {passage.sections.map((section, i) => (
            // sections are fixed liturgical text without stable ids
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
            <View key={`${section.title ?? "section"}-${i}`}>
              {section.title ? (
                <Text style={styles.canticleSection}>{section.title}</Text>
              ) : null}
              {section.verses.map((verse, j) => (
                <Text
                  // verses are fixed text with no stable id; the index is the key
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
                  key={j}
                  style={styles.canticleVerse}
                >
                  {verse}
                </Text>
              ))}
            </View>
          ))}
        </>
      ) : (
        <Text style={styles.canticleNone}>No canticle after this reading.</Text>
      )}
    </MenuAnchor>
  );
}

export function NodeView({
  node,
  showRubrics,
  showSpeakers,
  todaySlug,
  officeId,
  scripture,
  dropCap = false,
  flushTop = false,
  speakerColWidth,
  continuationSpeaker,
}: NodeViewProps) {
  const styles = useThemedStyles(officeViewStyles);
  const minheading = useMinheading();
  switch (node.kind) {
    case "heading":
      return (
        <Text
          style={[
            minheading,
            flushTop ? styles.blockHeadingFirst : styles.blockHeading,
          ]}
        >
          {node.text}
        </Text>
      );
    case "section-heading":
      return <SectionHeadingRule text={node.text} />;
    case "menu":
      // the rail renders printed menus
      return null;
    case "rubric":
      if (!showRubrics) return null;
      return (
        <Text
          style={[
            styles.rubric,
            node.text === "All repeat the Antiphon" &&
              styles.rubricRepeatAntiphon,
          ]}
        >
          {node.text}
        </Text>
      );
    case "text": {
      const asterisk = node.text.indexOf(" * ");
      const hasHalfVerse = asterisk !== -1;
      const inlineCitation =
        (officeId === "noonday" || officeId === "compline") && !!node.citation;
      const canDropCap = dropCap && !hasHalfVerse && node.text.length > 0;
      if (canDropCap) {
        return (
          <DropCapParagraph
            text={node.text}
            style={styles.text}
            todaySlug={todaySlug}
            citation={node.citation}
            inlineCitation={inlineCitation}
          />
        );
      }
      const hasSpeaker = !!(node.speaker && showSpeakers);
      const isLordsPrayer = /^our father\b/i.test(node.text.trimStart());
      const body = hasHalfVerse ? (
        <>
          <MentionedText
            text={node.text.slice(0, asterisk + 2).trimEnd()}
            todaySlug={todaySlug}
          />
          {"\n"}
          <Text style={styles.halfVerse}>
            <MentionedText
              text={node.text.slice(asterisk + 3).trimStart()}
              todaySlug={todaySlug}
            />
          </Text>
        </>
      ) : (
        <MentionedText
          text={
            isLordsPrayer
              ? node.text.replace(/\s*\n\s*/g, " ").trim()
              : node.text
          }
          todaySlug={todaySlug}
        />
      );
      const continuation = !hasSpeaker && !!speakerColWidth;
      return hasSpeaker || continuation ? (
        <View style={styles.speakerRow}>
          <View
            style={[
              styles.speakerLabelCol,
              speakerColWidth
                ? { width: speakerColWidth }
                : styles.speakerLabelColAuto,
            ]}
          >
            {hasSpeaker ? (
              <SpeakerLabel
                // SAFETY: hasSpeaker guarantees node.speaker is a valid OfficeSpeaker.
                speaker={node.speaker as OfficeSpeaker}
              />
            ) : null}
          </View>
          <View style={styles.speakerTextCol}>
            <Text
              style={[
                styles.text,
                styles.speakerTextColText,
                ((hasSpeaker &&
                  (node.speaker === "people" || node.speaker === "all")) ||
                  continuationSpeaker === "people" ||
                  continuationSpeaker === "all") &&
                  styles.textPeople,
              ]}
            >
              {body}
              {inlineCitation ? (
                <Text style={styles.textCitationInline}> {node.citation}</Text>
              ) : null}
            </Text>
            {!inlineCitation && node.citation ? (
              <Text style={styles.textCitation}>{node.citation}</Text>
            ) : null}
          </View>
        </View>
      ) : (
        <View>
          <Text
            style={[
              styles.text,
              (node.speaker === "people" || node.speaker === "all") &&
                showSpeakers &&
                styles.textPeople,
            ]}
          >
            {body}
            {inlineCitation ? (
              <Text style={styles.textCitationInline}> {node.citation}</Text>
            ) : null}
          </Text>
          {!inlineCitation && node.citation ? (
            <Text style={styles.textCitation}>{node.citation}</Text>
          ) : null}
        </View>
      );
    }
    case "psalm": {
      const citation = node.citation ?? "";
      const parts = citation.split(":");
      const title =
        parts.length > 1
          ? `Psalm ${parts[0]}:${parts[1]}`
          : `Psalm ${citation}`;
      return (
        <View style={[styles.psalmBlock, flushTop && styles.psalmBlockFirst]}>
          <Text style={styles.psalmTitle}>
            {title}
            {node.optional ? "  (optional)" : ""}
          </Text>
          {node.passage ? <PsalmText passage={node.passage} /> : null}
          {node.gloriaPatri ? (
            <Text style={styles.text}>{node.gloriaPatri}</Text>
          ) : null}
        </View>
      );
    }
    case "lessons":
      return (
        <View style={styles.lessonBlock}>
          {node.lessons.map((l, index) => (
            <LessonRow
              key={l.ref}
              lesson={l}
              scripture={scripture}
              flushTop={flushTop && index === 0}
            />
          ))}
        </View>
      );
    case "reading":
      return (
        <LessonRow
          lesson={node.lesson}
          scripture={scripture}
          flushTop={flushTop}
        />
      );
    case "canticle":
      return (
        <CanticleView passage={node.passage ?? null} flushTop={flushTop} />
      );
    case "collect":
      return (
        <View style={styles.collectBlock}>
          <Text style={styles.collectLabel}>
            <MentionedText
              text={
                node.slug
                  ? (node.appointment ?? node.passage.title)
                  : node.passage.title
              }
              todaySlug={todaySlug}
              slug={node.slug}
              collect={!!node.slug}
            />
          </Text>
          {node.appointment &&
          !node.slug &&
          !appointmentInCollectTitle(node.appointment, node.passage.title) ? (
            <Text style={styles.collectAppointment}>
              {`Appointed for ${node.appointment}`}
            </Text>
          ) : null}
          <DropCapParagraph
            text={node.passage.text}
            style={styles.collectText}
          />
        </View>
      );
    case "fixed-collect":
      return (
        <View style={styles.fixedCollectBlock}>
          {node.title ? (
            <Text style={minheading}>
              <MentionedText text={node.title} todaySlug={todaySlug} />
            </Text>
          ) : null}
          <DropCapParagraph text={node.text} style={styles.fixedCollectText} />
        </View>
      );
  }
}
