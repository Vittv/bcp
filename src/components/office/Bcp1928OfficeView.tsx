/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion -- react-native-web requires web-only CSS props not in RN style types */
import { useState } from "react";
import { Text, View } from "react-native";
import type {
  EditionOfficeDocument,
  EditionOfficeSection,
  OfficeDocumentNode,
} from "../../lib/content/officeDocument";
import {
  confessionExhortationIndex,
  flushableBlockIndex,
  groupOfficeEntries,
  lastHeaderKeyOf,
} from "../../lib/office/officeSections";
import { scrollOfficeToTop } from "../../lib/office/scroll";
import type { LessonSlot } from "../../lib/office/types";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { NodeView } from "./Bcp1928Nodes";
import {
  CHOICE_LABELS,
  type ChoiceNode,
  type CreedNode,
  lessonKind,
  type MenuSets,
  type OccasionalNode,
  SPEAKERS,
} from "./Bcp1928OfficeView.helpers";
import { bcp1928Styles } from "./Bcp1928OfficeView.styles";
import { useMinheading } from "./contentHeadings";
import { EditionOfficeHeader } from "./EditionOfficeHeader";
import { MentionedText } from "./MentionedText";
import { OFFICE_RESET_TOKEN, OfficePicker } from "./OfficeControlHost";
import {
  ChoiceMenu,
  ControlChip,
  type ControlOption,
  MultiChoiceMenu,
  Segmented,
} from "./OfficeControls";
import { OFFICE_EDITION_LABELS } from "./OfficeHeader";
import { type OfficeNodeFlags, OfficeSectionList } from "./OfficeSectionList";
import { ReadingsControl } from "./OfficeView.controls";
import { allPsalmsLabel, truncate } from "./OfficeView.shared";
import { isSelectedChoice } from "./officeChoice";
import { sectionDomId } from "./rail/railEntries";
import { ScriptureText } from "./ScriptureText";
import { SectionHeadingRule } from "./SectionHeadingRule";

