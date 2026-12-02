/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { Fragment, type ReactNode, useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import type {
  Bcp1662ComposedOffice,
  Bcp1662ComposedSection,
  Bcp1662OfficeNode,
} from "../../lib/content/bcp1662";
import { BCP1662_OFFICE_TEXT } from "../../lib/content/vendor/bcp1662";
import { SERIF_FONT, SERIF_ITALIC_FONT } from "../../lib/fonts";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useSectionHeading, useSubheading } from "./contentHeadings";
import { DropCapInitial } from "./DropCapInitial";
import {
  ChoiceMenu,
  ControlChip,
  type ControlOption,
  MenuAnchor,
  MultiChoiceMenu,
  Segmented,
} from "./OfficeControls";
import { OFFICE_EDITION_LABELS, OfficeHeader } from "./OfficeHeader";
import { allPsalmsLabel } from "./OfficeView.shared";
import { officeViewStyles } from "./OfficeView.styles";
import { officeDocumentStyles } from "./officeDocumentStyles";
import { PsalmText } from "./PsalmText";
import { ScriptureView } from "./ScriptureView";
import { computeSpeakerColWidths, SpeakerMeasure } from "./SpeakerLayout";
import { StickyHeading } from "./StickyHeading";

type OfficeDocument = Omit<Bcp1662ComposedOffice, "edition"> & {
  edition: string;
};
type OpeningSentence = { label: string; text: string; citation?: string };

// the IE site keeps the asterisk inline; other books break after it and
// indent the second half, as the Nunc Dimittis renderer does
function halfVerseLine(text: string, centered = false): ReactNode {
  const at = text.indexOf(" * ");
  if (at === -1) return text;
  return (
    <>
      {text.slice(0, at + 2).trimEnd()}
      {"\n"}
      <Text style={[bcp1662Styles.halfVerse, centered && { paddingLeft: 0 }]}>
        {text.slice(at + 3).trimStart()}
      </Text>
    </>
  );
}

// only these node kinds carry an option marker; the rest read as {}
function choiceOf(node: Bcp1662OfficeNode): {
  choiceGroup?: string;
  choiceId?: string;
} {
  if (
    node.kind === "text" ||
    node.kind === "rubric" ||
    node.kind === "placeholder"
  ) {
    return node;
  }
  return {};
}

const SPEAKER_LABEL: Record<string, string> = {
  minister: "Minister",
  priest: "Minister",
  people: "People",
  all: "All",
  answer: "Answer",
};

