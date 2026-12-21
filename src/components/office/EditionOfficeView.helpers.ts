import type { TextStyle, ViewStyle } from "react-native";
import type {
  OfficeDocumentNode,
  OfficeMenuKey,
} from "../../lib/content/officeDocument";
import type { ControlOption } from "./OfficeControls";

export type OpeningSentence = {
  label: string;
  text: string;
  citation?: string;
};

export type EditionViewConfig = {
  editionLabel: string;
  openingSentences: OpeningSentence[];
  inlineAsterisks: boolean;
  occasionalMulti: boolean;
};

// the IE site keeps the asterisk inline; other books break after it and
// indent the second half, as the Nunc Dimittis renderer does
export function choiceOf(node: OfficeDocumentNode): {
  choiceGroup?: string;
  choiceId?: string;
} {
  if (
    node.kind === "text" ||
    node.kind === "rubric" ||
    node.kind === "placeholder"
  ) {
    return { choiceGroup: node.choiceGroup, choiceId: node.choiceId };
  }
  return {};
}

// one picker anchored in a section rule or a choice anchor.
export type EditionMenu = {
  options: ControlOption[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  segmented?: boolean;
};

export type EditionMenus = Partial<Record<OfficeMenuKey, EditionMenu>>;

// the style keys the shared node renderer reads. every key is optional so one
// edition's sheet can supply its own subset, and the union names each key once.
export type EditionNodeTextStyleKey =
  | "canticleFirstLine"
  | "canticleTitle"
  | "citation"
  | "collectText"
  | "dropCapWebText"
  | "halfVerse"
  | "headingFirst"
  | "headingSpaced"
  | "label"
  | "lessonRef"
  | "lordsPrayerEnd"
  | "lordsPrayerStart"
  | "muted"
  | "occasionalTitle"
  | "placeholder"
  | "psalmSource"
  | "psalmTitle"
  | "readingText"
  | "rubric"
  | "rubricInline"
  | "speaker"
  | "speakerLabelLeft"
  | "speakerTextColText"
  | "text"
  | "textPeople"
  | "verse";

export type EditionNodeViewStyleKey =
  | "block"
  | "controlRow"
  | "canticleBlock"
  | "canticleBlockFirst"
  | "dropCapRest"
  | "dropCapRow"
  | "dropCapWebWrap"
  | "dropCapWebWrapBottom"
  | "lessonBlock"
  | "lessonBlockFirst"
  | "occasionalBlock"
  | "psalmBlock"
  | "psalmBlockFirst"
  | "speakerLabelCol"
  | "speakerRow"
  | "speakerTextCol";

// the drop-cap text component needs these keys on every edition's sheet.
type RequiredDropCapTextKey = "dropCapWebText";
type RequiredDropCapViewKey =
  | "dropCapWebWrap"
  | "dropCapWebWrapBottom"
  | "dropCapRow"
  | "dropCapRest";

export type EditionNodeStyles = Partial<
  Record<EditionNodeTextStyleKey, TextStyle>
> &
  Partial<Record<EditionNodeViewStyleKey, ViewStyle>> &
  Required<
    Pick<Record<EditionNodeTextStyleKey, TextStyle>, RequiredDropCapTextKey>
  > &
  Required<
    Pick<Record<EditionNodeViewStyleKey, ViewStyle>, RequiredDropCapViewKey>
  >;

export const SPEAKER_LABEL: Record<string, string> = {
  minister: "Minister",
  priest: "Minister",
  people: "People",
  all: "All",
  answer: "Answer",
};
