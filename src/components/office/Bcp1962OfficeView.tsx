/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { Fragment, useState } from "react";
import { Text, View } from "react-native";
import type {
  EditionOfficeDocument,
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import type { LessonSlot } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import {
  type CanticleNode,
  CHOICE_LABELS,
  type ChoiceNode,
  type CreedNode,
  lessonKind,
  type MenuSets,
  type OccasionalNode,
  OPTIONAL_PRAYERS,
  type PsalmNode,
  type SentenceNode,
  SPEAKERS,
} from "./Bcp1962OfficeView.helpers";
import { bcp1962Styles } from "./Bcp1962OfficeView.styles";
import { useSectionHeading, useSubheading } from "./contentHeadings";
import type { EditionNodePresentation } from "./EditionOfficeView.helpers";
import { NodeView } from "./EditionOfficeView.nodes";
import {
  ChoiceMenu,
  ControlChip,
  type ControlOption,
  MenuAnchor,
  Segmented,
} from "./OfficeControls";
import { OFFICE_EDITION_LABELS, OfficeHeader } from "./OfficeHeader";
import { ReadingsControl } from "./OfficeView.controls";
import { allPsalmsLabel, truncate } from "./OfficeView.shared";
import { isSelectedChoice } from "./officeChoice";
import { ScriptureText } from "./ScriptureText";
import { computeSpeakerColWidths, SpeakerMeasure } from "./SpeakerLayout";
import { StickyHeading } from "./StickyHeading";

// the 1962 office prints collect markers and canticles as continuous prose
const NODE_PRESENTATION: EditionNodePresentation = {
  text: "plain",
  canticle: "printed",
  dropCaps: "simple",
};

export function Bcp1962OfficeView({
  doc,
  showRubrics = true,
  showSpeakers = true,
  fullText = false,
}: {
  doc: EditionOfficeDocument;
  showRubrics?: boolean;
  showSpeakers?: boolean;
  fullText?: boolean;
}) {
  const styles = useThemedStyles(bcp1962Styles);
  const sectionHeading = useSectionHeading();
  const subheading = useSubheading();
  const [openingSelection, setOpeningSelection] = useState("suggested");
  const [choiceSelections, setChoiceSelections] = useState<
    Record<string, string>
  >({});
  const [lessonSelection, setLessonSelection] = useState("suggested");
  const [psalmSelection, setPsalmSelection] = useState("suggested");
  const [prayerSelection, setPrayerSelection] = useState(
    "general-thanksgiving",
  );
  const familyCollectDefault = doc.sections
    .flatMap((s) => s.nodes)
    .some(
      (n) =>
        n.kind === "text" &&
        n.choiceGroup === "family-collect" &&
        n.choiceId === "proper",
    )
    ? "proper"
    : "none";
  const [familyCollect, setFamilyCollect] = useState(familyCollectDefault);
  const [middayPrayer, setMiddayPrayer] = useState("none");
  const [canticleFirst, setCanticleFirst] = useState("suggested");
  const [canticleSecond, setCanticleSecond] = useState("suggested");
  const [creedOverride, setCreedOverride] = useState<
    "apostles" | "athanasian" | null
  >(null);
  const [speakerLabelWidths, setSpeakerLabelWidths] = useState<
    Record<string, number>
  >({});

  const resetOffice = () => {
    setOpeningSelection("suggested");
    setChoiceSelections({});
    setLessonSelection("suggested");
    setPsalmSelection("suggested");
    setPrayerSelection("general-thanksgiving");
    setFamilyCollect(familyCollectDefault);
    setMiddayPrayer("none");
    setCanticleFirst("suggested");
    setCanticleSecond("suggested");
    setCreedOverride(null);
  };
  const complinePsalmNode =
    doc.office === "compline"
      ? doc.sections
          .flatMap((s) => s.nodes)
          .find((n): n is PsalmNode => n.kind === "psalm")
      : undefined;
  const officePsalmNode =
    doc.sections
      .find((s) => s.key === "psalms")
      ?.nodes.find((n): n is PsalmNode => n.kind === "psalm") ?? undefined;
  const psalmRefs = (officePsalmNode ?? complinePsalmNode)?.refs ?? [];
  const psalmOptions: ControlOption[] = [
    {
      id: "suggested",
      label: allPsalmsLabel(psalmRefs.length),
      group: "Suggested",
    },
    ...psalmRefs.map((ref) => ({
      id: ref,
      label: `Psalm ${ref}`,
      group: "Psalms",
    })),
  ];

  const choiceNodes = doc.sections
    .flatMap((s) => s.nodes)
    .filter(
      (n): n is ChoiceNode => n.kind === "text" && n.choiceGroup !== undefined,
    );
  const choicesFor = (group: string) =>
    choiceNodes.filter((n) => n.choiceGroup === group);
  const choiceValue = (group: string) =>
    group === "family-collect"
      ? familyCollect
      : (choiceSelections[group] ?? choicesFor(group)[0]?.choiceId ?? "");
  const familyCollectOptions: ControlOption[] = [
    { id: "none", label: "None", group: "Other" },
    ...choicesFor("family-collect").map((n) => ({
      id: n.choiceId,
      label: n.choiceLabel,
      group: "Collects",
    })),
  ];
  const middayPrayerOptions: ControlOption[] = [
    { id: "none", label: "None", group: "Other" },
    ...choicesFor("midday-prayer").map((n) => ({
      id: n.choiceId,
      label: n.choiceLabel,
      group: n.choiceId.startsWith("morning") ? "Collects" : "Prayers",
    })),
  ];

  // the collect menu sits in its rule instead of a full-width row
  const collectOptions: ControlOption[] = choicesFor("collect").map((n) => ({
    id: n.choiceId,
    label: n.choiceLabel,
    group: n.choiceId === "suggested" ? "Suggested" : "Appointed",
  }));
  const collectSelection = choiceValue("collect");
  const setCollectSelection = (id: string) =>
    setChoiceSelections((prev) => ({ ...prev, collect: id }));

  const canticleNodes =
    doc.sections
      .find((s) => s.key === "lessons")
      ?.nodes.filter((n): n is CanticleNode => n.kind === "canticle") ?? [];
  const creedNodes =
    doc.sections
      .find((s) => s.key === "creed")
      ?.nodes.filter((n): n is CreedNode => n.kind === "creed") ?? [];
  const creedSuggested = creedNodes.find((n) => n.suggested)?.id ?? "apostles";
  const creedId = creedOverride ?? creedSuggested;
  const creedTitle =
    creedNodes.find((n) => n.id === creedId)?.title ??
    doc.sections.find((s) => s.key === "creed")?.heading ??
    "The Apostles' Creed";

  const lessonNodes =
    doc.sections
      .find((s) => s.key === "lessons")
      ?.nodes.filter(
        (n): n is Extract<OfficeDocumentNode, { kind: "lesson" }> =>
          n.kind === "lesson",
      ) ?? [];
  const readingSlots: LessonSlot[] = lessonNodes.map((n) => ({
    key: n.slot,
    label: n.label,
    desc: lessonKind(n.ref ?? n.normalized),
  }));
  // the picker emits one digit per printed position and pairs such as "12"
  // for both; a two-position choice keeps both lessons rather than nothing
  const readingDigits = new Set(
    [...lessonSelection]
      .map((digit) => Number(digit))
      .filter((number) => number === 1 || number === 2),
  );
  const readingAll =
    lessonSelection === "suggested" ||
    readingDigits.size === 0 ||
    (readingDigits.has(1) && readingDigits.has(2));
  const keepsLesson = (slot: "first" | "second") =>
    readingDigits.has(slot === "first" ? 1 : 2);

  const closingNodes =
    doc.sections.find((s) => s.key === "closing")?.nodes ?? [];
  const optionalPrayers = closingNodes.filter(
    (n): n is OccasionalNode =>
      n.kind === "occasional" && OPTIONAL_PRAYERS.has(n.id),
  );
  const prayerOptions: ControlOption[] = [
    { id: "none", label: "None", group: "Other" },
    ...optionalPrayers.map((n) => ({
      id: n.id,
      label: n.title,
      group: n.id === "general-thanksgiving" ? "Thanksgivings" : "Prayers",
    })),
  ];
  const prayerControlId =
    (prayerSelection !== "none" ? prayerSelection : null) ??
    closingNodes.find(
      (n): n is OccasionalNode =>
        n.kind === "occasional" && n.id === "chrysostom",
    )?.id;

  // the book offers one of the sovereign's prayers; the rest stay in the
  // document so full text can print them all
  const missionNodes = doc.sections
    .flatMap((s) => s.nodes)
    .filter(
      (
        n,
      ): n is OccasionalNode & {
        choiceGroup: string;
        choiceId: string;
        choiceLabel?: string;
      } => n.kind === "occasional" && n.choiceGroup === "mission",
    );
  const missionOptions: ControlOption[] = missionNodes.map((n) => ({
    id: n.choiceId,
    label: n.choiceLabel ?? n.title,
    group: n.choiceId === "queen" ? "Suggested" : "Appointed",
  }));
  const storedMission = choiceSelections.mission;
  const missionSelection =
    missionOptions.find((o) => o.id === storedMission)?.id ??
    missionOptions[0]?.id ??
    "";
  const setMissionSelection = (id: string) =>
    setChoiceSelections((prev) => ({ ...prev, mission: id }));

  // compline's printed menus live in their section rules
  const readingOptions: ControlOption[] = choicesFor("compline-reading").map(
    (n) => ({
      id: n.choiceId,
      label: n.choiceLabel,
      group: n.choiceId === "jeremiah" ? "Suggested" : "Appointed",
    }),
  );
  const readingSelection = choiceValue("compline-reading");
  const setReadingSelection = (id: string) =>
    setChoiceSelections((prev) => ({ ...prev, "compline-reading": id }));
  // the rubric says one of these may be added; print the first by default
  const addedPrayerOptions: ControlOption[] = choicesFor("prayer").map((n) => ({
    id: n.choiceId,
    label: n.choiceLabel,
    group: "Prayers",
  }));
  const storedPrayer = choiceSelections.prayer;
  const addedPrayerSelection = addedPrayerOptions.some(
    (o) => o.id === storedPrayer,
  )
    ? storedPrayer
    : (addedPrayerOptions[0]?.id ?? "");
  const setAddedPrayerSelection = (id: string) =>
    setChoiceSelections((prev) => ({ ...prev, prayer: id }));
  const hasPsalmRule = doc.sections.some((section) =>
    section.nodes.some(
      (n) => n.kind === "section-heading" && n.menu === "psalm",
    ),
  );
  const menus: MenuSets = {
    collect: {
      options: collectOptions,
      value: collectSelection,
      onChange: setCollectSelection,
      label: "Collect",
      segmented: doc.office === "compline",
    },
    mission: {
      options: missionOptions,
      value: missionSelection,
      onChange: setMissionSelection,
      label: "Prayers for Mission",
    },
    psalm: {
      options: psalmOptions,
      value: psalmSelection,
      onChange: setPsalmSelection,
      label: "Psalms",
    },
    reading: {
      options: readingOptions,
      value: readingSelection,
      onChange: setReadingSelection,
      label: "The Reading",
    },
  };

  const sentenceNodes =
    doc.sections
      .find((s) => s.key === "opening")
      ?.nodes.filter(
        (n): n is SentenceNode => n.kind === "text" && n.group !== undefined,
      ) ?? [];
  const suggestedSentence = sentenceNodes.find((n) => n.suggested);
  const sentenceLabel = (n: SentenceNode) =>
    truncate([n.seasonLabel, n.text, n.citation].filter(Boolean).join(" "), 64);
  const openingOptions: ControlOption[] = [
    {
      id: "suggested",
      label: suggestedSentence
        ? truncate(sentenceLabel(suggestedSentence), 52)
        : "Suggested",
      group: "Suggested",
    },
    ...sentenceNodes.map((n) => ({
      id: n.text,
      label: sentenceLabel(n),
      group: n.group,
    })),
    { id: "all", label: "All sentences", group: "Other" },
  ];

  const canticleOptions = (slot: CanticleNode["slot"]) => {
    const inSlot = canticleNodes.filter((n) => n.slot === slot);
    const suggested = inSlot.find((n) => n.suggested);
    return [
      ...(suggested
        ? [{ id: "suggested", label: suggested.title, group: "Suggested" }]
        : []),
      ...inSlot.map((n) => ({ id: n.id, label: n.title, group: "Canticles" })),
    ];
  };
  type Entry = { node: OfficeDocumentNode; index: number };
  const canticleSlotOf = (node: OfficeDocumentNode): "first" | "second" =>
    node.kind === "canticle" && (node.slot === "first" || node.slot === 1)
      ? "first"
      : "second";
  const visibleNodes = (section: EditionOfficeSection): Entry[] => {
    const filtered = section.nodes
      .map((node, index) => ({ node, index }))
      .filter(({ node }) => {
        if (fullText) return true;
        if (
          section.key === "opening" &&
          node.kind === "text" &&
          node.group !== undefined
        ) {
          if (openingSelection === "all") return true;
          return openingSelection === "suggested"
            ? node.suggested === true
            : node.text === openingSelection;
        }
        const choice: { choiceGroup?: string; choiceId?: string } =
          node.kind === "text" || node.kind === "rubric" ? node : {};
        if (
          choice.choiceGroup === "midday-prayer" &&
          !isSelectedChoice(choice, () => middayPrayer)
        ) {
          return false;
        }
        if (choice.choiceGroup === "prayer") {
          return isSelectedChoice(choice, () => addedPrayerSelection);
        }
        if (
          choice.choiceGroup !== undefined &&
          choice.choiceGroup !== "midday-prayer" &&
          !isSelectedChoice(choice, choiceValue)
        ) {
          return false;
        }
        if (node.kind === "lesson") {
          return readingAll || keepsLesson(node.slot);
        }
        if (node.kind === "canticle") {
          const slot = canticleSlotOf(node);
          if (!readingAll && !keepsLesson(slot)) {
            return false;
          }
          const selection = slot === "first" ? canticleFirst : canticleSecond;
          return selection === "suggested"
            ? node.suggested
            : node.id === selection;
        }
        if (node.kind === "creed") return node.id === creedId;
        if (node.kind === "occasional" && node.choiceGroup === "mission") {
          return isSelectedChoice(node, () => missionSelection);
        }
        if (node.kind === "occasional" && OPTIONAL_PRAYERS.has(node.id)) {
          return node.id === prayerSelection;
        }
        return true;
      });
    const merged: Entry[] = [];
    for (let i = 0; i < filtered.length; i++) {
      const entry = filtered[i];
      const node = entry.node;
      if (node.kind === "text" && node.lordsPrayer) {
        let text = node.text.replace(/\s*\n\s*/g, " ").trim();
        let j = i + 1;
        while (j < filtered.length) {
          const next = filtered[j].node;
          if (next.kind !== "text" || !next.lordsPrayer) break;
          text = `${text} ${next.text.replace(/\s*\n\s*/g, " ").trim()}`.trim();
          j++;
        }
        if (j > i + 1) {
          merged.push({
            ...entry,
            node: {
              ...node,
              text,
              lordsPrayerFirst: true,
              lordsPrayerLast: true,
            },
          });
          i = j - 1;
          continue;
        }
      }
      merged.push(entry);
    }
    return merged;
  };

  const isRule = (node: OfficeDocumentNode) =>
    node.kind === "section-heading" ||
    (node.kind === "heading" && node.rule === true);
  const nodeKey = (sectionKey: string, index: number) =>
    `node:${sectionKey}:${index}`;
  // the final header alone stays unsticky, across section and inline rules
  const lastHeaderKey = (() => {
    const keys: string[] = [];
    for (const section of doc.sections) {
      if (section.heading) keys.push(`section:${section.key}`);
      for (const entry of visibleNodes(section)) {
        if (isRule(entry.node)) keys.push(nodeKey(section.key, entry.index));
      }
    }
    return keys.at(-1);
  })();
  const sectionIsSticky = (key: string) => `section:${key}` !== lastHeaderKey;
  const nodeIsSticky = (key: string, index: number) =>
    nodeKey(key, index) !== lastHeaderKey;
  const groupsFor = (sectionKey: string, entries: Entry[]) => {
    const out: { key: string; entries: Entry[] }[] = [];
    let current: (typeof out)[number] | undefined;
    for (const entry of entries) {
      if (isRule(entry.node) || !current) {
        current = {
          key: isRule(entry.node)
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
          labels={Object.entries(SPEAKERS).map(([speaker, label]) => ({
            speaker,
            label,
          }))}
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
        editionLabel={OFFICE_EDITION_LABELS["1962"]}
        titleBelowEdition
        showLectionaryChip={
          (doc.office === "morning" || doc.office === "evening") &&
          !doc.officeName.startsWith("Family Prayers")
        }
      />
      {doc.sections.map((section) => {
        const entries = visibleNodes(section);
        const groups = groupsFor(section.key, entries);
        const dropCapKeys = new Set<number>();
        const isDropCapText = (node: OfficeDocumentNode) =>
          node.kind === "text" &&
          !node.speaker &&
          !node.lordsPrayer &&
          !/^amen\.?$/i.test(node.text.trim()) &&
          !/^thanks be to god\.?$/i.test(node.text.trim()) &&
          !/^glory be to the father/i.test(node.text.trim()) &&
          !/^the grace of our lord jesus christ/i.test(node.text.trim()) &&
          !/^the lord almighty grant us a quiet night/i.test(
            node.text.trim(),
          ) &&
          node.text.trim().length > 40;
        for (const group of groups) {
          let armed = true;
          for (const e of group.entries) {
            const node = e.node;
            if (
              node.kind === "section-heading" ||
              node.kind === "heading" ||
              node.kind === "rubric"
            ) {
              armed = true;
              continue;
            }
            if (isDropCapText(node)) {
              if (armed && !("collect" in node && node.collect)) {
                dropCapKeys.add(e.index);
              }
              continue;
            }
            if (node.kind === "text" && node.speaker) {
              armed = false;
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
                const items = group.entries.map(({ node, index: i }) => {
                  const key = `${section.key}-${node.kind}-${i}`;
                  if (
                    node.kind === "text" &&
                    node.speaker &&
                    SPEAKERS[node.speaker]
                  ) {
                    activeSpeaker = node.speaker;
                    return { key, speaker: activeSpeaker };
                  }
                  if (
                    node.kind === "text" &&
                    !node.speaker &&
                    activeSpeaker &&
                    !node.dropCap &&
                    !dropCapKeys.has(i) &&
                    !/^the almighty and (most )?merciful lord\b/i.test(
                      node.text.trim(),
                    ) &&
                    !/^the grace of our lord jesus christ\b/i.test(
                      node.text.trim(),
                    )
                  ) {
                    continuationSpeakers.set(key, activeSpeaker);
                    return { key, continuationOf: activeSpeaker };
                  }
                  activeSpeaker = undefined;
                  return { key };
                });
                const widths = computeSpeakerColWidths(
                  items,
                  (s) => SPEAKERS[s] ?? s,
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
                    groups[gi + 1]?.entries[0]?.node &&
                    isRule(groups[gi + 1].entries[0].node)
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
                          {section.key === "creed"
                            ? creedTitle
                            : section.heading}
                        </Text>
                        {section.key === "psalms" && psalmRefs.length > 0 ? (
                          <ChoiceMenu
                            value={psalmSelection}
                            options={psalmOptions}
                            label="Psalms"
                            accessibilityLabel="Psalms"
                            onChange={setPsalmSelection}
                          />
                        ) : section.key === "lessons" ? (
                          <ReadingsControl
                            choices={{ lessonSlots: readingSlots }}
                            value={lessonSelection}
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
                  sentenceNodes.length > 0 ? (
                    <MenuAnchor style={styles.controlRow}>
                      <ChoiceMenu
                        value={openingSelection}
                        options={openingOptions}
                        label="Opening Sentence"
                        accessibilityLabel="Opening Sentence"
                        fullWidth
                        onChange={setOpeningSelection}
                      />
                    </MenuAnchor>
                  ) : null}
                  {group.entries.map(({ node, index: i }) => {
                    const key = `${section.key}-${node.kind}-${i}`;
                    const sticky = nodeIsSticky(section.key, i);
                    const content = (
                      <>
                        {node.kind === "text" &&
                        node.choiceGroup === "family-collect" &&
                        node.choiceId === familyCollect &&
                        familyCollect !== "none" ? (
                          <Text style={subheading}>{node.choiceLabel}</Text>
                        ) : null}
                        {node.kind === "text" &&
                        node.choiceGroup === "midday-prayer" &&
                        node.choiceId === middayPrayer &&
                        middayPrayer !== "none" ? (
                          <Text style={subheading}>{node.choiceLabel}</Text>
                        ) : null}
                        {node.kind === "text" &&
                        node.choiceGroup !== undefined &&
                        node.choiceGroup !== "collect" &&
                        node.choiceGroup !== "compline-reading" &&
                        node.choiceGroup !== "family-collect" &&
                        node.choiceGroup !== "prayer" &&
                        node.choiceGroup !== "midday-prayer" ? (
                          <>
                            <MenuAnchor style={styles.controlRow}>
                              <ChoiceMenu
                                value={choiceValue(node.choiceGroup)}
                                options={choicesFor(node.choiceGroup).map(
                                  (n) => ({
                                    id: n.choiceId,
                                    label: n.choiceLabel,
                                    group: "Options",
                                  }),
                                )}
                                label={
                                  CHOICE_LABELS[node.choiceGroup] ?? "Options"
                                }
                                accessibilityLabel={
                                  CHOICE_LABELS[node.choiceGroup] ?? "Options"
                                }
                                fullWidth
                                onChange={(id) =>
                                  setChoiceSelections((prev) => ({
                                    ...prev,
                                    [node.choiceGroup ?? ""]: id,
                                  }))
                                }
                              />
                            </MenuAnchor>
                            {node.choiceGroup !== "compline-reading" ? (
                              <Text style={subheading}>
                                {node.choiceHeading ?? node.choiceLabel}
                              </Text>
                            ) : null}
                          </>
                        ) : null}
                        {section.key === "closing" &&
                        node.kind === "occasional" &&
                        node.id === prayerControlId ? (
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
                        {node.kind === "text" &&
                        node.choiceGroup === "collect" &&
                        node.choiceHeading ? (
                          <Text style={subheading}>{node.choiceHeading}</Text>
                        ) : null}
                        {node.kind === "text" &&
                        node.choiceGroup === "compline-reading" ? (
                          <ScriptureText
                            text={node.text}
                            citation={node.choiceLabel}
                          />
                        ) : (
                          <NodeView
                            styles={styles}
                            presentation={NODE_PRESENTATION}
                            speakerLabels={SPEAKERS}
                            gateLessonError
                            node={
                              node.kind === "psalm" &&
                              psalmSelection !== "suggested" &&
                              (section.key === "psalms" || hasPsalmRule)
                                ? {
                                    ...node,
                                    refs: (node.refs ?? []).filter(
                                      (r) => r === psalmSelection,
                                    ),
                                    passages: (node.passages ?? []).filter(
                                      (p) => p.ref === psalmSelection,
                                    ),
                                  }
                                : node
                            }
                            showRubrics={showRubrics}
                            showSpeakers={showSpeakers}
                            sticky={sticky}
                            menus={menus}
                            fullText={fullText}
                            dropCap={dropCapKeys.has(i)}
                            speakerColWidth={speakerColWidths.get(key)}
                            continuationSpeaker={continuationSpeakers.get(key)}
                            inlineBlock={
                              section.key === "collects" ||
                              section.key === "closing" ||
                              section.key === "prayers" ||
                              section.key === "opening"
                            }
                            canticlePicker={
                              node.kind === "canticle" &&
                              !fullText &&
                              doc.office !== "compline"
                                ? {
                                    value:
                                      canticleSlotOf(node) === "first"
                                        ? canticleFirst
                                        : canticleSecond,
                                    options: canticleOptions(
                                      canticleSlotOf(node),
                                    ),
                                    label:
                                      canticleSlotOf(node) === "first"
                                        ? "Canticle after the First Lesson"
                                        : "Canticle after the Second Lesson",
                                    onChange:
                                      canticleSlotOf(node) === "first"
                                        ? setCanticleFirst
                                        : setCanticleSecond,
                                  }
                                : null
                            }
                          />
                        )}
                        {node.kind === "rubric" &&
                        node.choiceAnchorFor === "family-collect" ? (
                          <MenuAnchor style={styles.controlRow}>
                            <ChoiceMenu
                              value={familyCollect}
                              options={familyCollectOptions}
                              label="Collect"
                              accessibilityLabel="Collect"
                              fullWidth
                              onChange={setFamilyCollect}
                            />
                          </MenuAnchor>
                        ) : null}
                        {node.kind === "rubric" &&
                        node.choiceAnchorFor === "midday-prayer" ? (
                          <MenuAnchor style={styles.controlRow}>
                            <ChoiceMenu
                              value={middayPrayer}
                              options={middayPrayerOptions}
                              label="Additional Prayers"
                              accessibilityLabel="Additional Prayers"
                              fullWidth
                              onChange={setMiddayPrayer}
                            />
                          </MenuAnchor>
                        ) : null}
                        {node.kind === "rubric" &&
                        node.choiceAnchorFor === "additional-prayer" ? (
                          <MenuAnchor style={styles.controlRow}>
                            <ChoiceMenu
                              value={addedPrayerSelection}
                              options={addedPrayerOptions}
                              label="Additional Prayers"
                              accessibilityLabel="Additional Prayers"
                              fullWidth
                              onChange={setAddedPrayerSelection}
                            />
                          </MenuAnchor>
                        ) : null}
                      </>
                    );
                    return sticky ? (
                      <Fragment key={key}>{content}</Fragment>
                    ) : (
                      <MenuAnchor key={key}>{content}</MenuAnchor>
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
