import { Text, View } from "react-native";
import type { OfficeDocumentNode } from "../../lib/content/officeDocument";
import { useThemedStyles } from "../../lib/theme/themedStyles";
import { type MenuSets, SPEAKERS } from "./Bcp1928OfficeView.helpers";
import { bcp1928Styles } from "./Bcp1928OfficeView.styles";
import { useMinheading } from "./contentHeadings";
import { DropCapText } from "./DropCapText";
import { LessonBlock, PsalmBlock } from "./EditionNodeBlocks";
import { isScriptureCitation } from "./EditionOfficeView.helpers";
import { OfficePicker, useControlsHosted } from "./OfficeControlHost";
import type { ControlOption } from "./OfficeControls";
import { ChoiceMenu, MultiChoiceMenu, Segmented } from "./OfficeControls";
import { SectionHeadingRule } from "./SectionHeadingRule";

export function NodeView({
  node,
  showRubrics,
  showSpeakers,
  menus,
  fullText,
  canticlePicker,
  inlineBlock = false,
  dropCap = false,
  flushTop = false,
  speakerColWidth,
  continuationSpeaker,
}: {
  node: OfficeDocumentNode;
  showRubrics: boolean;
  showSpeakers: boolean;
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
  flushTop?: boolean;
  speakerColWidth?: number;
  continuationSpeaker?: string;
}) {
  const styles = useThemedStyles(bcp1928Styles);
  const minheading = useMinheading();
  const hosted = useControlsHosted();
  switch (node.kind) {
    case "heading":
      if (node.rule) {
        return <SectionHeadingRule text={node.text} />;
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
      return (
        <Text
          style={[
            minheading,
            node.spaced && styles.headingSpaced,
            flushTop && styles.headingFirst,
          ]}
        >
          {node.text}
        </Text>
      );
    case "section-heading": {
      const menuKey = node.menu;
      const menu = menuKey ? menus[menuKey] : undefined;
      const withPicker =
        menu !== undefined && menu.options.length > 1 && !fullText;
      return (
        <>
          <SectionHeadingRule text={node.text} />
          {withPicker && menu && menuKey ? (
            // SAFETY: a rule's menu key is one of the shared printed menus
            <OfficePicker anchor={menuKey} modified={menu.modified}>
              {menu.segmented ? (
                <Segmented
                  value={menu.value ?? ""}
                  options={menu.options.map((option) => ({
                    id: option.id,
                    label: option.label,
                  }))}
                  accessibilityLabel={menu.label}
                  onChange={menu.onChange ?? (() => {})}
                />
              ) : menu.multi ? (
                <MultiChoiceMenu
                  values={menu.values ?? []}
                  options={menu.options}
                  label={menu.label}
                  accessibilityLabel={menu.label}
                  onToggle={menu.onToggle ?? (() => {})}
                />
              ) : (
                <ChoiceMenu
                  value={menu.value ?? ""}
                  options={menu.options}
                  label={menu.label}
                  accessibilityLabel={menu.label}
                  onChange={menu.onChange ?? (() => {})}
                />
              )}
            </OfficePicker>
          ) : null}
        </>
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
      return <PsalmBlock node={node} flushTop={flushTop} styles={styles} />;
    case "lesson":
      return (
        <LessonBlock
          node={node}
          showError={showRubrics}
          flushTop={flushTop}
          styles={styles}
        />
      );
    case "canticle": {
      // a printed reference reads beside the title, dimmed like a citation;
      // an instruction stays on its own rubric line
      const citation =
        node.rubric && showRubrics && isScriptureCitation(node.rubric)
          ? node.rubric
          : undefined;
      const title = (
        <>
          {node.title}
          {citation ? (
            <Text style={[styles.rubricInline, { fontWeight: "400" }]}>
              {" "}
              {citation}
            </Text>
          ) : null}
        </>
      );
      return (
        <View
          style={[styles.canticleBlock, flushTop && styles.canticleBlockFirst]}
        >
          {node.rubric && showRubrics && !citation ? (
            <Text style={styles.rubric}>{node.rubric}</Text>
          ) : null}
          {canticlePicker && !fullText ? (
            <>
              <OfficePicker
                anchor={
                  node.slot === "first" || node.slot === 1
                    ? "canticleFirst"
                    : "canticleSecond"
                }
                modified={canticlePicker.value !== "suggested"}
              >
                <ChoiceMenu
                  variant={hosted ? "chip" : "inline"}
                  value={canticlePicker.value}
                  options={canticlePicker.options}
                  label={canticlePicker.label}
                  accessibilityLabel={canticlePicker.label}
                  triggerLabel={hosted ? node.title : title}
                  triggerTextStyle={
                    hosted ? undefined : [minheading, styles.canticleTitle]
                  }
                  onChange={canticlePicker.onChange}
                />
              </OfficePicker>
              {hosted ? (
                <Text style={[minheading, styles.canticleTitle]}>{title}</Text>
              ) : null}
            </>
          ) : (
            <Text style={[minheading, styles.canticleTitle]}>{title}</Text>
          )}
          {(node.text ?? "")
            .split(/\n|(?<=[;.:])\s+(?=[A-Z])/)
            .map((line, i) => (
              <Text
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed liturgical text
                key={i}
                style={[styles.text, i === 0 && styles.canticleFirstLine]}
              >
                {line}
              </Text>
            ))}
        </View>
      );
    }
    case "creed": {
      const text = node.text.replace(/\s*\n\s*/g, " ").trim();
      return (
        <View style={[styles.lessonBlock, flushTop && styles.lessonBlockFirst]}>
          <Text style={[minheading, { marginTop: 0 }]}>{node.title}</Text>
          {node.rubric && showRubrics ? (
            <Text style={styles.rubric}>{node.rubric}</Text>
          ) : null}
          <DropCapText text={text} styles={styles} textStyle={styles.text} />
        </View>
      );
    }
    case "occasional":
      return (
        <View style={[styles.lessonBlock, flushTop && styles.lessonBlockFirst]}>
          <Text style={[minheading, flushTop && { marginTop: 0 }]}>
            {node.title}
          </Text>
          <DropCapText
            text={node.text}
            styles={styles}
            textStyle={styles.text}
          />
        </View>
      );
  }
}
