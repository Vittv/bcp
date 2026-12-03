/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { type ReactNode, useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { useOfficeSettings } from "../../context/OfficeSettingsContext";
import { getScripturePassagesFromDolRef } from "../../lib/content/bible";
import { appointmentInCollectTitle } from "../../lib/content/collects";
import type {
  CanticlePassage,
  KjvPassage,
  OfficeId,
  OfficeSpeaker,
} from "../../lib/content/types";
import type {
  ComposedLesson,
  ComposedNode,
  ComposedSection,
  OfficeChoices,
} from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { useSectionHeading, useSubheading } from "./contentHeadings";
import { DropCapInitial } from "./DropCapInitial";
import { MentionedText } from "./MentionedText";
import { ChoiceMenu, MenuAnchor } from "./OfficeControls";
import { officeSectionId } from "./OfficeToc";
import { MenuView } from "./OfficeView.controls";
import {
  canticleOptions,
  INVITATORY_LABEL,
  type ScriptureConfig,
  SPEAKER_LABEL,
  sectionKeys,
} from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { PsalmText } from "./PsalmText";
import { ScriptureView } from "./ScriptureView";
import { computeSpeakerColWidths } from "./SpeakerLayout";
import { StickyHeading } from "./StickyHeading";

type NodeViewProps = {
  node: ComposedNode;
  showRubrics: boolean;
  showSpeakers: boolean;
  todaySlug?: string;
  officeId: OfficeId;
  rite: "One" | "Two" | null;
  choices: OfficeChoices;
  fullText: boolean;
  scripture: ScriptureConfig;
  sectionKey: ComposedSection["key"];
  dropCap?: boolean;
  speakerColWidth?: number;
  continuationSpeaker?: OfficeSpeaker;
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

// the inline control that belongs to one office section. the controls write
// straight to the reader's per-office customization; the composer recomputes
// the document on the next render.

function DropCapParagraph({
  text,
  style,
  todaySlug,
  citation,
  inlineCitation = false,
}: {
  text: string;
  style: import("react-native").StyleProp<import("react-native").TextStyle>;
  todaySlug?: string;
  citation?: string;
  inlineCitation?: boolean;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const flat = text.replace(/\s*\n\s*/g, " ").trim();
  const [singleLine, setSingleLine] = useState(flat.length < 85);
  useEffect(() => {
    setSingleLine(flat.length < 85);
  }, [flat]);
  const first = Array.from(flat)[0] ?? "";
  const rest = flat.slice(first.length);

  if (Platform.OS === "web") {
    return (
      <View
        style={
          [
            styles.dropCapWebWrap,
            singleLine && styles.dropCapWebWrapBottom,
            // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
            // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
            { display: "block" } as unknown as typeof styles.dropCapWebWrap,
            // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
            // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
          ] as unknown as typeof styles.dropCapWebWrap
        }
      >
        <DropCapInitial letter={first} bottom={singleLine} web />
        <Text
          style={
            [
              style,
              styles.dropCapWebText,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
              { display: "block" } as unknown as typeof style,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
            ] as unknown as typeof style
          }
          onTextLayout={(e) => {
            setSingleLine(e.nativeEvent.lines.length <= 1);
          }}
          onLayout={(e) => {
            if (Platform.OS !== "web") return;
            const h = e.nativeEvent.layout.height;
            if (h > 0) setSingleLine(h <= 40);
          }}
        >
          {todaySlug ? (
            <MentionedText text={rest} todaySlug={todaySlug} />
          ) : (
            rest
          )}
          {inlineCitation && citation ? (
            <Text style={styles.textCitationInline}> {citation}</Text>
          ) : null}
        </Text>
        {!inlineCitation && citation ? (
          <Text
            style={
              [
                styles.textCitation,
                // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                { clear: "left" } as unknown as typeof styles.textCitation,
                // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
              ] as unknown as typeof styles.textCitation
            }
          >
            {citation}
          </Text>
        ) : null}
      </View>
    );
  }
  const maxChars = singleLine ? rest.length : 140;
  const maxWords = singleLine ? 99 : 18;
  let splitIndex = -1;
  let count = 0;
  for (const m of rest.matchAll(/\s+/g)) {
    if ((m.index ?? 0) > maxChars) break;
    splitIndex = m.index ?? -1;
    count++;
    if (count >= maxWords) break;
  }
  const beside =
    singleLine || splitIndex <= 0
      ? rest.slice(0, maxChars)
      : rest.slice(0, splitIndex);
  const below = singleLine || splitIndex <= 0 ? "" : rest.slice(splitIndex);
  return (
    <View>
      <View
        style={[styles.dropCapRow, singleLine && { alignItems: "flex-end" }]}
      >
        <DropCapInitial letter={first} bottom={singleLine} />
        <View style={styles.dropCapRest}>
          <Text
            style={[
              style,
              {
                position: "absolute",
                opacity: 0,
                left: 0,
                right: 0,
              } as import("react-native").TextStyle,
            ]}
            onTextLayout={(e) => {
              setSingleLine(e.nativeEvent.lines.length <= 1);
            }}
          >
            {todaySlug ? (
              <MentionedText text={rest} todaySlug={todaySlug} />
            ) : (
              rest
            )}
          </Text>
          <Text style={style}>
            {todaySlug ? (
              <MentionedText text={beside} todaySlug={todaySlug} />
            ) : (
              beside
            )}
            {inlineCitation && citation && below.trim().length === 0 ? (
              <Text style={styles.textCitationInline}> {citation}</Text>
            ) : null}
          </Text>
        </View>
      </View>
      {below.trim().length > 0 ? (
        <Text style={style}>
          {todaySlug ? (
            <MentionedText text={below.trimStart()} todaySlug={todaySlug} />
          ) : (
            below.trimStart()
          )}
          {inlineCitation && citation ? (
            <Text style={styles.textCitationInline}> {citation}</Text>
          ) : null}
        </Text>
      ) : null}
      {!inlineCitation && citation ? (
        <Text style={styles.textCitation}>{citation}</Text>
      ) : null}
    </View>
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
  const sectionHeading = useSectionHeading();
  const { customizationFor, setOfficeChoice } = useOfficeSettings();
  const customization = customizationFor(officeId);
  const dropCapText = node.kind === "text" ? node.text : "";
  const [dropCapSingleLine, setDropCapSingleLine] = useState(
    dropCapText.length > 0 && dropCapText.length < 85,
  );
  const nodeKey =
    node.kind === "text"
      ? node.text
      : node.kind === "canticle"
        ? node.slot
        : "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when node content changes
  useEffect(() => {
    setDropCapSingleLine(dropCapText.length > 0 && dropCapText.length < 85);
  }, [nodeKey]);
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
      const set = node.menu ? choices.menus?.[node.menu] : undefined;
      return (
        <StickyHeading sticky={sticky} withControl={!!set}>
          {set && node.menu ? (
            <MenuAnchor style={styles.headingRow}>
              <Text style={[sectionHeading, styles.headingText]}>
                {node.text}
              </Text>
              <MenuView menu={node.menu} set={set} officeId={officeId} />
            </MenuAnchor>
          ) : (
            <Text style={sectionHeading}>{node.text}</Text>
          )}
        </StickyHeading>
      );
    }
    case "menu": {
      const set = choices.menus?.[node.menu];
      return set ? (
        <MenuView menu={node.menu} set={set} officeId={officeId} fullWidth />
      ) : null;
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
        const flat = node.text.replace(/\s*\n\s*/g, " ").trim();
        const first = Array.from(flat)[0] ?? "";
        const rest = flat.slice(first.length);
        const isSingleLine = dropCapSingleLine;

        if (Platform.OS === "web") {
          return (
            <View
              style={
                [
                  styles.dropCapWebWrap,
                  isSingleLine && styles.dropCapWebWrapBottom,
                  {
                    display: "block",
                    // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                    // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                  } as unknown as typeof styles.dropCapWebWrap,
                  // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                  // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                ] as unknown as typeof styles.dropCapWebWrap
              }
            >
              <DropCapInitial letter={first} bottom={isSingleLine} web />
              <Text
                style={
                  [
                    styles.text,
                    styles.dropCapWebText,
                    // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                    // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                    { display: "block" } as unknown as typeof styles.text,
                    // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                    // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                  ] as unknown as typeof styles.text
                }
                onTextLayout={(e) => {
                  setDropCapSingleLine(e.nativeEvent.lines.length <= 1);
                }}
                onLayout={(e) => {
                  if (Platform.OS !== "web") return;
                  const h = e.nativeEvent.layout.height;
                  if (h > 0) setDropCapSingleLine(h <= 40);
                }}
              >
                <MentionedText text={rest} todaySlug={todaySlug} />
                {inlineCitation ? (
                  <Text style={styles.textCitationInline}>
                    {" "}
                    {node.citation}
                  </Text>
                ) : null}
              </Text>
              {!inlineCitation && node.citation ? (
                <Text
                  style={
                    // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                    // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                    [
                      styles.textCitation,
                      // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                      // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                      {
                        clear: "left",
                      } as unknown as typeof styles.textCitation,
                    ] as unknown as typeof styles.textCitation
                  }
                >
                  {node.citation}
                </Text>
              ) : null}
            </View>
          );
        }
        const maxChars = isSingleLine ? rest.length : 140;
        const maxWords = isSingleLine ? 99 : 18;
        let splitIndex = -1;
        let count = 0;
        for (const m of rest.matchAll(/\s+/g)) {
          if ((m.index ?? 0) > maxChars) break;
          splitIndex = m.index ?? -1;
          count++;
          if (count >= maxWords) break;
        }
        const beside =
          isSingleLine || splitIndex <= 0
            ? rest.slice(0, maxChars)
            : rest.slice(0, splitIndex);
        const below =
          isSingleLine || splitIndex <= 0 ? "" : rest.slice(splitIndex);
        return (
          <View>
            <View
              style={[
                styles.dropCapRow,
                isSingleLine && { alignItems: "flex-end" },
              ]}
            >
              <DropCapInitial letter={first} bottom={isSingleLine} />
              <View style={styles.dropCapRest}>
                <Text
                  style={[
                    styles.text,
                    { position: "absolute", opacity: 0, left: 0, right: 0 },
                  ]}
                  onTextLayout={(e) => {
                    setDropCapSingleLine(e.nativeEvent.lines.length <= 1);
                  }}
                >
                  <MentionedText text={rest} todaySlug={todaySlug} />
                </Text>
                <Text style={styles.text}>
                  <MentionedText text={beside} todaySlug={todaySlug} />
                  {inlineCitation && below.trim().length === 0 ? (
                    <Text style={styles.textCitationInline}>
                      {" "}
                      {node.citation}
                    </Text>
                  ) : null}
                </Text>
              </View>
            </View>
            {below.trim().length > 0 ? (
              <Text style={styles.text}>
                <MentionedText text={below.trimStart()} todaySlug={todaySlug} />
                {inlineCitation ? (
                  <Text style={styles.textCitationInline}>
                    {" "}
                    {node.citation}
                  </Text>
                ) : null}
              </Text>
            ) : null}
            {!inlineCitation && node.citation ? (
              <Text style={styles.textCitation}>{node.citation}</Text>
            ) : null}
          </View>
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
      const parts = node.citation.split(":");
      const title =
        parts.length > 1
          ? `Psalm ${parts[0]}:${parts[1]}`
          : `Psalm ${node.citation}`;
      return (
        <View style={styles.psalmBlock}>
          <Text style={styles.psalmTitle}>
            {title}
            {node.optional ? "  (optional)" : ""}
          </Text>
          <PsalmText passage={node.passage} />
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
    case "canticle":
      return (
        <CanticleView
          passage={node.passage}
          slot={node.slot}
          suggestedNumber={choices.canticleSuggested[node.slot - 1]}
          officeId={officeId}
          rite={rite}
          fullText={fullText}
        />
      );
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

export function SectionView({
  section,
  showRubrics,
  showSpeakers,
  todaySlug,
  officeId,
  rite,
  choices,
  fullText,
  scripture,
  control,
  bottomControl,
  fullWidthControl = false,
  psalmChoice,
  speakerLabelWidths,
  lastHeaderKey,
}: {
  section: ComposedSection;
  showRubrics: boolean;
  showSpeakers: boolean;
  todaySlug?: string;
  officeId: OfficeId;
  rite: "One" | "Two" | null;
  choices: OfficeChoices;
  fullText: boolean;
  scripture: ScriptureConfig;
  control?: ReactNode;
  bottomControl?: ReactNode;
  /** a heading-less control that should span the reading column */
  fullWidthControl?: boolean;
  psalmChoice?: string;
  speakerLabelWidths?: Partial<Record<OfficeSpeaker, number>>;
  lastHeaderKey?: string;
}) {
  const styles = useThemedStyles(officeViewStyles);
  const sectionHeading = useSectionHeading();
  const filtered =
    section.key === "psalms" && psalmChoice
      ? section.nodes.filter(
          (node) => node.kind !== "psalm" || node.citation === psalmChoice,
        )
      : section.nodes;
  const nodes: ComposedNode[] = [];
  for (let i = 0; i < filtered.length; i++) {
    const node = filtered[i];
    if (
      section.key === "creed" &&
      node.kind === "text" &&
      /^i believe in god/i.test(node.text.trimStart())
    ) {
      let merged = node.text.replace(/\s*\n\s*/g, " ").trim();
      let j = i + 1;
      while (j < filtered.length) {
        const next = filtered[j];
        if (next.kind !== "text") break;
        merged =
          `${merged} ${next.text.replace(/\s*\n\s*/g, " ").trim()}`.trim();
        j++;
      }
      nodes.push({ ...node, text: merged });
      i = j - 1;
      continue;
    }
    if (
      node.kind === "text" &&
      /^our father\b/i.test(node.text.trimStart()) &&
      !/deliver us from evil/i.test(node.text)
    ) {
      let merged = node.text.replace(/\s*\n\s*/g, " ").trim();
      let j = i + 1;
      while (j < filtered.length) {
        const next = filtered[j];
        if (next.kind !== "text") break;
        merged =
          `${merged} ${next.text.replace(/\s*\n\s*/g, " ").trim()}`.trim();
        j++;
        if (/deliver us from evil/i.test(next.text)) break;
      }
      if (j > i + 1) {
        nodes.push({ ...node, text: merged });
        i = j - 1;
        continue;
      }
    }
    nodes.push(node);
  }
  if (nodes.length === 0) return null;
  const keys = sectionKeys(nodes);
  const dropCapKeys = new Set<string>();
  const isDropCapText = (node: ComposedNode) =>
    node.kind === "text" &&
    !node.speaker &&
    !node.text.includes(" * ") &&
    node.text.length >= 60;
  if (section.key === "confession") {
    let firstTextSeen = false;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (isDropCapText(node) && node.kind === "text") {
        if (!firstTextSeen || node.text.startsWith("Almighty God")) {
          dropCapKeys.add(keys[i]);
        }
        firstTextSeen = true;
      }
    }
  }

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (
      isDropCapText(node) &&
      node.kind === "text" &&
      node.text.startsWith("Our Father")
    ) {
      dropCapKeys.add(keys[i]);
    }
  }
  if (
    section.menu === "mission" ||
    section.heading?.toLowerCase().includes("prayers for mission")
  ) {
    for (let j = 0; j < nodes.length; j++) {
      const next = nodes[j];
      if (
        next.kind === "section-heading" ||
        next.kind === "heading" ||
        next.kind === "rubric" ||
        next.kind === "menu"
      )
        continue;
      if (isDropCapText(next)) {
        dropCapKeys.add(keys[j]);
        break;
      }
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (
      node.kind === "section-heading" &&
      node.text.toLowerCase().includes("mission")
    ) {
      for (let j = i + 1; j < nodes.length; j++) {
        const next = nodes[j];
        if (next.kind === "section-heading" || next.kind === "heading") break;
        if (next.kind === "rubric" || next.kind === "menu") continue;
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
      }
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.kind === "menu" && node.menu === "added-prayer") {
      for (let j = i + 1; j < nodes.length; j++) {
        const next = nodes[j];
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
        if (next.kind === "heading" || next.kind === "section-heading") break;
      }
    }
  }
  if (section.key === "creed") {
    for (let i = 0; i < nodes.length; i++) {
      if (isDropCapText(nodes[i])) {
        dropCapKeys.add(keys[i]);
        break;
      }
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (
      (node.kind === "rubric" || node.kind === "heading") &&
      (node.text === "The General Thanksgiving" ||
        node.text === "A Prayer of St. Chrysostom")
    ) {
      for (let j = i + 1; j < nodes.length; j++) {
        const next = nodes[j];
        if (next.kind !== "text") break;
        if (isDropCapText(next)) {
          dropCapKeys.add(keys[j]);
          break;
        }
      }
    }
  }
  // group nodes under each header, including the section heading in the first
  // group, so a sticky rule unsticks when its own content leaves and the next
  // header takes its place without stacking against it
  const groups: { key: string; nodes: ComposedNode[]; keys: string[] }[] = [];
  let group: (typeof groups)[number] | undefined;
  for (const [i, node] of nodes.entries()) {
    const key = keys[i] ?? `node-${i}`;
    if (node.kind === "section-heading" || !group) {
      group = { key, nodes: [], keys: [] };
      groups.push(group);
    }
    group.nodes.push(node);
    group.keys.push(key);
  }
  const nextStartsWithHeading = (gi: number) =>
    groups[gi + 1]?.nodes[0]?.kind === "section-heading";
  // only align when there are subsequent speaker labels back-to-back; a lone
  // speaker keeps its natural width. continuations of a speaker turn align with
  // that turn's group.
  const speakerColWidths = new Map<string, number>();
  const continuationSpeakers = new Map<string, OfficeSpeaker>();
  if (showSpeakers) {
    for (const group of groups) {
      let activeSpeaker: OfficeSpeaker | undefined;
      const items = group.nodes.map((node, ni) => {
        const key = group.keys[ni];
        if (node.kind === "text" && node.speaker) {
          activeSpeaker = node.speaker;
          return { key, speaker: node.speaker };
        }
        if (
          node.kind === "text" &&
          !node.speaker &&
          activeSpeaker &&
          !dropCapKeys.has(key)
        ) {
          continuationSpeakers.set(key, activeSpeaker);
          return { key, continuationOf: activeSpeaker };
        }
        activeSpeaker = undefined;
        return { key };
      });
      const widths = computeSpeakerColWidths(
        items,
        // SAFETY: SpeakerItem speakers are OfficeSpeaker keys from the document.
        (s) => SPEAKER_LABEL[s as OfficeSpeaker] ?? s,
        // SAFETY: speakerLabelWidths is a partial map of speaker id to measured width.
        (speakerLabelWidths ?? {}) as Record<string, number>,
      );
      for (const [k, w] of widths) speakerColWidths.set(k, w);
      for (const { key } of items) {
        if (continuationSpeakers.has(key) && !widths.has(key)) {
          continuationSpeakers.delete(key);
        }
      }
    }
  }
  return (
    <MenuAnchor nativeID={officeSectionId(section.key)} style={styles.section}>
      {groups.map((group, gi) => (
        <MenuAnchor
          key={group.key}
          style={
            nextStartsWithHeading(gi) ? styles.beforeSectionHeading : undefined
          }
        >
          {gi === 0 && section.heading ? (
            <StickyHeading
              sticky={`section:${section.key}` !== lastHeaderKey}
              withControl={!!control}
            >
              {control ? (
                <MenuAnchor style={styles.headingRow}>
                  <Text style={[sectionHeading, styles.headingText]}>
                    {section.heading}
                  </Text>
                  {control}
                </MenuAnchor>
              ) : (
                <Text style={sectionHeading}>{section.heading}</Text>
              )}
            </StickyHeading>
          ) : gi === 0 && control ? (
            <MenuAnchor
              style={
                fullWidthControl
                  ? styles.controlOnlyRowFull
                  : styles.controlOnlyRow
              }
            >
              {control}
            </MenuAnchor>
          ) : null}
          {gi === 0 && bottomControl ? (
            <View style={styles.psalmCycleRow}>{bottomControl}</View>
          ) : null}
          {group.nodes.map((node, ni) => (
            <NodeView
              key={group.keys[ni]}
              node={node}
              showRubrics={showRubrics}
              showSpeakers={showSpeakers}
              todaySlug={todaySlug}
              officeId={officeId}
              rite={rite}
              choices={choices}
              fullText={fullText}
              scripture={scripture}
              sectionKey={section.key}
              dropCap={dropCapKeys.has(group.keys[ni])}
              speakerColWidth={speakerColWidths.get(group.keys[ni])}
              continuationSpeaker={continuationSpeakers.get(group.keys[ni])}
              sticky={
                node.kind === "section-heading" &&
                `node:${section.key}:${group.keys[ni]}` !== lastHeaderKey
              }
            />
          ))}
        </MenuAnchor>
      ))}
    </MenuAnchor>
  );
}