function NodeView({
  node,
  showRubrics,
  showSpeakers,
  collect,
  sticky = false,
  collectOptions,
  collectSelection,
  onCollectChange,
  fullText,
  openingSentences,
  inlineAsterisks,
  occasionalControl,
  canticlePicker,
  speakerColWidth,
  continuationSpeaker,
  dropCap = false,
  inlineBlock = false,
  canticleStyle = false,
}: {
  node: Bcp1662OfficeNode;
  showRubrics: boolean;
  showSpeakers: boolean;
  collect?: boolean;
  sticky?: boolean;
  collectOptions: ControlOption[];
  collectSelection: string;
  onCollectChange: (id: string) => void;
  fullText: boolean;
  openingSentences: OpeningSentence[];
  inlineAsterisks: boolean;
  occasionalControl?: ReactNode;
  canticlePicker?: {
    value: string;
    options: ControlOption[];
    label: string;
    onChange: (id: string) => void;
  } | null;
  speakerColWidth?: number;
  continuationSpeaker?: string;
  dropCap?: boolean;
  inlineBlock?: boolean;
  canticleStyle?: boolean;
}) {
  const styles = useThemedStyles(bcp1662Styles);
  const sectionHeading = useSectionHeading();
  const subheading = useSubheading();
  const dropCapText =
    node.kind === "text" && (node.dropCap || dropCap)
      ? node.text
      : node.kind === "canticle"
        ? (node.text.split("\n")[0] ?? "")
        : node.kind === "occasional"
          ? node.text
          : node.kind === "creed"
            ? (node.text
                .split(/(?=I believe in the Holy Ghost[;,])/)[0]
                ?.trim() ?? "")
            : "";
  const [dropCapSingleLine, setDropCapSingleLine] = useState(
    dropCapText.length > 0 && dropCapText.length < 85,
  );
  useEffect(() => {
    setDropCapSingleLine(dropCapText.length > 0 && dropCapText.length < 85);
  }, [dropCapText.length]);
  switch (node.kind) {
    case "heading":
      return (
        <Text
          style={[
            subheading,
            /^(Venite|Jubilate|Pascha Nostrum|Christ our Passover)/i.test(
              node.text,
            ) && {
              textAlign: "center",
            },
          ]}
        >
          {node.text}
        </Text>
      );
    case "section-heading": {
      const withCollect =
        node.menu === "collect" && collectOptions.length > 1 && !fullText;
      const withMission =
        node.menu === "mission" && !!occasionalControl && !fullText;
      const withPicker = withCollect || withMission;
      return (
        <StickyHeading sticky={sticky} withControl={withPicker}>
          {withPicker ? (
            <MenuAnchor style={styles.headingRow}>
              <Text style={[sectionHeading, styles.headingText]}>
                {node.text}
              </Text>
              {withCollect ? (
                <ChoiceMenu
                  value={collectSelection}
                  options={collectOptions}
                  label="Collect"
                  accessibilityLabel="Collect"
                  onChange={onCollectChange}
                />
              ) : (
                occasionalControl
              )}
            </MenuAnchor>
          ) : (
            <Text style={sectionHeading}>{node.text}</Text>
          )}
        </StickyHeading>
      );
    }
    case "rubric":
      if (!showRubrics) return null;
      return <Text style={styles.rubric}>{node.text}</Text>;
    case "text": {
      const sp =
        showSpeakers && node.speaker && SPEAKER_LABEL[node.speaker]
          ? node.speaker
          : undefined;
      const speakerLabel = sp ? SPEAKER_LABEL[sp] : null;
      const opening = openingSentences;
      const isOpening = opening.some((s) => s.text === node.text);
      let body = node.text;
      let citation: string | null = null;
      if (isOpening) {
        const text = node.text;
        let bestRemainder = "";
        let bestIndex = -1;
        let idx = text.indexOf(". ", 0);
        while (idx !== -1) {
          const remainder = text.slice(idx + 2);
          if (/[0-9]/.test(remainder) && /^[A-Za-z0-9]/.test(remainder)) {
            if (remainder.length > bestRemainder.length) {
              bestRemainder = remainder;
              bestIndex = idx;
            }
          }
          idx = text.indexOf(". ", idx + 2);
        }
        if (bestIndex !== -1) {
          body = text.slice(0, bestIndex + 1).trimEnd();
          citation = bestRemainder.trim();
        }
      }
      const continuation = !sp && continuationSpeaker;
      const isLordsPrayer = /^our father\b/i.test(body.trimStart());
      if (((inlineBlock && !continuation) || isLordsPrayer) && !canticleStyle) {
        body = body.replace(/\s*\n\s*/g, " ").trim();
      }
      const textStyle = collect ? styles.collectText : styles.text;
      const isPeople =
        node.speaker === "people" ||
        node.speaker === "all" ||
        continuationSpeaker === "people" ||
        continuationSpeaker === "all";
      const showDropCap =
        (!!node.dropCap || dropCap) &&
        !speakerLabel &&
        !continuation &&
        !canticleStyle;
      if (canticleStyle) {
        const lines = body.split("\n");
        return (
          <View>
            {lines.map((line, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
              <Text key={i} style={styles.text}>
                {inlineAsterisks ? line : halfVerseLine(line)}
              </Text>
            ))}
          </View>
        );
      }
      if (showDropCap) {
        const first = body.slice(0, 1);
        const rest = body.slice(1);
        const isSingleLine = dropCapSingleLine;
        const dropCapBody = (() => {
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
                      textStyle,
                      styles.dropCapWebText,
                      // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                      // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                      { display: "block" } as unknown as typeof styles.text,
                      // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
                      // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
                    ] as unknown as typeof styles.text
                  }
                  onTextLayout={(e) =>
                    setDropCapSingleLine(e.nativeEvent.lines.length <= 1)
                  }
                  onLayout={(e) => {
                    const h = e.nativeEvent.layout.height;
                    if (h > 0) setDropCapSingleLine(h <= 40);
                  }}
                >
                  {rest}
                </Text>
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
                      textStyle,
                      { position: "absolute", opacity: 0, left: 0, right: 0 },
                    ]}
                    onTextLayout={(e) =>
                      setDropCapSingleLine(e.nativeEvent.lines.length <= 1)
                    }
                  >
                    {rest}
                  </Text>
                  <Text style={textStyle}>{beside}</Text>
                </View>
              </View>
              {below.trim().length > 0 ? (
                <Text style={textStyle}>{below.trimStart()}</Text>
              ) : null}
            </View>
          );
        })();
        return (
          <View>
            {node.choiceHeading && !fullText ? (
              <Text style={subheading}>{node.choiceHeading}</Text>
            ) : null}
            {dropCapBody}
            {citation || node.citation ? (
              <Text style={styles.citation}> {citation ?? node.citation}</Text>
            ) : null}
          </View>
        );
      }
      const lines = body.split("\n");
      const lineEls = lines.map((line, i) => (
        // fixed liturgical text
        <Text
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
          key={i}
          style={[
            textStyle,
            showSpeakers && isPeople && styles.textPeople,
            showSpeakers &&
              speakerColWidth !== undefined &&
              i === 0 &&
              styles.speakerTextColText,
          ]}
        >
          {i === 0 && speakerLabel && speakerColWidth === undefined ? (
            <Text style={styles.speaker}>{speakerLabel} </Text>
          ) : null}
          {inlineAsterisks ? line : halfVerseLine(line)}
          {i === lines.length - 1 && (citation || node.citation) ? (
            <Text style={styles.citation}> {citation ?? node.citation}</Text>
          ) : null}
        </Text>
      ));
      return (
        <View>
          {node.choiceHeading && !fullText ? (
            <Text style={subheading}>{node.choiceHeading}</Text>
          ) : null}
          {showSpeakers && speakerColWidth !== undefined ? (
            <View style={styles.speakerRow}>
              <View
                style={[styles.speakerLabelCol, { width: speakerColWidth }]}
              >
                {sp ? (
                  <Text
                    style={[
                      styles.speaker,
                      sp === "minister" || sp === "priest"
                        ? styles.speakerLabelLeft
                        : styles.speakerLabelRight,
                    ]}
                  >
                    {speakerLabel}
                  </Text>
                ) : null}
              </View>
              <View style={styles.speakerTextCol}>{lineEls}</View>
            </View>
          ) : (
            lineEls
          )}
        </View>
      );
    }
    case "psalm":
      return (
        <View style={styles.block}>
          {node.passages.length > 0 ? (
            node.passages.map(({ ref, passage }) => (
              <View
                key={`${ref}-${passage.verses[0]?.number ?? 0}`}
                style={styles.psalmBlock}
              >
                <Text style={styles.psalmTitle}>
                  {ref.startsWith("Psalm") ? ref : `Psalm ${ref}`}
                </Text>
                <PsalmText passage={passage} />
                {node.gloriaPatri ? (
                  <Text style={styles.text}>{node.gloriaPatri}</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.label}>{node.refs.join(", ")}</Text>
          )}
          <Text style={[styles.muted, styles.psalmSource]}>
            {node.source === "proper"
              ? "Proper Psalms"
              : "Thirty Day Psalm Cycle"}
          </Text>
        </View>
      );
    case "lesson":
      return (
        <View style={styles.lessonBlock}>
          <Text style={styles.lessonRef}>
            <Text style={styles.accent}>{node.label}: </Text>
            {node.ref ?? node.normalized ?? "Lesson"}
          </Text>
          {node.error ? <Text style={styles.rubric}>{node.error}</Text> : null}
          {node.passages.map((p) => {
            const first = p.verses[0]?.number;
            const last = p.verses[p.verses.length - 1]?.number;
            return (
              <ScriptureView
                key={`${p.book}-${p.chapter}-${first ?? "x"}-${last ?? "x"}`}
                passage={p}
              />
            );
          })}
          {node.passages.length === 0 && !node.error ? (
            <Text style={styles.rubric}>Reading text not available.</Text>
          ) : null}
        </View>
      );
    case "occasional": {
      const body = node.text.replace(/\s*\n\s*/g, " ").trim();
      const canDropCap = body.length >= 2;
      const first = body.slice(0, 1);
      const rest = body.slice(1);
      const isSingleLine = dropCapSingleLine;
      const dropCapBody = !canDropCap ? (
        <Text style={styles.text}>{body}</Text>
      ) : Platform.OS === "web" ? (
        <View
          style={
            [
              styles.dropCapWebWrap,
              isSingleLine && styles.dropCapWebWrapBottom,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
              { display: "block" } as unknown as typeof styles.dropCapWebWrap,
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
            onTextLayout={(e) =>
              setDropCapSingleLine(e.nativeEvent.lines.length <= 1)
            }
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              if (h > 0) setDropCapSingleLine(h <= 40);
            }}
          >
            {rest}
          </Text>
        </View>
      ) : (
        (() => {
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
                    onTextLayout={(e) =>
                      setDropCapSingleLine(e.nativeEvent.lines.length <= 1)
                    }
                  >
                    {rest}
                  </Text>
                  <Text style={styles.text}>{beside}</Text>
                </View>
              </View>
              {below.trim().length > 0 ? (
                <Text style={styles.text}>{below.trimStart()}</Text>
              ) : null}
            </View>
          );
        })()
      );
      return (
        <View style={styles.occasionalBlock}>
          <Text style={[subheading, styles.occasionalTitle]}>{node.title}</Text>
          {dropCapBody}
        </View>
      );
    }
    case "creed": {
      const text = node.text.replace(/\s*\n\s*/g, " ").trim();
      const chunks = [text];
      return (
        <View style={styles.lessonBlock}>
          {node.rubric ? (
            <Text style={styles.rubric}>{node.rubric}</Text>
          ) : null}
          {chunks.map((line, i) => {
            if (i === 0 && line.length >= 2) {
              const first = Array.from(line)[0] ?? "";
              const rest = line.slice(first.length);
              const isSingleLine = dropCapSingleLine;
              if (Platform.OS === "web") {
                return (
                  <View
                    // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
                    key={i}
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
                      onTextLayout={(e) =>
                        setDropCapSingleLine(e.nativeEvent.lines.length <= 1)
                      }
                      onLayout={(e) => {
                        const h = e.nativeEvent.layout.height;
                        if (h > 0) setDropCapSingleLine(h <= 40);
                      }}
                    >
                      {rest}
                    </Text>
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
                <View
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
                  key={i}
                >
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
                          {
                            position: "absolute",
                            opacity: 0,
                            left: 0,
                            right: 0,
                          },
                        ]}
                        onTextLayout={(e) =>
                          setDropCapSingleLine(e.nativeEvent.lines.length <= 1)
                        }
                      >
                        {rest}
                      </Text>
                      <Text style={styles.text}>{beside}</Text>
                    </View>
                  </View>
                  {below.trim().length > 0 ? (
                    <Text style={styles.text}>{below.trimStart()}</Text>
                  ) : null}
                </View>
              );
            }
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
              <Text key={i} style={styles.text}>
                {line}
              </Text>
            );
          })}
        </View>
      );
    }
    case "canticle": {
      const lines = node.text.split("\n");
      return (
        <View style={styles.canticleBlock}>
          {node.rubric ? (
            <Text style={styles.rubric}>{node.rubric}</Text>
          ) : null}
          {canticlePicker && !fullText ? (
            <ChoiceMenu
              variant="inline"
              value={canticlePicker.value}
              options={canticlePicker.options}
              label={canticlePicker.label}
              accessibilityLabel={canticlePicker.label}
              triggerLabel={node.title}
              triggerTextStyle={[subheading, styles.canticleTitle]}
              centered
              onChange={canticlePicker.onChange}
            />
          ) : (
            <Text style={[subheading, styles.canticleTitle]}>{node.title}</Text>
          )}
          {lines.map((line, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
            <Text key={i} style={styles.text}>
              {inlineAsterisks ? line : halfVerseLine(line)}
            </Text>
          ))}
        </View>
      );
    }
    case "placeholder":
      return <Text style={styles.placeholder}>{node.text}</Text>;
  }
}

