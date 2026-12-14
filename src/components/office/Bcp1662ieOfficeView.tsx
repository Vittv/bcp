import { officeDocument } from "../../lib/content/bcp1662";
import {
  BCP1662IE_OFFICES,
  type Bcp1662ieComposedOffice,
} from "../../lib/content/bcp1662ie";
import { Bcp1662OfficeView } from "./Bcp1662OfficeView";
import type { EditionViewConfig } from "./EditionOfficeView.helpers";
import { OFFICE_EDITION_LABELS } from "./OfficeHeader";

const BCP1662IE_CONFIG: EditionViewConfig = {
  editionLabel: OFFICE_EDITION_LABELS["1662ie"],
  openingSentences: BCP1662IE_OFFICES.common.openingSentences ?? [],
  inlineAsterisks: true,
  occasionalMulti: true,
};

// the IE document shares the 1662 node model, so the renderer differs only
// by tradition config
export function Bcp1662ieOfficeView({
  doc,
  showRubrics = true,
  showSpeakers = true,
  fullText = false,
}: {
  doc: Bcp1662ieComposedOffice;
  showRubrics?: boolean;
  showSpeakers?: boolean;
  fullText?: boolean;
}) {
  return (
    <Bcp1662OfficeView
      doc={officeDocument(doc)}
      showRubrics={showRubrics}
      showSpeakers={showSpeakers}
      fullText={fullText}
      config={BCP1662IE_CONFIG}
    />
  );
}
