import type { FeastIdentity } from "../../calendar/feastsByTradition";
import { feastLiturgy as feast1662 } from "../bcp1662";
import type { FeastLiturgy } from "../feast";
import { getBcp1662ieProperCollect } from "../vendor/bcp1662ie";

/**
 * the International Edition reuses the 1662 appointments and psalms; only the
 * collect text differs, printed from its own table.
 */
export function feastLiturgy(feast: FeastIdentity): FeastLiturgy {
  return feast1662(feast, getBcp1662ieProperCollect);
}
