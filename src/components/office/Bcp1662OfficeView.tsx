/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { useState } from "react";
import { BCP1662_OFFICE_TEXT } from "../../lib/content/bcp1662";
import type {
  EditionOfficeDocument,
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import {
  confessionExhortationIndex,
  flushableBlockIndex,
  lastHeaderKeyOf,
} from "../../lib/office/officeSections";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { NodeView } from "./Bcp1662Nodes";
import { EditionOfficeHeader } from "./EditionOfficeHeader";
import {
  EditionOfficeView,
  type EditionViewAdapter,
} from "./EditionOfficeView";
import {
  choiceOf,
  type EditionViewConfig,
  type OpeningSentence,
  SPEAKER_LABEL,
} from "./EditionOfficeView.helpers";
import { bcp1662Styles } from "./EditionOfficeView.styles";
import { OfficePicker } from "./OfficeControlHost";
import {
  ChoiceMenu,
  type ControlOption,
  MultiChoiceMenu,
  Segmented,
} from "./OfficeControls";
import { OFFICE_EDITION_LABELS } from "./OfficeHeader";
import type { OfficeNodeFlags } from "./OfficeSectionList";
import { allPsalmsLabel } from "./OfficeView.shared";
import { isSelectedChoice } from "./officeChoice";
import { sectionDomId } from "./rail/railEntries";
import { SectionHeadingRule } from "./SectionHeadingRule";

export function Bcp1662OfficeView({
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
  const resolvedEditionLabel = config?.editionLabel ?? editionLabel;
  const resolvedOpeningSentences = config?.openingSentences ?? openingSentences;
  const resolvedInlineAsterisks = config?.inlineAsterisks ?? inlineAsterisks;
  const resolvedOccasionalMulti = config?.occasionalMulti ?? occasionalMulti;
  const sentences = resolvedOpeningSentences;
  const suggested = sentences[0]?.text ?? "";
  const [openingSelection, setOpeningSelection] = useState<string>("suggested");
  const psalmOptions = doc.controls?.psalm?.options ?? [];
  const psalmRefs = psalmOptions.map((option) => option.id);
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
  const defaultOccasionalSelection = "thanksgiving-general-thanksgiving";
  const [occasionalSelection, setOccasionalSelection] = useState(
    defaultOccasionalSelection,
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
      : (defaultOccasionalValues[0] ?? defaultOccasionalSelection);
  const occasionalModified = resolvedOccasionalMulti
    ? activeOccasionalValues.length !== defaultOccasionalValues.length ||
      activeOccasionalValues.some((id) => !defaultOccasionalValues.includes(id))
    : activeOccasionalSelection !==
      (defaultOccasionalValues[0] ?? defaultOccasionalSelection);
  const [absolutionSelection, setAbsolutionSelection] = useState("no-priest");
  const [confessionLength, setConfessionLength] = useState<"short" | "long">(
    "long",
  );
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
  const canticleOptions = (slot: "first" | "second") =>
    (slot === "first"
      ? doc.controls?.canticleFirst
      : doc.controls?.canticleSecond
    )?.options ?? [];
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

  // the collect menu toggles the day's collects (day/holy day/2nd/3rd)
  const collectOptions: ControlOption[] = doc.sections
    .filter((s) => s.key === "collects")
    .flatMap((s) => s.nodes)
    .flatMap((n) => {
      if (
        (n.kind !== "text" && n.kind !== "placeholder") ||
        n.choiceGroup !== "collect" ||
        !n.choiceId
      ) {
        return [];
      }
      const label =
        n.kind === "text"
          ? (n.choiceLabel ?? n.choiceHeading ?? n.choiceId)
          : n.choiceId;
      return [{ id: n.choiceId, label }];
    });
  const defaultCollectValues = collectOptions.map((o) => o.id);
  const [collectValues, setCollectValues] =
    useState<string[]>(defaultCollectValues);
  const activeCollectValues = collectValues.filter((id) =>
    collectOptions.some((o) => o.id === id),
  );
  const collectTouched =
    collectValues.length > 0 || collectOptions.length === 0;
  const resolvedCollectValues = collectTouched
    ? activeCollectValues
    : defaultCollectValues;
  const collectModified =
    resolvedCollectValues.length !== defaultCollectValues.length ||
    defaultCollectValues.some((id) => !resolvedCollectValues.includes(id));

  // the priest's absolution and the no-priest collect are printed alternatives
  const absolutionOptions: ControlOption[] =
    doc.controls?.absolution?.options ?? [];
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
    setCollectValues(defaultCollectValues);
    setAbsolutionSelection("no-priest");
    setConfessionLength("long");
  };
  type Entry = { node: OfficeDocumentNode; index: number };
  // the same filter drives the document's sticky keys and what renders, so
  // an inline rule's key stays stable when the reader picks another option
  const visibleNodes = (section: EditionOfficeSection): Entry[] => {
    const hiddenConfession =
      confessionLength === "short"
        ? confessionExhortationIndex(section.nodes)
        : undefined;
    return section.nodes
      .map((node, index) => ({ node, index }))
      .filter(({ node, index }) => {
        if (index === hiddenConfession) return false;
        if (node.kind === "rubric" && node.text === "Psalm 95") return false;
        if (fullText) return true;
        const choice = choiceOf(node);
        if (choice.choiceGroup === "collect") {
          const id = choice.choiceId;
          if (!id) return true;
          return activeCollectValues.includes(id);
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
  };

  const isRule = (node: OfficeDocumentNode) => node.kind === "section-heading";
  // only the document's final header is left unsticky, across section and inline rules
  const lastHeaderKey = lastHeaderKeyOf(doc.sections, visibleNodes, isRule);

  const adapter: EditionViewAdapter = {
    header: (
      <EditionOfficeHeader
        doc={doc}
        editionLabel={resolvedEditionLabel}
        speakerLabels={Object.fromEntries(
          Object.entries(SPEAKER_LABEL).filter(([k]) => k !== "priest"),
        )}
        speakerStyle={styles.speaker}
        showSpeakers={showSpeakers}
        onSpeakerWidth={(speaker, width) =>
          setSpeakerLabelWidths((prev) =>
            prev[speaker] === width ? prev : { ...prev, [speaker]: width },
          )
        }
      />
    ),
    list: {
      visibleNodes,
      isRule,
      lastHeaderKey,
      sectionId: sectionDomId,
      styles: {
        section: styles.section,
        beforeSectionHeading: styles.beforeSectionHeading,
      },
      showSpeakers,
      speakerLabels: SPEAKER_LABEL,
      normalizeSpeaker: (speaker) =>
        speaker === "priest" ? "minister" : speaker,
      speakerLabelWidths,
      sectionFlagsFor: (section, entries) => {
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
        const flags = new Map<number, OfficeNodeFlags>();
        const firstBlock = flushableBlockIndex(
          section.key,
          entries,
          isRule,
          (node) =>
            node.kind === "heading" ||
            node.kind === "psalm" ||
            node.kind === "lesson" ||
            node.kind === "canticle" ||
            node.kind === "creed",
        );
        for (const { node, index } of entries) {
          const key = `${section.key}-${node.kind}-${index}`;
          const prev = section.nodes[index - 1];
          flags.set(index, {
            dropCap: dropCapKeys.has(key),
            flushTop: index === firstBlock,
            canticleStyle: canticleTextKeys.has(key),
            wrapperStyle:
              node.kind === "text" &&
              index > 0 &&
              prev?.kind === "heading" &&
              prev.text === "The Lord's Prayer"
                ? styles.lordsPrayerBlock
                : undefined,
          });
        }
        return flags;
      },
      renderSectionHeading: (section) => (
        <>
          {section.heading ? (
            <>
              <SectionHeadingRule text={section.heading} />
              {section.key === "psalms" && psalmRefs.length > 0 ? (
                <OfficePicker
                  anchor="psalm"
                  modified={psalmSelection !== "suggested"}
                >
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
                </OfficePicker>
              ) : section.key === "lessons" ? (
                <OfficePicker
                  anchor="reading"
                  modified={lessonSelection !== "suggested"}
                >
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
                </OfficePicker>
              ) : section.key === "creed" && creedNodes.length > 1 ? (
                <OfficePicker anchor="creed" modified={creedOverride !== null}>
                  <Segmented
                    value={creedId}
                    options={[
                      { id: "apostles", label: "Apostles" },
                      { id: "athanasian", label: "Athanasian" },
                    ]}
                    accessibilityLabel="Creed"
                    onChange={(id) =>
                      setCreedOverride(
                        id === creedSuggested
                          ? null
                          : id === "athanasian"
                            ? "athanasian"
                            : "apostles",
                      )
                    }
                  />
                </OfficePicker>
              ) : null}
            </>
          ) : null}
          {section.key === "opening" && sentences.length > 0 ? (
            <OfficePicker
              anchor="opening"
              anchorStyle={styles.controlRow}
              modified={openingSelection !== "suggested"}
            >
              <ChoiceMenu
                value={openingSelection}
                options={options}
                label="Opening Sentence"
                accessibilityLabel="Opening Sentence"
                fullWidth
                onChange={setOpeningSelection}
              />
            </OfficePicker>
          ) : null}
        </>
      ),
      renderNode: ({
        section,
        entry,
        speakerColWidth,
        continuationSpeaker,
        flags,
      }) => {
        const { node } = entry;
        const renderedNode =
          section.key === "psalms" && node.kind === "psalm"
            ? psalmSelection === "suggested"
              ? node
              : {
                  ...node,
                  refs: (node.refs ?? []).filter((r) => r === psalmSelection),
                  passages: (node.passages ?? []).filter(
                    (p) =>
                      (p.ref.startsWith("Psalm") ? p.ref : `Psalm ${p.ref}`) ===
                      psalmSelection,
                  ),
                }
            : node;
        return (
          <>
            {node.kind === "text" &&
            node.choiceGroup === "absolution" &&
            !fullText ? (
              <OfficePicker
                anchor="absolution"
                anchorStyle={styles.controlRow}
                modified={activeAbsolution !== "no-priest"}
              >
                <ChoiceMenu
                  value={activeAbsolution}
                  options={absolutionOptions}
                  label="Absolution"
                  accessibilityLabel="Absolution"
                  fullWidth
                  onChange={setAbsolutionSelection}
                />
              </OfficePicker>
            ) : null}
            <NodeView
              node={renderedNode}
              styles={styles}
              showRubrics={showRubrics}
              showSpeakers={showSpeakers}
              collect={section.key === "collects"}
              collectOptions={collectOptions}
              collectValues={resolvedCollectValues}
              collectModified={collectModified}
              onCollectToggle={(id) => {
                setCollectValues((values) => {
                  const base = values.filter((v) =>
                    collectOptions.some((o) => o.id === v),
                  );
                  const current = base.length > 0 ? base : defaultCollectValues;
                  const next = current.includes(id)
                    ? current.filter((v) => v !== id)
                    : [...current, id];
                  return defaultCollectValues.filter((v) => next.includes(v));
                });
              }}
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
              occasionalModified={occasionalModified}
              canticlePicker={
                node.kind === "canticle" && !fullText
                  ? (() => {
                      const firstSlot =
                        node.slot === "first" || node.slot === 1;
                      return {
                        value: firstSlot ? canticleFirst : canticleSecond,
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
              speakerColWidth={speakerColWidth}
              continuationSpeaker={continuationSpeaker}
              dropCap={flags.dropCap}
              flushTop={flags.flushTop}
              canticleStyle={flags.canticleStyle}
            />
            {node.kind === "section-heading" &&
            node.text === "Confession of Sin" &&
            !fullText ? (
              <OfficePicker
                anchor="confession-length"
                anchorStyle={styles.controlRow}
                modified={confessionLength === "short"}
              >
                <Segmented
                  value={confessionLength}
                  options={[
                    { id: "short", label: "Short" },
                    { id: "long", label: "Long" },
                  ]}
                  accessibilityLabel="Confession length"
                  onChange={(id) =>
                    setConfessionLength(id === "short" ? "short" : "long")
                  }
                />
              </OfficePicker>
            ) : null}
          </>
        );
      },
    },
    reset: resetOffice,
    resetRowStyle: styles.resetRow,
  };

  return <EditionOfficeView doc={doc} adapter={adapter} />;
}
