import type {
  Bcp1662ComposedOffice,
  Bcp1662OfficeNode,
} from "../../lib/content/bcp1662";

export type OfficeDocument = Omit<Bcp1662ComposedOffice, "edition"> & {
  edition: string;
};
export type OpeningSentence = {
  label: string;
  text: string;
  citation?: string;
};

export type Bcp1662TraditionConfig = {
  editionLabel: string;
  openingSentences: OpeningSentence[];
  inlineAsterisks: boolean;
  occasionalMulti: boolean;
};

// the IE site keeps the asterisk inline; other books break after it and
// indent the second half, as the Nunc Dimittis renderer does
export function choiceOf(node: Bcp1662OfficeNode): {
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

export const SPEAKER_LABEL: Record<string, string> = {
  minister: "Minister",
  priest: "Minister",
  people: "People",
  all: "All",
  answer: "Answer",
};
