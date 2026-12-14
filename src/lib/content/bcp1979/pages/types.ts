import type { OfficePage as BaseOfficePage } from "../../officePage";
import type { OfficeId } from "../../types";

/** one 1979 office page: its id and the label the picker shows. */
export type OfficePage = BaseOfficePage<OfficeId>;
