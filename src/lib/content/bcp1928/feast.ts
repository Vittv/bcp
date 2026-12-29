import type { FeastIdentity } from "../../calendar/feastsByTradition";
import { emptyLiturgy, type FeastLiturgy } from "../feast";

/** 1928 feast propers are not vendored yet. */
export function feastLiturgy(_feast: FeastIdentity): FeastLiturgy {
  return emptyLiturgy();
}
