import type { FeastIdentity } from "../../calendar/feastsByTradition";
import type { FeastLiturgy } from "../feast";
import type { CollectPassage } from "../types";
import { normalizeFeastKey } from "../vendor/bcp1662";
import {
  BCP1962_PROPER_COLLECTS,
  getBcp1962ProperCollect,
  getBcp1962ProperPsalms,
  getBcp1962ScriptureProper,
} from "../vendor/bcp1962";

const BCP1962_COLLECTS = BCP1962_PROPER_COLLECTS.collects;

// the collect table uses verbose printed headings, so the printed feast name
// has to be found inside a collect title before an exact lookup works.
function collect1962(name: string) {
  const direct = getBcp1962ProperCollect(name);
  if (direct) return direct;
  const key = normalizeFeastKey(name).replace(/\bst\b/g, "saint");
  const match = BCP1962_COLLECTS.find((c) =>
    normalizeFeastKey(c.name).includes(key),
  );
  return match ? getBcp1962ProperCollect(match.name) : undefined;
}

function observation(feast: FeastIdentity) {
  return (
    feast.observations.find((o) => o.tradition === "acc") ??
    feast.observations[0]
  );
}

function collectPassage(
  collect: { name: string; text: string } | undefined,
): CollectPassage | undefined {
  return collect
    ? {
        rite: "traditional",
        section: "holy-days",
        title: collect.name,
        text: collect.text,
      }
    : undefined;
}

/** 1962 liturgy from the proper psalms, collect and Eucharistic propers. */
export function feastLiturgy(feast: FeastIdentity): FeastLiturgy {
  const obs = observation(feast);
  const printedName = obs?.name ?? feast.name;
  const psalms = getBcp1962ProperPsalms(feast.canonical ?? printedName);
  const proper = getBcp1962ScriptureProper(printedName);
  return {
    psalms: {
      morning: typeof psalms?.mattins === "string" ? [psalms.mattins] : [],
      evening: typeof psalms?.evensong === "string" ? [psalms.evensong] : [],
    },
    readings: {
      morning: [proper?.epistle, proper?.gospel].filter(
        (r): r is string => typeof r === "string",
      ),
      evening: [],
    },
    collect: collectPassage(collect1962(printedName)),
  };
}
