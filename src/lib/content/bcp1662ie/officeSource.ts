import type { OfficeLectionarySource } from "../../office/lectionarySource";
import { officeSource as source1662 } from "../bcp1662/officeSource";

/** the IE prints the same appointments as 1662 under its own label. */
export const officeSource: OfficeLectionarySource = {
  ...source1662,
  label: "1662 IE",
};
