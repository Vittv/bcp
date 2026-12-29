import type { ScriptureSettings } from "../bible";
import {
  DEFAULT_SCRIPTURE_SETTINGS,
  type LessonPair,
  parseCitationToLessonRef,
  type ResolvedLessonPassage,
  resolveLessonPassages as resolveLessonPassagesGeneric,
} from "../lessonPassages";
import { expandBcp1962End, normalizeBcp1962Citation } from "../vendor/bcp1962";

const BCP1962_OPTS = {
  normalizeCitation: normalizeBcp1962Citation,
  expandEnd: expandBcp1962End,
} as const;

export const DEFAULT_BCP1962_SCRIPTURE_SETTINGS: ScriptureSettings =
  DEFAULT_SCRIPTURE_SETTINGS;

export function parseBcp1962LessonRef(ref: string) {
  return parseCitationToLessonRef(normalizeBcp1962Citation(ref));
}

export async function resolveBcp1962LessonPassages(
  lesson: LessonPair | string | undefined,
  settings: ScriptureSettings = DEFAULT_BCP1962_SCRIPTURE_SETTINGS,
): Promise<ResolvedLessonPassage[]> {
  return resolveLessonPassagesGeneric(lesson, settings, BCP1962_OPTS);
}
