/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Platform,
  type StyleProp,
  Text,
  type TextStyle,
  View,
} from "react-native";
import type { BcpEdition } from "../../context/EditionContext";
import type { LitanyDoc, LitanyNode } from "../../lib/content/litany";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useSectionHeading, useSubheading } from "./contentHeadings";
import { DropCapInitial } from "./DropCapInitial";
import { ChoiceMenu, type ControlOption, MenuAnchor } from "./OfficeControls";
import { OFFICE_EDITION_LABELS, OfficeHeader } from "./OfficeHeader";
import { officeViewStyles } from "./OfficeView.styles";
import { computeSpeakerColWidths, SpeakerMeasure } from "./SpeakerLayout";

const SPEAKERS: Record<string, string> = {
  minister: "Minister",
  officiant: "Officiant",
  priest: "Priest",
  people: "People",
  answer: "Answer",
  all: "All",
};

type PrayerChoiceNode = Extract<LitanyNode, { kind: "text" }> & {
  choiceGroup: string;
  choiceId: string;
  choiceLabel: string;
};

type LitanyViewProps = {
  doc: LitanyDoc;
  showRubrics?: boolean;
  showSpeakers?: boolean;
};

function LitanyDropCap({
  text,
  style,
  textStyle,
}: {
  text: string;
  style: ReturnType<typeof useThemedStyles<typeof litanyStyles>>;
  textStyle: StyleProp<TextStyle>;
}) {
  const flat = text.replace(/\s*\n\s*/g, " ").trim();
  const [singleLine, setSingleLine] = useState(flat.length < 85);
  useEffect(() => {
    setSingleLine(flat.length < 85);
  }, [flat]);
  const first = flat.slice(0, 1);
  const rest = flat.slice(1);
  if (Platform.OS === "web") {
    return (
      <View
        style={
          [
            style.dropCapWebWrap,
            singleLine && style.dropCapWebWrapBottom,
            // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
            // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
            { display: "block" } as unknown as typeof style.dropCapWebWrap,
            // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
            // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
          ] as unknown as typeof style.dropCapWebWrap
        }
      >
        <DropCapInitial letter={first} bottom={singleLine} web />
        <Text
          style={
            [
              textStyle,
              style.dropCapWebText,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
              { display: "block" } as unknown as typeof style.text,
              // SAFETY: react-native-web accepts web-only CSS values not in RN style types.
              // oxlint-disable-next-line anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion
            ] as unknown as typeof style.text
          }
          onTextLayout={(e) => setSingleLine(e.nativeEvent.lines.length <= 1)}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0) setSingleLine(h <= 40);
          }}
        >
          {rest}
        </Text>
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
        style={[style.dropCapRow, singleLine && { alignItems: "flex-end" }]}
      >
        <DropCapInitial letter={first} bottom={singleLine} />
        <View style={style.dropCapRest}>
          <Text
            style={[
              textStyle,
              { position: "absolute", opacity: 0, left: 0, right: 0 },
            ]}
            onTextLayout={(e) => setSingleLine(e.nativeEvent.lines.length <= 1)}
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
}

