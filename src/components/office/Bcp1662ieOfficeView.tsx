import type { Bcp1662ieComposedOffice } from "../../lib/content/bcp1662ie";
import { BCP1662IE_OFFICES } from "../../lib/content/vendor/bcp1662ie";
import { Bcp1662OfficeView } from "./Bcp1662OfficeView";
import { OFFICE_EDITION_LABELS } from "./OfficeHeader";

// the IE document shares the 1662 node model, so the renderer differs only
// in its label and the sentences that drive the opening picker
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
      doc={doc}
      showRubrics={showRubrics}
      showSpeakers={showSpeakers}
      fullText={fullText}
      editionLabel={OFFICE_EDITION_LABELS["1662ie"]}
      openingSentences={BCP1662IE_OFFICES.common.openingSentences ?? []}
      inlineAsterisks
      occasionalMulti
    />
  );
}
