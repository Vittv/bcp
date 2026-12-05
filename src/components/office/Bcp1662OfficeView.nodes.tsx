/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { Fragment, type ReactNode, useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import type { Bcp1662OfficeNode } from "../../lib/content/bcp1662";
import { BCP1662_OFFICE_TEXT } from "../../lib/content/vendor/bcp1662";
import { useThemedStyles } from "../../lib/theme/themedStyles";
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
import { bcp1662Styles } from "./Bcp1662OfficeView.styles";
import { allPsalmsLabel } from "./OfficeView.shared";
import { PsalmText } from "./PsalmText";
import { ScriptureView } from "./ScriptureView";
import { computeSpeakerColWidths, SpeakerMeasure } from "./SpeakerLayout";
import { StickyHeading } from "./StickyHeading";
import { choiceOf, SPEAKER_LABEL, type OpeningSentence } from "./Bcp1662OfficeView.helpers";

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

export function NodeView({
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
      return <Text style={subheading}>{node.text}</Text>;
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
                  <Text style={[styles.speaker, styles.speakerLabelLeft]}>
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