export function Bcp1662OfficeView({
  doc,
  showRubrics = true,
  showSpeakers = true,
  fullText = false,
  editionLabel = OFFICE_EDITION_LABELS["1662"],
  openingSentences = BCP1662_OFFICE_TEXT.common.openingSentences ?? [],
  inlineAsterisks = false,
  occasionalMulti = false,
}: {
  doc: OfficeDocument;
  showRubrics?: boolean;
  showSpeakers?: boolean;
  fullText?: boolean;
  editionLabel?: string;
  openingSentences?: OpeningSentence[];
  inlineAsterisks?: boolean;
  occasionalMulti?: boolean;
}) {
  const styles = useThemedStyles(bcp1662Styles);
  const sectionHeading = useSectionHeading();
  const sentences = openingSentences;
  const suggested = sentences[0]?.text ?? "";
  const [openingSelection, setOpeningSelection] = useState<string>("suggested");
  const psalmNode = doc.sections
    .find((s) => s.key === "psalms")
    ?.nodes.find((n) => n.kind === "psalm");
  const psalmRefs = psalmNode?.kind === "psalm" ? psalmNode.refs : [];
  const [psalmSelection, setPsalmSelection] = useState<string>("suggested");
  const [lessonSelection, setLessonSelection] = useState("suggested");
  const [canticleFirst, setCanticleFirst] = useState("suggested");
  const [canticleSecond, setCanticleSecond] = useState("suggested");
  const [creedOverride, setCreedOverride] = useState<
    "apostles" | "athanasian" | null
  >(null);
  const occasionalNodes =
    doc.sections
      .find((s) => s.key === "closing")
      ?.nodes.filter(
        (n): n is Extract<Bcp1662OfficeNode, { kind: "occasional" }> =>
          n.kind === "occasional",
      ) ?? [];
  // the rubric's five prayers include the General Thanksgiving, so it is the default
  const [occasionalSelection, setOccasionalSelection] = useState(
    "thanksgiving-general-thanksgiving",
  );
  const defaultOccasionalValues = occasionalNodes
    .filter((n) => n.suggested)
    .map((n) => n.id);
  const [occasionalValues, setOccasionalValues] = useState<string[]>(
    defaultOccasionalValues,
  );
  const [collectSelection, setCollectSelection] = useState("suggested");
  const [absolutionSelection, setAbsolutionSelection] = useState("no-priest");
  const [speakerLabelWidths, setSpeakerLabelWidths] = useState<
    Record<string, number>
  >({});
  const occasionalOptions = [
    ...(occasionalMulti
      ? []
      : [
          {
            id: "none",
            label: "Prayers and Thanksgivings: None",
            menuLabel: "None",
            group: "Other",
          },
        ]),
    ...occasionalNodes.map((n) => ({
      id: n.id,
      label: `Prayers and Thanksgivings: ${n.title}`,
      menuLabel: n.title,
      group: n.group,
    })),
  ];
  const toggleOccasional = (id: string) =>
    setOccasionalValues((values) =>
      values.includes(id)
        ? values.filter((value) => value !== id)
        : [...values, id],
    );
  const occasionalShown = occasionalNodes.some(
    (n) => n.id === occasionalSelection,
  );
  const occasionalMenu = () =>
    occasionalMulti ? (
      <MultiChoiceMenu
        values={occasionalValues}
        options={occasionalOptions}
        onToggle={toggleOccasional}
        label="Prayers for Mission"
        accessibilityLabel="Prayers for Mission"
      />
    ) : (
      <ChoiceMenu
        value={occasionalSelection}
        options={occasionalOptions}
        label="Prayers and Thanksgivings"
        accessibilityLabel="Prayers and Thanksgivings"
        fullWidth
        onChange={setOccasionalSelection}
      />
    );
  const occasionalControl = () => (
    <MenuAnchor style={styles.controlRow}>{occasionalMenu()}</MenuAnchor>
  );
  const creedNodes =
    doc.sections
      .find((s) => s.key === "creed")
      ?.nodes.filter(
        (n): n is Extract<Bcp1662OfficeNode, { kind: "creed" }> =>
          n.kind === "creed",
      ) ?? [];
  const creedSuggested = creedNodes.find((n) => n.suggested)?.id ?? "apostles";
  const creedId = creedOverride ?? creedSuggested;
  const canticleNodes =
    doc.sections
      .find((s) => s.key === "lessons")
      ?.nodes.filter(
        (n): n is Extract<Bcp1662OfficeNode, { kind: "canticle" }> =>
          n.kind === "canticle",
      ) ?? [];
  const canticleOptions = (slot: "first" | "second") => {
    const inSlot = canticleNodes.filter((n) => n.slot === slot);
    const suggested = inSlot.find((n) => n.suggested);
    return [
      ...(suggested
        ? [{ id: "suggested", label: suggested.title, group: "Suggested" }]
        : []),
      ...inSlot.map((n) => ({ id: n.id, label: n.title, group: "Canticles" })),
    ];
  };
  const isOpeningSentence = (text: string) =>
    sentences.some((s) => s.text === text);
  const truncate = (s: string, n: number) =>
    s.length > n ? `${s.slice(0, n - 1)}…` : s;
  const groups = Array.from(
    sentences.reduce((map, s) => {
      const list = map.get(s.label) ?? [];
      list.push(s.text);
      map.set(s.label, list);
      return map;
    }, new Map<string, string[]>()),
  ).map(([season, texts]) => ({ season, texts }));
  const options = [
    { id: "suggested", label: truncate(suggested, 52), group: "Suggested" },
    ...groups.flatMap((g) =>
      g.texts.map((t) => ({ id: t, label: truncate(t, 64), group: g.season })),
    ),
    { id: "all", label: "All sentences", group: "Other" },
  ];

  // the collect menu prints one option instead of the whole printed list
  const collectNodes = doc.sections
    .flatMap((s) => s.nodes)
    .filter(
      (n): n is Extract<Bcp1662OfficeNode, { kind: "text" }> =>
        n.kind === "text" && n.choiceGroup === "collect",
    );
  const collectOptions: ControlOption[] = collectNodes.map((n) => ({
    id: n.choiceId ?? "",
    label: n.choiceLabel ?? n.choiceId ?? "",
    group: n.choiceId === "suggested" ? "Suggested" : "Appointed",
  }));
  const activeCollect = collectOptions.some((o) => o.id === collectSelection)
    ? collectSelection
    : "suggested";

  // the priest's absolution and the no-priest collect are printed alternatives
  const absolutionNodes = doc.sections
    .flatMap((s) => s.nodes)
    .filter(
      (n): n is Extract<Bcp1662OfficeNode, { kind: "text" }> =>
        n.kind === "text" && n.choiceGroup === "absolution",
    );
  const absolutionOptions: ControlOption[] = absolutionNodes.map((n) => ({
    id: n.choiceId ?? "",
    label: n.choiceLabel ?? n.choiceId ?? "",
    group: n.choiceId === "no-priest" ? "Suggested" : "Options",
  }));
  const activeAbsolution = absolutionOptions.some(
    (o) => o.id === absolutionSelection,
  )
    ? absolutionSelection
    : "no-priest";

  const resetOffice = () => {
    setOpeningSelection("suggested");
    setPsalmSelection("suggested");
    setLessonSelection("suggested");
    setCanticleFirst("suggested");
    setCanticleSecond("suggested");
    setCreedOverride(null);
    setOccasionalSelection("thanksgiving-general-thanksgiving");
    setOccasionalValues(defaultOccasionalValues);
    setCollectSelection("suggested");
    setAbsolutionSelection("no-priest");
  };
  type Entry = { node: Bcp1662OfficeNode; index: number };
  // the same filter drives the document's sticky keys and what renders, so
  // an inline rule's key stays stable when the reader picks another option
  const visibleNodes = (section: Bcp1662ComposedSection): Entry[] =>
    section.nodes
      .map((node, index) => ({ node, index }))
      .filter(({ node }) => {
        if (node.kind === "rubric" && node.text === "Psalm 95") return false;
        if (fullText) return true;
        const choice = choiceOf(node);
        if (choice.choiceGroup === "collect") {
          return choice.choiceId === activeCollect;
        }
        if (choice.choiceGroup === "absolution") {
          return choice.choiceId === activeAbsolution;
        }
        if (section.key === "opening" && node.kind === "text") {
          if (!isOpeningSentence(node.text)) return true;
          if (openingSelection === "all") return true;
          const target =
            openingSelection === "suggested" ? suggested : openingSelection;
          return node.text === target;
        }
        if (section.key === "lessons" && node.kind === "lesson") {
          if (lessonSelection === "suggested") return true;
          return node.slot === lessonSelection;
        }
        if (node.kind === "canticle") {
          if (
            lessonSelection !== "suggested" &&
            node.slot !== lessonSelection
          ) {
            return false;
          }
          const selection =
            node.slot === "first" ? canticleFirst : canticleSecond;
          return selection === "suggested"
            ? node.suggested
            : node.id === selection;
        }
        if (node.kind === "creed") return node.id === creedId;
        if (node.kind === "occasional") {
          return occasionalMulti
            ? occasionalValues.includes(node.id)
            : node.id === occasionalSelection;
        }
        return true;
      });

  const nodeKey = (sectionKey: string, index: number) =>
    `node:${sectionKey}:${index}`;
  // only the document's final header is left unsticky, across section and inline rules
  const lastHeaderKey = (() => {
    const keys: string[] = [];
    for (const section of doc.sections) {
      if (section.heading) keys.push(`section:${section.key}`);
      for (const entry of visibleNodes(section)) {
        if (entry.node.kind === "section-heading") {
          keys.push(nodeKey(section.key, entry.index));
        }
      }
    }
    return keys.at(-1);
  })();
  const sectionIsSticky = (key: string) => `section:${key}` !== lastHeaderKey;
  const nodeIsSticky = (key: string, index: number) =>
    nodeKey(key, index) !== lastHeaderKey;
  // bound each rule to its own content so one sticky heading unsticks before
  // the next one pins; the wrapper also raises an open picker above siblings
  const groupsFor = (sectionKey: string, entries: Entry[]) => {
    const out: { key: string; entries: Entry[] }[] = [];
    let current: (typeof out)[number] | undefined;
    for (const entry of entries) {
      if (entry.node.kind === "section-heading" || !current) {
        current = {
          key:
            entry.node.kind === "section-heading"
              ? nodeKey(sectionKey, entry.index)
              : `group:${sectionKey}:0`,
          entries: [],
        };
        out.push(current);
      }
      current.entries.push(entry);
    }
    return out;
  };

  return (
    <View>
      {showSpeakers ? (
        <SpeakerMeasure
          labels={Object.entries(SPEAKER_LABEL)
            .filter(([k]) => k !== "priest")
            .map(([speaker, label]) => ({ speaker, label }))}
          style={styles.speaker}
          onWidth={(speaker, width) =>
            setSpeakerLabelWidths((prev) =>
              prev[speaker] === width ? prev : { ...prev, [speaker]: width },
            )
          }
        />
      ) : null}
      <OfficeHeader
        officeName={doc.officeName}
        date={doc.date}
        title={doc.title}
        editionLabel={editionLabel}
        titleBelowEdition
      />
      {doc.sections.map((section) => {
        const entries = visibleNodes(section);
        const groups = groupsFor(section.key, entries);
        const dropCapKeys = new Set<string>();
        const canticleTextKeys = new Set<string>();
        const isDropCapText = (node: Bcp1662OfficeNode) =>
          node.kind === "text" && !node.speaker && node.text.length >= 60;
        for (let i = 0; i < entries.length; i++) {
          const { node } = entries[i];
          if (
            isDropCapText(node) &&
            node.kind === "text" &&
            node.text.startsWith("Our Father")
          ) {
            dropCapKeys.add(`${section.key}-${node.kind}-${entries[i].index}`);
          }
        }
        for (let i = 0; i < entries.length; i++) {
          const { node } = entries[i];
          if (
            (node.kind === "heading" || node.kind === "section-heading") &&
            /^(Venite|Jubilate|Christ our passover)/i.test(node.text)
          ) {
            const j = i + 1;
            const next = entries[j]?.node;
            if (next?.kind === "text") {
              canticleTextKeys.add(
                `${section.key}-${next.kind}-${entries[j].index}`,
              );
            }
          }
        }
        if (section.key === "creed") {
          for (let i = 0; i < entries.length; i++) {
            if (isDropCapText(entries[i].node)) {
              dropCapKeys.add(
                `${section.key}-${entries[i].node.kind}-${entries[i].index}`,
              );
              break;
            }
          }
        }
        for (let i = 0; i < entries.length; i++) {
          const { node } = entries[i];
          if (
            node.kind === "section-heading" &&
            node.text === "Confession of Sin"
          ) {
            let firstTextSeen = false;
            for (let j = i + 1; j < entries.length; j++) {
              const next = entries[j].node;
              if (next.kind === "section-heading") break;
              if (
                next.kind === "text" &&
                next.choiceGroup !== "absolution" &&
                isDropCapText(next)
              ) {
                const lower = next.text.toLowerCase();
                if (
                  !firstTextSeen ||
                  lower.startsWith("almighty and most merciful father") ||
                  lower.startsWith("almighty god, the father of our lord") ||
                  lower.startsWith("almighty god, father of our lord")
                ) {
                  dropCapKeys.add(
                    `${section.key}-${next.kind}-${entries[j].index}`,
                  );
                }
                firstTextSeen = true;
              }
            }
          }
        }
        for (let i = 0; i < entries.length; i++) {
          const { node } = entries[i];
          if (node.kind === "text" && node.choiceGroup === "absolution") {
            dropCapKeys.add(`${section.key}-${node.kind}-${entries[i].index}`);
          }
        }
        for (let i = 0; i < entries.length; i++) {
          const { node } = entries[i];
          if (
            (node.kind === "rubric" || node.kind === "heading") &&
            (node.text === "The General Thanksgiving" ||
              node.text === "A Prayer of St. Chrysostom")
          ) {
            for (let j = i + 1; j < entries.length; j++) {
              const next = entries[j].node;
              if (next.kind !== "text") break;
              if (isDropCapText(next)) {
                dropCapKeys.add(
                  `${section.key}-${next.kind}-${entries[j].index}`,
                );
                break;
              }
            }
          }
        }
        if (
          section.key === "collects" ||
          section.key === "closing" ||
          section.key === "prayers"
        ) {
          for (let i = 0; i < entries.length; i++) {
            const { node } = entries[i];
            if (
              isDropCapText(node) &&
              !(
                node.kind === "text" &&
                node.text.toLowerCase().startsWith("the grace of our lord")
              )
            ) {
              dropCapKeys.add(
                `${section.key}-${node.kind}-${entries[i].index}`,
              );
            }
          }
        }
        return (
          <MenuAnchor key={section.key} style={styles.section}>
            {groups.map((group, gi) => {
              const speakerColWidths = new Map<string, number>();
              const continuationSpeakers = new Map<string, string>();
              if (showSpeakers) {
                let activeSpeaker: string | undefined;
                const items = group.entries.map(({ node, index }) => {
                  const key = `${section.key}-${node.kind}-${index}`;
                  if (
                    node.kind === "text" &&
                    node.speaker &&
                    SPEAKER_LABEL[node.speaker]
                  ) {
                    activeSpeaker =
                      node.speaker === "priest" ? "minister" : node.speaker;
                    return { key, speaker: activeSpeaker };
                  }
                  if (
                    node.kind === "text" &&
                    !node.speaker &&
                    activeSpeaker &&
                    !node.dropCap
                  ) {
                    continuationSpeakers.set(key, activeSpeaker);
                    return { key, continuationOf: activeSpeaker };
                  }
                  activeSpeaker = undefined;
                  return { key };
                });
                const widths = computeSpeakerColWidths(
                  items,
                  (s) => SPEAKER_LABEL[s] ?? s,
                  speakerLabelWidths,
                );
                for (const [k, w] of widths) speakerColWidths.set(k, w);
                for (const k of continuationSpeakers.keys()) {
                  if (!widths.has(k)) continuationSpeakers.delete(k);
                }
              }
              return (
                <MenuAnchor
                  key={group.key}
                  style={
                    groups[gi + 1]?.entries[0]?.node.kind === "section-heading"
                      ? styles.beforeSectionHeading
                      : undefined
                  }
                >
                  {gi === 0 && section.heading ? (
                    <StickyHeading
                      sticky={sectionIsSticky(section.key)}
                      withControl
                    >
                      <MenuAnchor style={styles.headingRow}>
                        <Text style={[sectionHeading, styles.headingText]}>
                          {section.heading}
                        </Text>
                        {section.key === "psalms" && psalmRefs.length > 0 ? (
                          <ChoiceMenu
                            value={psalmSelection}
                            options={[
                              {
                                id: "suggested",
                                label: allPsalmsLabel(psalmRefs.length),
                                group: "Suggested",
                              },
                              ...psalmRefs.map((ref) => ({
                                id: ref,
                                label: ref,
                                group: "Psalms",
                              })),
                            ]}
                            label="Psalms"
                            accessibilityLabel="Psalms"
                            onChange={setPsalmSelection}
                          />
                        ) : section.key === "lessons" ? (
                          <ChoiceMenu
                            value={lessonSelection}
                            options={[
                              {
                                id: "suggested",
                                label: "OT & NT",
                                group: "Suggested",
                              },
                              {
                                id: "first",
                                label: "OT only",
                                group: "Lessons",
                              },
                              {
                                id: "second",
                                label: "NT only",
                                group: "Lessons",
                              },
                            ]}
                            label="Lessons"
                            accessibilityLabel="Lessons"
                            onChange={setLessonSelection}
                          />
                        ) : section.key === "creed" && creedNodes.length > 1 ? (
                          <Segmented
                            value={creedId}
                            options={[
                              { id: "apostles", label: "Apostles" },
                              { id: "athanasian", label: "Athanasian" },
                            ]}
                            accessibilityLabel="Creed"
                            onChange={(id) =>
                              setCreedOverride(
                                id === "athanasian" ? "athanasian" : "apostles",
                              )
                            }
                          />
                        ) : null}
                      </MenuAnchor>
                    </StickyHeading>
                  ) : null}
                  {gi === 0 &&
                  section.key === "opening" &&
                  sentences.length > 0 ? (
                    <MenuAnchor style={styles.controlRow}>
                      <ChoiceMenu
                        value={openingSelection}
                        options={options}
                        label="Opening Sentence"
                        accessibilityLabel="Opening Sentence"
                        fullWidth
                        onChange={setOpeningSelection}
                      />
                    </MenuAnchor>
                  ) : null}
                  {group.entries.map(({ node, index: i }) => {
                    const renderedNode =
                      section.key === "psalms" && node.kind === "psalm"
                        ? psalmSelection === "suggested"
                          ? node
                          : {
                              ...node,
                              refs: node.refs.filter(
                                (r) => r === psalmSelection,
                              ),
                              passages: node.passages.filter(
                                (p) =>
                                  (p.ref.startsWith("Psalm")
                                    ? p.ref
                                    : `Psalm ${p.ref}`) === psalmSelection,
                              ),
                            }
                        : node;
                    const prev = section.nodes[i - 1];
                    const isLordsPrayerText =
                      node.kind === "text" &&
                      i > 0 &&
                      prev?.kind === "heading" &&
                      prev.text === "The Lord's Prayer";
                    const key = `${section.key}-${node.kind}-${i}`;
                    const sticky = nodeIsSticky(section.key, i);
                    const content = (
                      <>
                        {!occasionalMulti &&
                        (node.kind === "occasional" ||
                          (!occasionalShown &&
                            occasionalNodes.length > 0 &&
                            section.key === "closing" &&
                            node.kind === "heading" &&
                            node.text === "A Prayer of St. Chrysostom"))
                          ? occasionalControl()
                          : null}
                        {node.kind === "text" &&
                        node.choiceGroup === "absolution" &&
                        !fullText ? (
                          <MenuAnchor style={styles.controlRow}>
                            <ChoiceMenu
                              value={activeAbsolution}
                              options={absolutionOptions}
                              label="Absolution"
                              accessibilityLabel="Absolution"
                              fullWidth
                              onChange={setAbsolutionSelection}
                            />
                          </MenuAnchor>
                        ) : null}
                        <NodeView
                          node={renderedNode}
                          showRubrics={showRubrics}
                          showSpeakers={showSpeakers}
                          collect={section.key === "collects"}
                          sticky={sticky}
                          collectOptions={collectOptions}
                          collectSelection={activeCollect}
                          onCollectChange={setCollectSelection}
                          fullText={fullText}
                          openingSentences={sentences}
                          inlineAsterisks={inlineAsterisks}
                          inlineBlock={
                            section.key === "collects" ||
                            section.key === "closing" ||
                            section.key === "prayers" ||
                            section.key === "opening"
                          }
                          occasionalControl={
                            occasionalMulti ? occasionalMenu() : undefined
                          }
                          canticlePicker={
                            node.kind === "canticle" && !fullText
                              ? {
                                  value:
                                    node.slot === "first"
                                      ? canticleFirst
                                      : canticleSecond,
                                  options: canticleOptions(node.slot),
                                  label:
                                    node.slot === "first"
                                      ? "Canticle after the First Lesson"
                                      : "Canticle after the Second Lesson",
                                  onChange:
                                    node.slot === "first"
                                      ? setCanticleFirst
                                      : setCanticleSecond,
                                }
                              : null
                          }
                          speakerColWidth={speakerColWidths.get(key)}
                          continuationSpeaker={continuationSpeakers.get(key)}
                          dropCap={dropCapKeys.has(key)}
                          canticleStyle={canticleTextKeys.has(key)}
                        />
                      </>
                    );
                    return sticky ? (
                      <Fragment key={key}>{content}</Fragment>
                    ) : (
                      <MenuAnchor
                        key={key}
                        style={
                          isLordsPrayerText
                            ? styles.lordsPrayerBlock
                            : undefined
                        }
                      >
                        {content}
                      </MenuAnchor>
                    );
                  })}
                </MenuAnchor>
              );
            })}
          </MenuAnchor>
        );
      })}
      <View style={styles.resetRow}>
        <ControlChip
          label="Reset this office"
          tooltip="Resets all pickers to default"
          accessibilityLabel="Reset this office"
          onPress={resetOffice}
        />
      </View>
    </View>
  );
}

