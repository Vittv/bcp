import type { OfficeDocumentNode } from "../../lib/content/officeDocument";
import { computeSpeakerColWidths } from "../../lib/office/speakerColumns";

type Entry = { node: OfficeDocumentNode; index: number };
type TextNode = Extract<OfficeDocumentNode, { kind: "text" }>;

/**
 * Speaker columns and continuation speakers for one group of nodes. The
 * algorithm is shared; each edition supplies its own speaker labels, any
 * speaker aliasing, and the cases that end a continuation.
 */
export function speakerColumnsForEntries({
  sectionKey,
  entries,
  labelFor,
  normalizeSpeaker = (speaker) => speaker,
  canContinue = () => true,
  speakerLabelWidths,
}: {
  sectionKey: string;
  entries: Entry[];
  labelFor: (speaker: string) => string | undefined;
  normalizeSpeaker?: (speaker: string) => string;
  canContinue?: (node: TextNode, index: number) => boolean;
  speakerLabelWidths: Record<string, number>;
}): {
  speakerColWidths: Map<string, number>;
  continuationSpeakers: Map<string, string>;
} {
  const continuationSpeakers = new Map<string, string>();
  let activeSpeaker: string | undefined;
  const items = entries.map(({ node, index }) => {
    const key = `${sectionKey}-${node.kind}-${index}`;
    if (node.kind === "text" && node.speaker && labelFor(node.speaker)) {
      activeSpeaker = normalizeSpeaker(node.speaker);
      return { key, speaker: activeSpeaker };
    }
    if (
      node.kind === "text" &&
      !node.speaker &&
      activeSpeaker &&
      canContinue(node, index)
    ) {
      continuationSpeakers.set(key, activeSpeaker);
      return { key, continuationOf: activeSpeaker };
    }
    activeSpeaker = undefined;
    return { key };
  });
  const speakerColWidths = computeSpeakerColWidths(
    items,
    (speaker) => labelFor(speaker) ?? speaker,
    speakerLabelWidths,
  );
  for (const key of continuationSpeakers.keys()) {
    if (!speakerColWidths.has(key)) continuationSpeakers.delete(key);
  }
  return { speakerColWidths, continuationSpeakers };
}
