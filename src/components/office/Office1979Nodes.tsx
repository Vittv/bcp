/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { getScripturePassagesFromDolRef } from "../../lib/content/bible";
import { appointmentInCollectTitle } from "../../lib/content/collects";
import type {
  OfficeControls,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import type {
  CanticlePassage,
  KjvPassage,
  OfficeId,
  OfficeSpeaker,
} from "../../lib/content/types";
import type {
  ComposedLesson,
  ComposedSection,
  OfficeChoices,
} from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { useSubheading } from "./contentHeadings";
import { DropCapParagraph } from "./DropCapParagraph";
import { MentionedText } from "./MentionedText";
import { ChoiceMenu, MenuAnchor } from "./OfficeControls";
import {
  canticleOptions,
  INVITATORY_LABEL,
  type ScriptureConfig,
  SPEAKER_LABEL,
} from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { menuControl } from "./officeMenus";
import { PsalmText } from "./PsalmText";
import { ScriptureView } from "./ScriptureView";
import { SectionHeadingRule } from "./SectionHeadingRule";

type NodeViewProps = {
  node: OfficeDocumentNode;
  showRubrics: boolean;
  showSpeakers: boolean;
  todaySlug?: string;
  officeId: OfficeId;
  rite: "One" | "Two" | null;
  choices: OfficeChoices;
  controls: OfficeControls;
  fullText: boolean;
  scripture: ScriptureConfig;
  sectionKey: ComposedSection["key"];
  dropCap?: boolean;
  speakerColWidth?: number;
  continuationSpeaker?: string;
  sticky?: boolean;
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
}: {
  lesson: ComposedLesson;
  scripture: ScriptureConfig;
}) {
  const styles = useThemedStyles(officeViewStyles);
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
    <View style={styles.lessonRow}>
      <Text style={styles.lessonRef}>
        <Text style={styles.lessonLabel}>{lesson.label}: </Text>
        {lesson.ref}
        {lesson.optional ? "  (optional)" : ""}
      </Text>
      {passages.map((p) => {
        const first = p.verses[0]?.number;
        const last = p.verses[p.verses.length - 1]?.number;
        return (
          <ScriptureView
            key={`${p.book}-${p.chapter}-${first ?? "x"}-${last ?? "x"}`}
            passage={p}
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
  slot,
  suggestedNumber,
  officeId,
  rite,
  fullText,
}: {
  passage: CanticlePassage | null;
  slot: 1 | 2;
  suggestedNumber: number | null;
  officeId: OfficeId;
  rite: "One" | "Two" | null;
  fullText: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const subheading = useSubheading();
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const customization = customizationFor(officeId);
  const key = slot === 1 ? "canticle1" : "canticle2";
  const chosen = customization[key];
  // canticles render as left-aligned verse lines without drop caps
  const value =
    chosen === undefined
      ? "suggested"
      : chosen === null
        ? "none"
        : String(chosen);
  const options = canticleOptions(suggestedNumber, rite);
  return (
    <MenuAnchor style={styles.canticleBlock}>
      {passage ? (
        <>
          {fullText ? (
            <Text style={[subheading, styles.canticleHeading]}>
              {`Canticle ${passage.number}. ${passage.title}`}
            </Text>
          ) : (
            <ChoiceMenu
              variant="inline"
              value={value}
              options={options}
              label={`Canticle for reading ${slot}`}
              accessibilityLabel={`Canticle after reading ${slot}`}
              triggerLabel={passage.title}
              triggerTextStyle={[subheading, styles.canticleHeading]}
              onChange={(id) =>
                setOfficeChoice(officeId, {
                  [key]:
                    id === "suggested"
                      ? undefined
                      : id === "none"
                        ? null
                        : Number(id),
                })
              }
            />
          )}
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
  rite,
  choices,
  controls,
  fullText,
  scripture,
  sectionKey,
  dropCap = false,
  speakerColWidth,
  continuationSpeaker,
  sticky = false,
}: NodeViewProps) {
  const styles = useThemedStyles(officeViewStyles);
  const subheading = useSubheading();
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const customization = customizationFor(officeId);
  switch (node.kind) {
    case "heading": {
      const invitatoryKey = /^(venite)\b/i.test(node.text)
        ? "venite"
        : /^(jubilate)\b/i.test(node.text)
          ? "jubilate"
          : /^(pascha nostrum|christ our passover)\b/i.test(node.text)
            ? "pascha"
            : /^(o gracious light|phos hilaron)\b/i.test(node.text)
              ? "phos"
              : undefined;
      if (
        sectionKey === "invitatory" &&
        invitatoryKey &&
        !fullText &&
        (officeId.startsWith("morning") || officeId.startsWith("evening"))
      ) {
        const morning = officeId.startsWith("morning");
        const options: { id: string; label: string; group?: string }[] = [
          {
            id: "suggested",
            label:
              choices.invitatorySuggested === "pascha"
                ? INVITATORY_LABEL.pascha
                : choices.invitatorySuggested === "phos"
                  ? "O Gracious Light"
                  : INVITATORY_LABEL[
                      (choices.invitatorySuggested as
                        | "venite"
                        | "jubilate"
                        | "pascha") ?? "venite"
                    ],
            group: "Suggested",
          },
          { id: "venite", label: INVITATORY_LABEL.venite, group: "Psalms" },
          { id: "jubilate", label: INVITATORY_LABEL.jubilate },
        ];
        if (morning) {
          options.push({ id: "pascha", label: INVITATORY_LABEL.pascha });
        }
        const stored = customization.invitatory;
        const value =
          stored === "venite" || stored === "jubilate" || stored === "pascha"
            ? stored
            : "suggested";
        return (
          <ChoiceMenu
            variant="inline"
            value={value}
            options={options}
            label="Invitatory"
            accessibilityLabel="Invitatory Psalm"
            triggerLabel={
              invitatoryKey === "phos"
                ? "O Gracious Light"
                : INVITATORY_LABEL[invitatoryKey]
            }
            triggerTextStyle={[subheading, styles.canticleHeading]}
            triggerStyle={{ marginTop: 12 }}
            onChange={(id) =>
              setOfficeChoice(officeId, {
                invitatory:
                  id === "venite" || id === "jubilate" || id === "pascha"
                    ? id
                    : undefined,
              })
            }
          />
        );
      }
      return <Text style={subheading}>{node.text}</Text>;
    }
    case "section-heading": {
      const printed = node.menu ? controls[node.menu] : undefined;
      const control =
        printed && node.menu
          ? menuControl(node.menu, printed, customization, (change) =>
              setOfficeChoice(officeId, change),
            )
          : undefined;
      return (
        <SectionHeadingRule
          text={node.text}
          sticky={sticky}
          control={
            control ? (
              <ChoiceMenu
                variant="chip"
                value={control.value}
                options={control.options}
                label={control.label}
                accessibilityLabel={control.label}
                onChange={control.onChange}
              />
            ) : undefined
          }
        />
      );
    }
    case "menu": {
      const printed = controls[node.menu];
      if (!printed) return null;
      const control = menuControl(node.menu, printed, customization, (change) =>
        setOfficeChoice(officeId, change),
      );
      return (
        <MenuAnchor style={styles.menuControlRow}>
          <ChoiceMenu
            fullWidth
            variant="chip"
            value={control.value}
            options={control.options}
            label={control.label}
            accessibilityLabel={control.label}
            onChange={control.onChange}
          />
        </MenuAnchor>
      );
    }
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
      const canDropCap =
        dropCap &&
        !hasHalfVerse &&
        (!node.speaker || !showSpeakers) &&
        node.text.length > 0;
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
        <View style={styles.psalmBlock}>
          <Text style={styles.psalmTitle}>
            {title}
            {node.optional ? "  (optional)" : ""}
          </Text>
          {node.passage ? <PsalmText passage={node.passage} /> : null}
        </View>
      );
    }
    case "lessons":
      return (
        <View style={styles.lessonBlock}>
          {node.lessons.map((l) => (
            <LessonRow key={l.ref} lesson={l} scripture={scripture} />
          ))}
        </View>
      );
    case "reading":
      return <LessonRow lesson={node.lesson} scripture={scripture} />;
    case "canticle": {
      const slot = node.slot === "first" || node.slot === 1 ? 1 : 2;
      return (
        <CanticleView
          passage={node.passage ?? null}
          slot={slot}
          suggestedNumber={choices.canticleSuggested[slot - 1]}
          officeId={officeId}
          rite={rite}
          fullText={fullText}
        />
      );
    }
    case "collect":
      return (
        <View style={styles.collectBlock}>
          <Text style={styles.collectLabel}>
            <MentionedText
              text={node.passage.title}
              todaySlug={todaySlug}
              slug={node.slug}
            />
          </Text>
          {node.appointment &&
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
            <Text style={subheading}>
              <MentionedText text={node.title} todaySlug={todaySlug} />
            </Text>
          ) : null}
          <DropCapParagraph text={node.text} style={styles.fixedCollectText} />
        </View>
      );
  }
}