const bcp1662Styles = defineThemedStyles({
  ...officeDocumentStyles,
  dropCap: officeViewStyles.dropCap,
  dropCapRow: officeViewStyles.dropCapRow,
  dropCapRest: officeViewStyles.dropCapRest,
  dropCapBottom: officeViewStyles.dropCapBottom,
  dropCapCompact: officeViewStyles.dropCapCompact,
  dropCapCompactBottom: officeViewStyles.dropCapCompactBottom,
  dropCapWebWrap: officeViewStyles.dropCapWebWrap,
  dropCapWebWrapBottom: officeViewStyles.dropCapWebWrapBottom,
  dropCapWeb: officeViewStyles.dropCapWeb,
  dropCapWebBottom: officeViewStyles.dropCapWebBottom,
  dropCapWebCompact: officeViewStyles.dropCapWebCompact,
  dropCapWebCompactBottom: officeViewStyles.dropCapWebCompactBottom,
  dropCapWebText: officeViewStyles.dropCapWebText,
  speakerRow: officeViewStyles.speakerRow,
  speakerLabelCol: { ...officeViewStyles.speakerLabelCol, paddingRight: 4 },
  speakerLabelRight: officeViewStyles.speakerLabelRight,
  speakerLabelLeft: officeViewStyles.speakerLabelLeft,
  speakerTextCol: officeViewStyles.speakerTextCol,
  speakerTextColText: officeViewStyles.speakerTextColText,
  headingText: { ...officeDocumentStyles.headingText, flexShrink: 1 },
  // 1662 keeps tighter lesson and canticle openings than the 1979 block rhythm
  lessonBlock: {
    ...officeDocumentStyles.lessonBlock,
    marginTop: 16,
    paddingLeft: 0,
  },
  lessonRef: {
    ...officeDocumentStyles.lessonRef,
    marginTop: 4,
    marginBottom: 4,
  },
  psalmBlock: {
    ...officeDocumentStyles.psalmBlock,
    marginTop: 10,
    marginBottom: 12,
    paddingLeft: 0,
  },
  canticleBlock: {
    ...officeDocumentStyles.canticleBlock,
    marginTop: 4,
    paddingLeft: 0,
  },
  canticleTitle: {
    ...officeDocumentStyles.canticleTitle,
    marginTop: 4,
  },
  // printed citations are dimmed, like 1979 inline citations
  citation: officeDocumentStyles.rubricInline,
  psalmSource: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 18,
    lineHeight: 30,
    marginTop: 4,
  },
  occasionalBlock: {
    marginTop: 4,
    marginBottom: 12,
  },
  occasionalTitle: {
    marginTop: 2,
  },
  lordsPrayerBlock: {
    marginBottom: 16,
  },
  psalmPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
    marginBottom: 12,
  },
  psalmToggle: {
    borderWidth: 1,
    borderColor: "var(--border)",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "var(--surface)",
  },
  psalmToggleOn: {
    backgroundColor: "var(--accent)",
    borderColor: "var(--accent)",
  },
  psalmToggleText: {
    fontFamily: SERIF_FONT,
    fontSize: 15,
    color: "var(--text)",
  },
  psalmToggleTextOn: {
    color: "var(--bg)",
  },
  placeholder: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text-secondary)",
    opacity: 0.8,
    marginTop: 4,
    marginBottom: 4,
  },
  label: {
    fontFamily: SERIF_ITALIC_FONT,
    fontSize: 18,
    lineHeight: 30,
    color: "var(--text)",
  },
  muted: {
    color: "var(--text-secondary)",
  },
});
