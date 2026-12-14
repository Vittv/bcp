import type { OfficePage as BaseOfficePage } from "../../officePage";
import type { Bcp1662Office } from "../../vendor/bcp1662";

/**
 * one printed 1662 daily office page: its name plus the choices that differ
 * from its sibling. The page file declares, the shared builder composes.
 */
export type OfficePage = BaseOfficePage<Bcp1662Office> & {
  /** morning prints the invitatory and the Easter anthems. */
  invitatory?: boolean;
  /** morning prefers the Benedicite after the first lesson in its seasons. */
  benedicitePreference?: boolean;
  /** morning may use the Athanasian Creed on its appointed days. */
  athanasianCreed?: boolean;
  /** which state-prayers rubric closes the office. */
  stateRubric?: "morning" | "evening";
};