// one renderer for every edition's Litany; only the masthead label changes,
// and edition-specific choice menus appear when a composer adds them
export function LitanyView({
  doc,
  edition = "1962",
  showRubrics = true,
  showSpeakers = true,
}: LitanyViewProps & { edition?: BcpEdition }) {
  const styles = useThemedStyles(litanyStyles);
  const sectionHeading = useSectionHeading();
  const subheading = useSubheading();
  const [prayerSelection, setPrayerSelection] = useState("none");
  const [endingSelection, setEndingSelection] = useState("collect");
  const [speakerLabelWidths, setSpeakerLabelWidths] = useState<
    Record<string, number>
  >({});
  const prayerNodes = doc.nodes.filter(
    (n): n is PrayerChoiceNode =>
      n.kind === "text" && n.choiceGroup === "litany-prayer",
  );
  const prayerOptions: ControlOption[] = [
    { id: "none", label: "None", group: "Other" },
    ...prayerNodes.map((n) => ({
      id: n.choiceId,
      label: n.choiceLabel,
      group:
        n.choiceId === "general-thanksgiving" ? "Thanksgivings" : "Prayers",
    })),
  ];
  const endingOptions: ControlOption[] = [];
  const seenEnding = new Set<string>();
  for (const n of doc.nodes) {
    if (
      n.choiceGroup === "litany-ending" &&
      n.choiceId &&
      !seenEnding.has(n.choiceId)
    ) {
      seenEnding.add(n.choiceId);
      endingOptions.push({
        id: n.choiceId,
        label: n.choiceLabel ?? n.choiceId,
        group: "Options",
      });
    }
  }

  const alignSpeakers = showSpeakers;
  const rendered = useMemo(() => {
    const filtered: { node: LitanyNode; index: number }[] = [];
    doc.nodes.forEach((node, i) => {
      if (node.kind === "rubric" && !showRubrics) return;
      const choiceGroup = node.choiceGroup;
      if (choiceGroup === "litany-prayer" && node.choiceId !== prayerSelection)
        return;
      if (choiceGroup === "litany-ending" && node.choiceId !== endingSelection)
        return;
      filtered.push({ node, index: i });
    });
    const out: { node: LitanyNode; index: number }[] = [];
    for (let i = 0; i < filtered.length; i++) {
      const { node, index } = filtered[i];
      if (node.kind === "text" && node.lordsPrayer) {
        let text = node.text.replace(/\s*\n\s*/g, " ").trim();
        let j = i + 1;
        while (j < filtered.length) {
          const next = filtered[j].node;
          if (next.kind !== "text" || !next.lordsPrayer) break;
          text = `${text} ${next.text.replace(/\s*\n\s*/g, " ").trim()}`.trim();
          j++;
        }
        out.push({
          node: {
            ...node,
            text,
            lordsPrayerFirst: true,
            lordsPrayerLast: true,
          },
          index,
        });
        i = j - 1;
        continue;
      }
      out.push({ node, index });
    }
    return out;
  }, [doc.nodes, showRubrics, prayerSelection, endingSelection]);

  const { speakerColWidths, continuationSpeakers } = useMemo(() => {
    const widths = new Map<number, number>();
    const continuations = new Map<number, string>();
    if (!alignSpeakers)
      return { speakerColWidths: widths, continuationSpeakers: continuations };
    let activeSpeaker: string | undefined;
    const items = rendered.map(({ node, index }) => {
      if (node.kind !== "text") {
        activeSpeaker = undefined;
        return { key: index };
      }
      const sp =
        node.speaker && SPEAKERS[node.speaker] ? node.speaker : undefined;
      if (sp) {
        activeSpeaker = sp;
        return { key: index, speaker: sp };
      }
      if (activeSpeaker && !node.dropCap) {
        continuations.set(index, activeSpeaker);
        return { key: index, continuationOf: activeSpeaker };
      }
      activeSpeaker = undefined;
      return { key: index };
    });
    const w = computeSpeakerColWidths(
      items,
      (s) => SPEAKERS[s] ?? s,
      speakerLabelWidths,
    );
    for (const [k, v] of w) widths.set(k, v);
    for (const k of continuations.keys()) {
      if (!widths.has(k)) continuations.delete(k);
    }
    return { speakerColWidths: widths, continuationSpeakers: continuations };
  }, [alignSpeakers, rendered, speakerLabelWidths]);

  return (
    <View>
      {alignSpeakers ? (
        <SpeakerMeasure
          labels={Array.from(
            new Set(
              doc.nodes.flatMap((n) =>
                n.kind === "text" && n.speaker && SPEAKERS[n.speaker]
                  ? [n.speaker]
                  : [],
              ),
            ),
          ).map((speaker) => ({ speaker, label: SPEAKERS[speaker] }))}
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
        editionLabel={OFFICE_EDITION_LABELS[edition]}
      />
      {rendered.map(({ node, index: i }) => {
        if (node.kind === "rubric") {
          return (
            <Fragment key={i}>
              {node.text ? (
                <Text style={styles.rubric}>{node.text}</Text>
              ) : null}
              {node.choiceAnchorFor === "litany-prayer" ? (
                <MenuAnchor style={styles.controlRow}>
                  <ChoiceMenu
                    value={prayerSelection}
                    options={prayerOptions}
                    label="Prayers and Thanksgivings"
                    accessibilityLabel="Prayers and Thanksgivings"
                    fullWidth
                    onChange={setPrayerSelection}
                  />
                </MenuAnchor>
              ) : null}
              {node.choiceAnchorFor === "litany-ending" ? (
                <MenuAnchor style={styles.controlRow}>
                  <ChoiceMenu
                    value={endingSelection}
                    options={endingOptions}
                    label="Conclusion"
                    accessibilityLabel="Litany conclusion"
                    fullWidth
                    onChange={setEndingSelection}
                  />
                </MenuAnchor>
              ) : null}
            </Fragment>
          );
        }
        if (node.kind === "heading") {
          if (node.text === "Suffrages" || node.text === "Confession of Sin") {
            return (
              <Text key={i} style={sectionHeading}>
                {node.text}
              </Text>
            );
          }
          return (
            <Text key={i} style={subheading}>
              {node.text}
            </Text>
          );
        }
        const label = showSpeakers
          ? (SPEAKERS[node.speaker ?? ""] ?? null)
          : null;
        const sp =
          node.speaker && SPEAKERS[node.speaker] ? node.speaker : undefined;
        const colWidth = speakerColWidths.get(i);
        const continuation = continuationSpeakers.get(i);
        const isPeople =
          node.speaker === "people" ||
          node.speaker === "all" ||
          continuation === "people" ||
          continuation === "all";
        const textStyle = [
          styles.text,
          node.lordsPrayerFirst && styles.lordsPrayerStart,
          node.lordsPrayerLast && styles.lordsPrayerEnd,
          showSpeakers && isPeople && styles.textPeople,
        ];
        const dropCap = !!node.dropCap && !sp && !continuation && !label;
        return (
          <Fragment key={i}>
            {node.choiceGroup === "litany-prayer" ? (
              <Text style={subheading}>{node.choiceLabel}</Text>
            ) : null}
            {alignSpeakers && colWidth !== undefined ? (
              <View style={styles.speakerRow}>
                <View style={[styles.speakerLabelCol, { width: colWidth }]}>
                  {sp ? (
                    <Text style={[styles.speaker, styles.speakerLabelLeft]}>
                      {SPEAKERS[sp]}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.speakerTextCol}>
                  {dropCap ? (
                    <LitanyDropCap
                      text={node.text}
                      style={styles}
                      textStyle={[...textStyle, styles.speakerTextColText]}
                    />
                  ) : (
                    <Text style={[...textStyle, styles.speakerTextColText]}>
                      {/^our father\b/i.test(node.text.trimStart())
                        ? node.text.replace(/\s*\n\s*/g, " ").trim()
                        : node.text}
                    </Text>
                  )}
                </View>
              </View>
            ) : dropCap ? (
              <LitanyDropCap
                text={node.text}
                style={styles}
                textStyle={textStyle}
              />
            ) : (
              <Text style={textStyle}>
                {label ? <Text style={styles.speaker}>{label} </Text> : null}
                {/^our father\b/i.test(node.text.trimStart())
                  ? node.text.replace(/\s*\n\s*/g, " ").trim()
                  : node.text}
              </Text>
            )}
          </Fragment>
        );
      })}
    </View>
  );
}

/** the 1962 Litany uses the shared renderer with its own masthead label. */
export function Bcp1962LitanyView(props: LitanyViewProps) {
  return <LitanyView {...props} edition="1962" />;
}

const litanyStyles = defineThemedStyles({
  ...officeViewStyles,
  text: { ...officeViewStyles.text, marginTop: 4 },
  lordsPrayerStart: { marginTop: 4 },
  lordsPrayerEnd: { marginBottom: 8 },
  speakerRow: {
    ...officeViewStyles.speakerRow,
    marginTop: 4,
  },
  speakerLabelCol: {
    ...officeViewStyles.speakerLabelCol,
    paddingRight: 6,
  },
  speakerLabelRight: {
    textAlign: "right",
  },
  speakerLabelLeft: {
    textAlign: "left",
  },
  speakerTextCol: {
    flex: 1,
  },
  speakerTextColText: {
    marginTop: 0,
  },
});
