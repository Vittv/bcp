/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { Fragment, useState } from "react";
import { Text, View } from "react-native";
import { BCP1662_OFFICE_TEXT } from "../../lib/content/bcp1662";
import type {
  EditionOfficeDocument,
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { useSectionHeading } from "./contentHeadings";
import {
  choiceOf,
  type EditionViewConfig,
  type OpeningSentence,
  SPEAKER_LABEL,
} from "./EditionOfficeView.helpers";
import { NodeView } from "./EditionOfficeView.nodes";
import { bcp1662Styles } from "./EditionOfficeView.styles";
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
import { isSelectedChoice } from "./officeChoice";
import { computeSpeakerColWidths, SpeakerMeasure } from "./SpeakerLayout";
import { StickyHeading } from "./StickyHeading";

export function EditionOfficeView({
  doc,
  showRubrics = true,
  showSpeakers = true,
  fullText = false,
  editionLabel = OFFICE_EDITION_LABELS["1662"],
  openingSentences = BCP1662_OFFICE_TEXT.common.openingSentences ?? [],
  inlineAsterisks = false,
  occasionalMulti = false,
  config,
}: {
  doc: EditionOfficeDocument;
  showRubrics?: boolean;
  showSpeakers?: boolean;
  fullText?: boolean;
  editionLabel?: string;
  openingSentences?: OpeningSentence[];
  inlineAsterisks?: boolean;
  occasionalMulti?: boolean;
  config?: EditionViewConfig;
}) {
  const styles = useThemedStyles(bcp1662Styles);
  const sectionHeading = useSectionHeading();
  const resolvedEditionLabel = config?.editionLabel ?? editionLabel;
  const resolvedOpeningSentences = config?.openingSentences ?? openingSentences;
  const resolvedInlineAsterisks = config?.inlineAsterisks ?? inlineAsterisks;
  const resolvedOccasionalMulti = config?.occasionalMulti ?? occasionalMulti;
  const sentences = resolvedOpeningSentences;
  const suggested = sentences[0]?.text ?? "";
  const [openingSelection, setOpeningSelection] = useState<string>("suggested");
  const psalmNode = doc.sections
    .find((s) => s.key === "psalms")
    ?.nodes.find((n) => n.kind === "psalm");
  const psalmRefs = psalmNode?.kind === "psalm" ? (psalmNode.refs ?? []) : [];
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
        (n): n is Extract<OfficeDocumentNode, { kind: "occasional" }> =>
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
  // recover when stale state points at ids no longer present in this office
  const activeOccasionalValues = occasionalValues.some((id) =>
    occasionalNodes.some((n) => n.id === id),
  )
    ? occasionalValues.filter((id) => occasionalNodes.some((n) => n.id === id))
    : defaultOccasionalValues;
  const activeOccasionalSelection =
    occasionalSelection === "none" ||
    occasionalNodes.some((n) => n.id === occasionalSelection)
      ? occasionalSelection
      : (defaultOccasionalValues[0] ?? "none");
  const [collectSelection, setCollectSelection] = useState("suggested");
  const [absolutionSelection, setAbsolutionSelection] = useState("no-priest");
  const [speakerLabelWidths, setSpeakerLabelWidths] = useState<
    Record<string, number>
  >({});
  const occasionalOptions = [
    ...(resolvedOccasionalMulti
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
    setOccasionalValues((values) => {
      const base = values.some((id) => occasionalNodes.some((n) => n.id === id))
        ? values.filter((id) => occasionalNodes.some((n) => n.id === id))
        : defaultOccasionalValues;
      return base.includes(id)
        ? base.filter((value) => value !== id)
        : [...base, id];
    });
  const occasionalMenu = () =>
    resolvedOccasionalMulti ? (
      <MultiChoiceMenu
        values={activeOccasionalValues}
        options={occasionalOptions}
        onToggle={toggleOccasional}
        label="Prayers and Intercessions"
        accessibilityLabel="Prayers and Intercessions"
      />
    ) : (
      <ChoiceMenu
        value={activeOccasionalSelection}
        options={occasionalOptions}
        label="Prayers and Thanksgivings"
        accessibilityLabel="Prayers and Thanksgivings"
        onChange={setOccasionalSelection}
      />
    );
  const creedNodes =
    doc.sections
      .find((s) => s.key === "creed")
      ?.nodes.filter(
        (n): n is Extract<OfficeDocumentNode, { kind: "creed" }> =>
          n.kind === "creed",
      ) ?? [];
  const creedSuggested = creedNodes.find((n) => n.suggested)?.id ?? "apostles";
  const creedId = creedOverride ?? creedSuggested;
  const canticleNodes =
    doc.sections
      .find((s) => s.key === "lessons")
      ?.nodes.filter(
        (n): n is Extract<OfficeDocumentNode, { kind: "canticle" }> =>
          n.kind === "canticle",
      ) ?? [];
  const canticleOptions = (slot: "first" | "second") => {
    const inSlot = canticleNodes.filter(
      (n): n is typeof n & { id: string; title: string } =>
        n.slot === slot && n.id !== undefined && n.title !== undefined,
    );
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
      (n): n is Extract<OfficeDocumentNode, { kind: "text" }> =>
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
      (n): n is Extract<OfficeDocumentNode, { kind: "text" }> =>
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
  type Entry = { node: OfficeDocumentNode; index: number };
  // the same filter drives the document's sticky keys and what renders, so
  // an inline rule's key stays stable when the reader picks another option
  const visibleNodes = (section: EditionOfficeSection): Entry[] =>
    section.nodes
      .map((node, index) => ({ node, index }))
      .filter(({ node }) => {
        if (node.kind === "rubric" && node.text === "Psalm 95") return false;
        if (fullText) return true;
        const choice = choiceOf(node);
        if (choice.choiceGroup === "collect") {
          return isSelectedChoice(choice, () => activeCollect);
        }
        if (choice.choiceGroup === "absolution") {
          return isSelectedChoice(choice, () => activeAbsolution);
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
          return resolvedOccasionalMulti
            ? activeOccasionalValues.includes(node.id)
            : node.id === activeOccasionalSelection;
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
        editionLabel={resolvedEditionLabel}
        titleBelowEdition
        showLectionaryChip={
          doc.office === "morning" || doc.office === "evening"
        }
      />
      {doc.sections.map((section) => {
        const entries = visibleNodes(section);
        const groups = groupsFor(section.key, entries);
        const dropCapKeys = new Set<string>();
        const canticleTextKeys = new Set<string>();
        const isDropCapText = (node: OfficeDocumentNode) =>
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
                              refs: (node.refs ?? []).filter(
                                (r) => r === psalmSelection,
                              ),
                              passages: (node.passages ?? []).filter(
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
                          styles={styles}
                          showRubrics={showRubrics}
                          showSpeakers={showSpeakers}
                          collect={section.key === "collects"}
                          sticky={sticky}
                          collectOptions={collectOptions}
                          collectSelection={activeCollect}
                          onCollectChange={setCollectSelection}
                          fullText={fullText}
                          openingSentences={sentences}
                          inlineAsterisks={resolvedInlineAsterisks}
                          inlineBlock={
                            section.key === "collects" ||
                            section.key === "closing" ||
                            section.key === "prayers" ||
                            section.key === "opening"
                          }
                          occasionalControl={occasionalMenu()}
                          canticlePicker={
                            node.kind === "canticle" && !fullText
                              ? (() => {
                                  const firstSlot =
                                    node.slot === "first" || node.slot === 1;
                                  return {
                                    value: firstSlot
                                      ? canticleFirst
                                      : canticleSecond,
                                    options: canticleOptions(
                                      firstSlot ? "first" : "second",
                                    ),
                                    label: firstSlot
                                      ? "Canticle after the First Lesson"
                                      : "Canticle after the Second Lesson",
                                    onChange: firstSlot
                                      ? setCanticleFirst
                                      : setCanticleSecond,
                                  };
                                })()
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
