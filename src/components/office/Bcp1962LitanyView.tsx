/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { Fragment, useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { BcpEdition } from "../../context/EditionContext";
import type { LitanyDoc, LitanyNode } from "../../lib/content/litany";
import { officeTokenId } from "../../lib/office/tokens";
import {
  defineThemedStyles,
  useThemedStyles,
} from "../../lib/theme/themedStyles";
import { useMinheading } from "./contentHeadings";
import { DropCapText } from "./DropCapText";
import { litanySections } from "./litanyOutline";
import { OfficePicker } from "./OfficeControlHost";
import { ChoiceMenu, type ControlOption } from "./OfficeControls";
import { OFFICE_EDITION_LABELS, OfficeHeader } from "./OfficeHeader";
import { useOfficeSectionHighlight } from "./OfficeSectionHighlight";
import { OfficeStickyLabel } from "./OfficeStickyLabel";
import { officeViewStyles } from "./OfficeView.styles";
import { isSelectedChoice } from "./officeChoice";
import { SectionHeadingRule } from "./SectionHeadingRule";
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

// one renderer for every edition's Litany; only the masthead label changes,
// and edition-specific choice menus appear when a composer adds them
export function LitanyView({
  doc,
  edition = "1962",
  showRubrics = true,
  showSpeakers = true,
}: LitanyViewProps & { edition?: BcpEdition }) {
  const styles = useThemedStyles(litanyStyles);
  const citationStyle = [styles.rubricInline, { fontWeight: "400" as const }];
  const minheading = useMinheading();
  const headingTokens = useMemo(
    () => new Map(litanySections(doc).map((s) => [s.index, s.token])),
    [doc],
  );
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
      if (
        node.choiceGroup === "litany-prayer" &&
        !isSelectedChoice(node, () => prayerSelection)
      )
        return;
      if (
        node.choiceGroup === "litany-ending" &&
        !isSelectedChoice(node, () => endingSelection)
      )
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

  const { highlighted } = useOfficeSectionHighlight();
  // the rendered lines split into the same sections the TOC rows name, so a
  // hovered row tints its whole block
  const renderedSections = useMemo(() => {
    const out: {
      token?: string;
      entries: { node: LitanyNode; index: number }[];
    }[] = [];
    let current: {
      token?: string;
      entries: { node: LitanyNode; index: number }[];
    } = { entries: [] };
    out.push(current);
    for (const entry of rendered) {
      const token =
        entry.node.kind === "heading"
          ? headingTokens.get(entry.index)
          : undefined;
      if (token) {
        current = { token, entries: [] };
        out.push(current);
      }
      current.entries.push(entry);
    }
    return out.filter((section) => section.entries.length > 0);
  }, [rendered, headingTokens]);
  const isHighlighted = (token: string | undefined) =>
    !!token &&
    highlighted !== null &&
    (highlighted.sectionKey === token ||
      highlighted.id === officeTokenId(token));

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
        title={doc.title}
        editionLabel={OFFICE_EDITION_LABELS[edition]}
      />
      <OfficeStickyLabel>
        {renderedSections.map((section, sectionIndex) => (
          <View
            key={section.token ?? `opening-${sectionIndex}`}
            style={[
              sectionIndex > 0 && styles.sectionSpacing,
              styles.highlightTransition,
              isHighlighted(section.token) && styles.sectionHighlight,
            ]}
          >
            {section.entries.map(({ node, index: i }) => {
              if (node.kind === "rubric") {
                return (
                  <Fragment key={i}>
                    {node.text ? (
                      <Text style={styles.rubric}>{node.text}</Text>
                    ) : null}
                    {node.choiceAnchorFor === "litany-prayer" ? (
                      <OfficePicker
                        anchor="litany-prayer"
                        anchorStyle={styles.controlRow}
                      >
                        <ChoiceMenu
                          value={prayerSelection}
                          options={prayerOptions}
                          label="Prayers and Thanksgivings"
                          accessibilityLabel="Prayers and Thanksgivings"
                          fullWidth
                          onChange={setPrayerSelection}
                        />
                      </OfficePicker>
                    ) : null}
                    {node.choiceAnchorFor === "litany-ending" ? (
                      <OfficePicker
                        anchor="litany-ending"
                        anchorStyle={styles.controlRow}
                        modified={endingSelection !== "collect"}
                      >
                        <ChoiceMenu
                          value={endingSelection}
                          options={endingOptions}
                          label="Conclusion"
                          accessibilityLabel="Litany conclusion"
                          fullWidth
                          onChange={setEndingSelection}
                        />
                      </OfficePicker>
                    ) : null}
                  </Fragment>
                );
              }
              if (node.kind === "heading") {
                if (node.subheading) {
                  return (
                    <Text key={i} style={minheading}>
                      {node.text}
                    </Text>
                  );
                }
                const token = headingTokens.get(i);
                return (
                  <View
                    key={i}
                    nativeID={token ? officeTokenId(token) : undefined}
                  >
                    <SectionHeadingRule text={node.text} />
                  </View>
                );
              }
              const label = showSpeakers
                ? (SPEAKERS[node.speaker ?? ""] ?? null)
                : null;
              const sp =
                node.speaker && SPEAKERS[node.speaker]
                  ? node.speaker
                  : undefined;
              const colWidth = speakerColWidths.get(i);
              const continuation = continuationSpeakers.get(i);
              const isPeople =
                node.speaker === "people" ||
                node.speaker === "all" ||
                continuation === "people" ||
                continuation === "all";
              const textStyle = [
                styles.text,
                node.lordsPrayerLast && styles.lordsPrayerEnd,
                showSpeakers && isPeople && styles.textPeople,
              ];
              const dropCap = !!node.dropCap && !sp && !continuation && !label;
              return (
                <Fragment key={i}>
                  {node.choiceGroup === "litany-prayer" ? (
                    <Text style={minheading}>{node.choiceLabel}</Text>
                  ) : null}
                  {alignSpeakers && colWidth !== undefined ? (
                    <View style={styles.speakerRow}>
                      <View
                        style={[styles.speakerLabelCol, { width: colWidth }]}
                      >
                        {sp ? (
                          <Text
                            style={[styles.speaker, styles.speakerLabelLeft]}
                          >
                            {SPEAKERS[sp]}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.speakerTextCol}>
                        {dropCap ? (
                          <>
                            <DropCapText
                              text={node.text}
                              styles={styles}
                              textStyle={[
                                ...textStyle,
                                styles.speakerTextColText,
                              ]}
                            />
                            {node.citation ? (
                              <Text style={citationStyle}>
                                {" "}
                                {node.citation}
                              </Text>
                            ) : null}
                          </>
                        ) : (
                          <Text
                            style={[...textStyle, styles.speakerTextColText]}
                          >
                            {/^our father\b/i.test(node.text.trimStart())
                              ? node.text.replace(/\s*\n\s*/g, " ").trim()
                              : node.text}
                            {node.citation ? (
                              <Text style={citationStyle}>
                                {" "}
                                {node.citation}
                              </Text>
                            ) : null}
                          </Text>
                        )}
                      </View>
                    </View>
                  ) : dropCap ? (
                    <>
                      <DropCapText
                        text={node.text}
                        styles={styles}
                        textStyle={textStyle}
                      />
                      {node.citation ? (
                        <Text style={citationStyle}> {node.citation}</Text>
                      ) : null}
                    </>
                  ) : (
                    <Text style={textStyle}>
                      {label ? (
                        <Text style={styles.speaker}>{label} </Text>
                      ) : null}
                      {/^our father\b/i.test(node.text.trimStart())
                        ? node.text.replace(/\s*\n\s*/g, " ").trim()
                        : node.text}
                      {node.citation ? (
                        <Text style={citationStyle}> {node.citation}</Text>
                      ) : null}
                    </Text>
                  )}
                </Fragment>
              );
            })}
          </View>
        ))}
      </OfficeStickyLabel>
    </View>
  );
}

/** the 1962 Litany uses the shared renderer with its own masthead label. */
export function Bcp1962LitanyView(props: LitanyViewProps) {
  return <LitanyView {...props} edition="1962" />;
}

const litanyStyles = defineThemedStyles({
  ...officeViewStyles,
  // each title opens a movement; the extra lead keeps sections apart like
  // the office's own sections
  sectionSpacing: { marginTop: 16 },
  highlightTransition: {
    transitionProperty: "background-color, border-radius, box-shadow",
    transitionDuration: "180ms",
    transitionTimingFunction: "ease-out",
  },
  // the rail's hover tint, matching the office section list
  sectionHighlight: {
    backgroundColor: "var(--chrome)",
    borderRadius: 6,
    boxShadow: "0 0 0 8px var(--chrome)",
  },
  lordsPrayerEnd: { marginBottom: 8 },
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
