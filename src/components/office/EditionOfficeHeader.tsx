import type { StyleProp, TextStyle } from "react-native";
import type { EditionOfficeDocument } from "../../lib/content/officeDocument";
import { OfficeHeader } from "./OfficeHeader";
import { SpeakerMeasure } from "./SpeakerLayout";

/** the page header every edition office opens with: speaker widths, then the
 * office name, date, proper title and edition label. */
export function EditionOfficeHeader({
  doc,
  editionLabel,
  speakerLabels,
  speakerStyle,
  showSpeakers,
  showLectionaryChip,
  onSpeakerWidth,
}: {
  doc: EditionOfficeDocument;
  editionLabel: string;
  speakerLabels: Record<string, string>;
  speakerStyle: StyleProp<TextStyle>;
  showSpeakers: boolean;
  showLectionaryChip: boolean;
  onSpeakerWidth: (speaker: string, width: number) => void;
}) {
  return (
    <>
      {showSpeakers ? (
        <SpeakerMeasure
          labels={Object.entries(speakerLabels).map(([speaker, label]) => ({
            speaker,
            label,
          }))}
          style={speakerStyle}
          onWidth={onSpeakerWidth}
        />
      ) : null}
      <OfficeHeader
        officeName={doc.officeName}
        date={doc.date}
        title={doc.title}
        editionLabel={editionLabel}
        titleBelowEdition
        showLectionaryChip={showLectionaryChip}
      />
    </>
  );
}