export function Bcp1928OfficeView({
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
  const styles = useThemedStyles(bcp1928Styles);
  const minheading = useMinheading();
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
  const [confessionLength, setConfessionLength] = useState<"short" | "long">(
    "long",
  );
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
    setCollectValues(defaultCollectValues);
    setPrayerOptionValues(defaultPrayerOptionValues);
    setConfessionLength("long");
  };
  const psalmControls = doc.controls?.psalm?.options ?? [];
  const psalmRefs = psalmControls.map((option) => option.id);
  const psalmOptions: ControlOption[] = [
    {
      id: "suggested",
      label: allPsalmsLabel(psalmRefs.length),
      group: "Suggested",
    },
    ...psalmControls,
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
      : (choiceSelections[group] ??
        choicesFor(group).find((n) => n.suggested)?.choiceId ??
        choicesFor(group)[0]?.choiceId ??
        "");
  const familyCollectOptions: ControlOption[] =
    doc.controls?.["family-collect"]?.options ?? [];
  const middayPrayerOptions: ControlOption[] =
    doc.controls?.["midday-prayer"]?.options ?? [];

  // the collect menu toggles the day's collects (day/holy day/2nd/3rd)
  const collectOptions: ControlOption[] = doc.sections
    .flatMap((s) => s.nodes)
    .flatMap((n) => {
      if (n.kind !== "text" || n.choiceGroup !== "collect" || !n.choiceId)
        return [];
      return [
        {
          id: n.choiceId,
          label: n.choiceLabel ?? n.choiceHeading ?? n.choiceId,
        },
      ];
    });
  const defaultCollectValues = collectOptions.map((o) => o.id);
  const [collectValues, setCollectValues] =
    useState<string[]>(defaultCollectValues);
  const resolvedCollectValues =
    collectValues.length > 0 ? collectValues : defaultCollectValues;

  // optional closing prayers (e.g. 1928 prayers before thanksgiving/chrysostom)
  const prayerOptionOptions: ControlOption[] = doc.sections
    .filter((s) => s.key === "closing")
    .flatMap((s) => s.nodes)
    .flatMap((n) => {
      if (n.kind !== "text" || n.choiceGroup !== "prayer-option" || !n.choiceId)
        return [];
      return [
        {
          id: n.choiceId,
          label: n.choiceLabel ?? n.choiceHeading ?? n.choiceId,
        },
      ];
    });
  const defaultPrayerOptionValues =
    prayerOptionOptions.length > 0 ? [prayerOptionOptions[0].id] : [];
  const [prayerOptionValues, setPrayerOptionValues] = useState<string[]>(
    defaultPrayerOptionValues,
  );
  const resolvedPrayerOptionValues =
    prayerOptionValues.length > 0
      ? prayerOptionValues
      : defaultPrayerOptionValues;

  const creedNodes =
    doc.sections
      .find((s) => s.key === "creed")
      ?.nodes.filter((n): n is CreedNode => n.kind === "creed") ?? [];
  const creedSuggested = creedNodes.find((n) => n.suggested)?.id ?? "apostles";
  const creedId = creedOverride ?? creedSuggested;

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
  const prayerOptions: ControlOption[] = doc.controls?.prayer?.options ?? [];
  const prayerControlId =
    (prayerSelection !== "none" ? prayerSelection : null) ??
    closingNodes.find(
      (n): n is OccasionalNode =>
        n.kind === "occasional" && n.id === "chrysostom",
    )?.id;

  // the book offers one of the sovereign's prayers; the rest stay in the
  // document so full text can print them all
  const missionOptions: ControlOption[] = doc.controls?.mission?.options ?? [];
  const storedMission = choiceSelections.mission;
  const missionSelection =
    missionOptions.find((o) => o.id === storedMission)?.id ??
    missionOptions[0]?.id ??
    "";
  const setMissionSelection = (id: string) =>
    setChoiceSelections((prev) => ({ ...prev, mission: id }));

  // compline's printed menus live in their section rules
  const readingOptions: ControlOption[] = doc.controls?.reading?.options ?? [];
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
      values: resolvedCollectValues,
      onToggle: (id: string) => {
        setCollectValues((values) => {
          const current = values.length > 0 ? values : defaultCollectValues;
          const next = current.includes(id)
            ? current.filter((v) => v !== id)
            : [...current, id];
          return defaultCollectValues.filter((v) => next.includes(v));
        });
      },
      label: "Collects",
      modified:
        resolvedCollectValues.length !== defaultCollectValues.length ||
        defaultCollectValues.some((id) => !resolvedCollectValues.includes(id)),
      multi: true,
    },
    "prayer-option": {
      options: prayerOptionOptions,
      values: resolvedPrayerOptionValues,
      onToggle: (id: string) => {
        setPrayerOptionValues((values) => {
          const current =
            values.length > 0 ? values : defaultPrayerOptionValues;
          const next = current.includes(id)
            ? current.filter((v) => v !== id)
            : [...current, id];
          return next.length > 0 ? next : current;
        });
      },
      label: "Prayers and Thanksgivings",
      modified:
        resolvedPrayerOptionValues.length !==
          defaultPrayerOptionValues.length ||
        defaultPrayerOptionValues.some(
          (id) => !resolvedPrayerOptionValues.includes(id),
        ),
      multi: true,
    },
    mission: {
      options: missionOptions,
      value: missionSelection,
      onChange: setMissionSelection,
      label: "Prayers for Mission",
      modified: storedMission !== undefined,
    },
    psalm: {
      options: psalmOptions,
      value: psalmSelection,
      onChange: setPsalmSelection,
      label: "Psalms",
      modified: psalmSelection !== "suggested",
    },
    reading: {
      options: readingOptions,
      value: readingSelection,
      onChange: setReadingSelection,
      label: "The Reading",
      modified: choiceSelections["compline-reading"] !== undefined,
    },
  };

  const openingOptions: ControlOption[] = (
    doc.controls?.opening?.options ?? []
  ).map((option) => ({
    ...option,
    label: truncate(option.label, option.id === "suggested" ? 52 : 64),
  }));

  const canticleOptions = (slot: "first" | "second") =>
    (slot === "first"
      ? doc.controls?.canticleFirst
      : doc.controls?.canticleSecond
    )?.options ?? [];
  type Entry = { node: OfficeDocumentNode; index: number };
  const canticleSlotOf = (node: OfficeDocumentNode): "first" | "second" =>
    node.kind === "canticle" && (node.slot === "first" || node.slot === 1)
      ? "first"
      : "second";
  const visibleNodes = (section: EditionOfficeSection): Entry[] => {
    const hiddenConfession =
      confessionLength === "short"
        ? confessionExhortationIndex(section.nodes)
        : undefined;
    const filtered = section.nodes
      .map((node, index) => ({ node, index }))
      .filter(({ node, index }) => {
        if (index === hiddenConfession) return false;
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
        // SAFETY: 1928 family-prayer nodes may carry a form marker for long/short toggle.
        const familyForm = (node as { familyForm?: "long" | "short" })
          .familyForm;
        if (
          familyForm &&
          familyForm !== (choiceSelections["family-form"] ?? "long")
        ) {
          return false;
        }
        // SAFETY: choice metadata may be attached to text/rubric/heading nodes for 1928 toggles.
        const choice: { choiceGroup?: string; choiceId?: string } =
          node.kind === "text" ||
          node.kind === "rubric" ||
          node.kind === "heading" ||
          node.kind === "section-heading"
            ? (node as { choiceGroup?: string; choiceId?: string })
            : {};
        if (
          choice.choiceGroup === "midday-prayer" &&
          !isSelectedChoice(choice, () => middayPrayer)
        ) {
          return false;
        }
        if (choice.choiceGroup === "prayer") {
          return isSelectedChoice(choice, () => addedPrayerSelection);
        }
        if (choice.choiceGroup === "collect") {
          const id = choice.choiceId;
          if (!id) return true;
          return resolvedCollectValues.includes(id);
        }
        if (choice.choiceGroup === "prayer-option") {
          const id = choice.choiceId;
          if (!id) return true;
          return resolvedPrayerOptionValues.includes(id);
        }
        if (
          choice.choiceGroup !== undefined &&
          choice.choiceGroup !== "midday-prayer" &&
          choice.choiceGroup !== "collect" &&
          choice.choiceGroup !== "prayer-option" &&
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
  const lastHeaderKey = lastHeaderKeyOf(doc.sections, visibleNodes, isRule);

  return (
    <View>
      <EditionOfficeHeader
        doc={doc}
        editionLabel={OFFICE_EDITION_LABELS[doc.edition]}
        speakerLabels={SPEAKERS}
        speakerStyle={styles.speaker}
        showSpeakers={showSpeakers}
        onSpeakerWidth={(speaker, width) =>
          setSpeakerLabelWidths((prev) =>
            prev[speaker] === width ? prev : { ...prev, [speaker]: width },
          )
        }
      />
      <OfficeSectionList
        sections={doc.sections}
        visibleNodes={visibleNodes}
        isRule={isRule}
        lastHeaderKey={lastHeaderKey}
        sectionId={sectionDomId}
        styles={{
          section: styles.section,
          beforeSectionHeading: styles.beforeSectionHeading,
        }}
        showSpeakers={showSpeakers}
        speakerLabels={SPEAKERS}
        canContinue={(node, entry, sectionFlags) =>
          !node.dropCap &&
          !sectionFlags.get(entry.index)?.dropCap &&
          node.seasonLabel !== "Anthem." &&
          !/^the almighty and (most )?merciful lord\b/i.test(
            node.text.trim(),
          ) &&
          !/^the grace of our lord jesus christ\b/i.test(node.text.trim())
        }
        speakerLabelWidths={speakerLabelWidths}
        sectionFlagsFor={(section, entries) => {
          const dropCapKeys = new Set<number>();
          const isDropCapText = (node: OfficeDocumentNode) =>
            node.kind === "text" &&
            node.dropCap !== false &&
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
          const groups = groupOfficeEntries(section.key, entries, isRule);
          for (const group of groups) {
            let armed = true;
            for (const e of group.entries) {
              const node = e.node;
              if (node.kind === "text" && node.dropCap) {
                dropCapKeys.add(e.index);
                continue;
              }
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
              node.kind === "creed" ||
              node.kind === "occasional",
          );
          for (const { index } of entries) {
            flags.set(index, {
              dropCap: dropCapKeys.has(index),
              flushTop: index === firstBlock,
            });
          }
          return flags;
        }}
        renderSectionHeading={(section) => (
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
                      options={psalmOptions}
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
                    <ReadingsControl
                      choices={{ lessonSlots: readingSlots }}
                      value={lessonSelection}
                      onChange={setLessonSelection}
                    />
                  </OfficePicker>
                ) : section.key === "creed" && creedNodes.length > 1 ? (
                  <OfficePicker
                    anchor="creed"
                    modified={creedOverride !== null}
                  >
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
                  </OfficePicker>
                ) : null}
              </>
            ) : null}
            {section.key === "opening" && openingOptions.length > 1 ? (
              <OfficePicker
                anchor="opening"
                anchorStyle={styles.controlRow}
                modified={openingSelection !== "suggested"}
              >
                <ChoiceMenu
                  value={openingSelection}
                  options={openingOptions}
                  label="Opening Sentence"
                  accessibilityLabel="Opening Sentence"
                  fullWidth
                  onChange={setOpeningSelection}
                />
              </OfficePicker>
            ) : null}
            {section.key === "prayers" &&
            section.nodes.some((n) => {
              // SAFETY: 1928 family-prayer form marker is attached by familyPrayer composer.
              return (n as { familyForm?: string }).familyForm;
            }) ? (
              <OfficePicker
                anchor="family-form"
                anchorStyle={styles.controlRow}
                modified={
                  (choiceSelections["family-form"] ?? "long") !== "long"
                }
              >
                <Segmented
                  value={choiceSelections["family-form"] ?? "long"}
                  options={[
                    { id: "long", label: "Long" },
                    { id: "short", label: "Short" },
                  ]}
                  accessibilityLabel="Family prayer form"
                  onChange={(id) =>
                    setChoiceSelections((prev) => ({
                      ...prev,
                      "family-form": id,
                    }))
                  }
                />
              </OfficePicker>
            ) : null}
            {section.key === "closing" && prayerOptionOptions.length > 0 ? (
              <OfficePicker
                anchor="closing-prayers"
                anchorStyle={styles.controlRow}
                modified={
                  resolvedPrayerOptionValues.length !==
                    defaultPrayerOptionValues.length ||
                  defaultPrayerOptionValues.some(
                    (id) => !resolvedPrayerOptionValues.includes(id),
                  )
                }
              >
                <MultiChoiceMenu
                  values={resolvedPrayerOptionValues}
                  options={prayerOptionOptions}
                  label="Prayers"
                  accessibilityLabel="Prayers"
                  fullWidth
                  onToggle={(id: string) => {
                    setPrayerOptionValues((values) => {
                      const current =
                        values.length > 0 ? values : defaultPrayerOptionValues;
                      const next = current.includes(id)
                        ? current.filter((v) => v !== id)
                        : [...current, id];
                      return next.length > 0 ? next : current;
                    });
                  }}
                />
              </OfficePicker>
            ) : null}
          </>
        )}
        renderNode={({
          section,
          entry,
          speakerColWidth,
          continuationSpeaker,
          flags,
        }) => {
          const { node } = entry;
          return (
            <>
              {node.kind === "text" &&
              node.choiceGroup === "family-collect" &&
              node.choiceId === familyCollect &&
              familyCollect !== "none" ? (
                <Text style={minheading}>{node.choiceLabel}</Text>
              ) : null}
              {node.kind === "text" &&
              node.choiceGroup === "midday-prayer" &&
              node.choiceId === middayPrayer &&
              middayPrayer !== "none" ? (
                <Text style={minheading}>{node.choiceLabel}</Text>
              ) : null}
              {node.kind === "text" &&
              node.choiceGroup !== undefined &&
              node.choiceGroup !== "collect" &&
              node.choiceGroup !== "compline-reading" &&
              node.choiceGroup !== "family-collect" &&
              node.choiceGroup !== "family-form" &&
              node.choiceGroup !== "prayer" &&
              node.choiceGroup !== "midday-prayer" &&
              node.choiceGroup !== "prayer-option" ? (
                <>
                  <OfficePicker
                    anchor={node.choiceGroup}
                    anchorStyle={styles.controlRow}
                    modified={choiceSelections[node.choiceGroup] !== undefined}
                  >
                    <ChoiceMenu
                      value={choiceValue(node.choiceGroup)}
                      options={choicesFor(node.choiceGroup).map((n) => ({
                        id: n.choiceId,
                        label: n.choiceLabel,
                        group: "Options",
                      }))}
                      label={CHOICE_LABELS[node.choiceGroup] ?? "Options"}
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
                  </OfficePicker>
                  {node.choiceGroup !== "compline-reading" &&
                  (node.choiceHeading ?? node.choiceLabel) ? (
                    <Text style={minheading}>
                      {node.choiceHeading ?? node.choiceLabel}
                    </Text>
                  ) : null}
                </>
              ) : null}
              {section.key === "closing" &&
              node.kind === "occasional" &&
              node.id === prayerControlId ? (
                <OfficePicker
                  anchor="prayer"
                  anchorStyle={styles.controlRow}
                  modified={prayerSelection !== "general-thanksgiving"}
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
              {node.kind === "text" &&
              (node.choiceGroup === "collect" ||
                node.choiceGroup === "prayer-option") &&
              node.choiceHeading ? (
                <Text style={[minheading, styles.headingSpaced]}>
                  {node.choiceHeading}
                </Text>
              ) : null}
              {node.kind === "text" &&
              node.choiceGroup === "collect" &&
              node.choiceRubric ? (
                <Text style={styles.rubric}>
                  <MentionedText
                    text={node.choiceRubric}
                    slug={node.choiceRubricSlug}
                    collect={true}
                  />
                </Text>
              ) : null}
              {node.kind === "text" &&
              node.choiceGroup === "compline-reading" ? (
                <ScriptureText text={node.text} citation={node.choiceLabel} />
              ) : (
                <NodeView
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
                  menus={menus}
                  fullText={fullText}
                  dropCap={flags.dropCap}
                  flushTop={flags.flushTop}
                  speakerColWidth={speakerColWidth}
                  continuationSpeaker={continuationSpeaker}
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
                          options: canticleOptions(canticleSlotOf(node)),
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
              {node.kind === "rubric" &&
              node.choiceAnchorFor === "family-collect" ? (
                <OfficePicker
                  anchor={node.choiceAnchorFor}
                  anchorStyle={styles.controlRow}
                  modified={familyCollect !== familyCollectDefault}
                >
                  <ChoiceMenu
                    value={familyCollect}
                    options={familyCollectOptions}
                    label="Collect"
                    accessibilityLabel="Collect"
                    fullWidth
                    onChange={setFamilyCollect}
                  />
                </OfficePicker>
              ) : null}
              {node.kind === "rubric" &&
              node.choiceAnchorFor === "midday-prayer" ? (
                <OfficePicker
                  anchor={node.choiceAnchorFor}
                  anchorStyle={styles.controlRow}
                  modified={middayPrayer !== "none"}
                >
                  <ChoiceMenu
                    value={middayPrayer}
                    options={middayPrayerOptions}
                    label="Additional Prayers"
                    accessibilityLabel="Additional Prayers"
                    fullWidth
                    onChange={setMiddayPrayer}
                  />
                </OfficePicker>
              ) : null}
              {node.kind === "rubric" &&
              node.choiceAnchorFor === "additional-prayer" ? (
                <OfficePicker
                  anchor="prayer"
                  anchorStyle={styles.controlRow}
                  modified={choiceSelections.prayer !== undefined}
                >
                  <ChoiceMenu
                    value={addedPrayerSelection}
                    options={addedPrayerOptions}
                    label="Additional Prayers"
                    accessibilityLabel="Additional Prayers"
                    fullWidth
                    onChange={setAddedPrayerSelection}
                  />
                </OfficePicker>
              ) : null}
            </>
          );
        }}
      />
      <OfficePicker anchor={OFFICE_RESET_TOKEN} anchorStyle={styles.resetRow}>
        <ControlChip
          label="Reset this office"
          tooltip="Resets all pickers to default"
          accessibilityLabel="Reset this office"
          onPress={() => {
            resetOffice();
            scrollOfficeToTop();
          }}
        />
      </OfficePicker>
    </View>
  );
}
