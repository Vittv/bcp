import { Text, View } from "react-native";
import type { Bcp1962OfficeNode } from "../../lib/content/bcp1962";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { type MenuSets, SPEAKERS } from "./Bcp1962OfficeView.helpers";
import { bcp1962Styles } from "./Bcp1962OfficeView.styles";
import { useSectionHeading, useSubheading } from "./contentHeadings";
import { DropCapText } from "./DropCapText";
import type { ControlOption } from "./OfficeControls";
import { ChoiceMenu, MenuAnchor, Segmented } from "./OfficeControls";
import { PsalmText } from "./PsalmText";
import { ScriptureView } from "./ScriptureView";
import { StickyHeading } from "./StickyHeading";

export function NodeView({
  node,
  showRubrics,
  showSpeakers,
  sticky = false,
  menus,
  fullText,
  canticlePicker,
  inlineBlock = false,
  dropCap = false,
  speakerColWidth,
  continuationSpeaker,
}: {
  node: Bcp1962OfficeNode;
  showRubrics: boolean;
  showSpeakers: boolean;
  sticky?: boolean;
  menus: MenuSets;
  fullText: boolean;
  canticlePicker?: {
    value: string;
    options: ControlOption[];
    label: string;
    onChange: (id: string) => void;
  } | null;
  inlineBlock?: boolean;
  dropCap?: boolean;
  speakerColWidth?: number;
  continuationSpeaker?: string;
}) {
  const styles = useThemedStyles(bcp1962Styles);
  const sectionHeading = useSectionHeading();
  const subheading = useSubheading();
  switch (node.kind) {
    case "heading":
      if (node.rule) {
        return (
          <StickyHeading sticky={sticky}>
            <Text style={sectionHeading}>{node.text}</Text>
          </StickyHeading>
        );
      }
      if (node.scripture) {
        return (
          <Text style={styles.verse}>
            {node.text}
            {node.citation ? (
              <Text style={styles.rubricInline}> {node.citation}</Text>
            ) : null}
          </Text>
        );
      }
      return <Text style={subheading}>{node.text}</Text>;
    case "section-heading": {
      const menu = node.menu ? menus[node.menu] : undefined;
      const withPicker =
        menu !== undefined && menu.options.length > 1 && !fullText;
      return (
        <StickyHeading sticky={sticky} withControl={withPicker}>
          {withPicker && menu ? (
            menu.segmented ? (
              <View>
                <Text style={sectionHeading}>{node.text}</Text>
                <MenuAnchor style={styles.segmentedRow}>
                  <Segmented
                    value={menu.value}
                    options={menu.options.map((option) => ({
                      id: option.id,
                      label: option.label,
                    }))}
                    accessibilityLabel={menu.label}
                    onChange={menu.onChange}
                  />
                </MenuAnchor>
              </View>
            ) : (
              <MenuAnchor style={styles.headingRow}>
                <Text style={[sectionHeading, styles.headingText]}>
                  {node.text}
                </Text>
                <ChoiceMenu
                  value={menu.value}
                  options={menu.options}
                  label={menu.label}
                  accessibilityLabel={menu.label}
                  onChange={menu.onChange}
                />
              </MenuAnchor>
            )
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
      const speakerLabel =
        showSpeakers && node.speaker ? (SPEAKERS[node.speaker] ?? null) : null;
      const continuation =
        showSpeakers && !node.speaker ? continuationSpeaker : undefined;
      const isLordsPrayer = /^our father\b/i.test(node.text.trimStart());
      const body =
        ((inlineBlock || node.collect) && !speakerLabel && !continuation) ||
        isLordsPrayer
          ? node.text.replace(/\s*\n\s*/g, " ").trim()
          : node.text;
      const lordsPrayerDropCap = !!node.lordsPrayer && !!node.lordsPrayerFirst;
      const isPeople =
        node.speaker === "people" ||
        node.speaker === "all" ||
        continuation === "people" ||
        continuation === "all";
      if (
        (node.collect || dropCap || lordsPrayerDropCap) &&
        !speakerLabel &&
        !continuation &&
        !node.seasonLabel &&
        (!node.lordsPrayer || lordsPrayerDropCap)
      ) {
        return (
          <View>
            <DropCapText
              text={body}
              styles={styles}
              textStyle={[styles.text, styles.collectText]}
            />
            {node.citation ? (
              <Text style={styles.rubricInline}> {node.citation}</Text>
            ) : null}
          </View>
        );
      }
      const textStyle = [
        styles.text,
        node.collect && styles.collectText,
        node.choiceGroup === "compline-reading" && styles.readingText,
        node.lordsPrayerFirst && styles.lordsPrayerStart,
        node.lordsPrayerLast && styles.lordsPrayerEnd,
        isPeople && styles.textPeople,
      ];
      const inner = (
        <>
          {node.seasonLabel ? (
            <Text style={styles.rubricInline}>{node.seasonLabel} </Text>
          ) : null}
          {body}
          {node.citation ? (
            <Text style={styles.rubricInline}> {node.citation}</Text>
          ) : null}
        </>
      );
      if (
        showSpeakers &&
        speakerColWidth !== undefined &&
        (speakerLabel || continuation)
      ) {
        return (
          <View style={styles.speakerRow}>
            <View style={[styles.speakerLabelCol, { width: speakerColWidth }]}>
              {speakerLabel ? (
                <Text style={[styles.speaker, styles.speakerLabelLeft]}>
                  {speakerLabel}
                </Text>
              ) : null}
            </View>
            <View style={styles.speakerTextCol}>
              <Text style={[...textStyle, styles.speakerTextColText]}>
                {inner}
              </Text>
            </View>
          </View>
        );
      }
      return (
        <Text style={textStyle}>
          {speakerLabel ? (
            <Text style={styles.speaker}>{speakerLabel} </Text>
          ) : null}
          {inner}
        </Text>
      );
    }
    case "psalm":
      return (
        <View style={styles.block}>
          {node.passages.length > 0 ? (
            node.passages.map(({ ref, passage }) => (
              <View key={ref} style={styles.psalmBlock}>
                <Text style={styles.psalmTitle}>
                  {ref.startsWith("Psalm") ? ref : `Psalm ${ref}`}
                </Text>
                <PsalmText passage={passage} />
              </View>
            ))
          ) : (
            <Text style={styles.label}>{node.refs.join(", ")}</Text>
          )}
        </View>
      );
    case "lesson":
      return (
        <View style={styles.lessonBlock}>
          <Text style={styles.lessonRef}>
            <Text style={styles.accent}>{node.label}: </Text>
            {node.ref ?? node.normalized ?? "Lesson"}
          </Text>
          {node.error && showRubrics ? (
            <Text style={styles.rubric}>{node.error}</Text>
          ) : null}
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
    case "canticle":
      return (
        <View style={[styles.lessonBlock, { marginTop: 8 }]}>
          {node.rubric && showRubrics ? (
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
          {node.text.split(/\n|(?<=[;.:])\s+(?=[A-Z])/).map((line, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
            <Text key={i} style={styles.text}>
              {line}
            </Text>
          ))}
        </View>
      );
    case "creed": {
      const text = node.text.replace(/\s*\n\s*/g, " ").trim();
      return (
        <View style={styles.lessonBlock}>
          {node.rubric && showRubrics ? (
            <Text style={styles.rubric}>{node.rubric}</Text>
          ) : null}
          <DropCapText text={text} styles={styles} textStyle={styles.text} />
        </View>
      );
    }
    case "occasional":
      return (
        <View style={styles.lessonBlock}>
          <Text style={subheading}>{node.title}</Text>
          <DropCapText
            text={node.text}
            styles={styles}
            textStyle={styles.text}
          />
        </View>
      );
  }
}
