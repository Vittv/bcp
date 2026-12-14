import type { OfficePage as BaseOfficePage } from "../../officePage";
import type { Bcp1962Office } from "../../vendor/bcp1962";

/**
 * one printed 1962 daily office page: its name plus the few choices that
 * differ from its sibling. The page file declares, the shared builder composes.
 */
export type OfficePage = BaseOfficePage<Bcp1962Office> & {
  /** morning prints the Venite as the invitatory. */
  venite?: boolean;
  /** which state-prayers rubric closes the office. */
  stateRubric?: "morning" | "evening";
};
