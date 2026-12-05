import type { Office } from "../../content/types";
import type { OfficeChoices } from "../types";
import { defaultInvitatory } from "./invitatory";
import { lessonList, lessonSlotsOf, suggestedCanticleForSlot } from "./lessons";
import { officeMenus } from "./menuSections";
import {
  isOpeningSentenceSection,
  sentenceGroups,
  suggestedOpeningText,
} from "./openingSentence";
import {
  type ComposeContext,
  isEveningOffice,
  isMorningOffice,
} from "./shared";

export function officeChoices(
  found: Office,
  ctx: ComposeContext,
): OfficeChoices {
  const openingSection = found.sections.find(isOpeningSentenceSection);
  const groups = openingSection ? sentenceGroups(openingSection).groups : [];
  const readings = new Set(lessonList(ctx).map((lesson) => lesson.number)).size;
  const lessonOffice =
    (isMorningOffice(ctx.officeId) || isEveningOffice(ctx.officeId)) &&
    ctx.lessonGroup !== undefined;
  return {
    openingSuggested: suggestedOpeningText(groups, ctx),
    openingGroups: groups,
    invitatorySuggested: defaultInvitatory(ctx),
    canticleSuggested: [
      suggestedCanticleForSlot(ctx, 1, readings),
      suggestedCanticleForSlot(ctx, 2, readings),
    ],
    suffragesSuggested: isEveningOffice(ctx.officeId) ? "a" : "b",
    lessonSlots: lessonOffice ? lessonSlotsOf(ctx) : undefined,
    psalmCitations: ctx.psalmCitations
      ? [...new Set(ctx.psalmCitations)]
      : undefined,
    menus: officeMenus(ctx),
  };
}

// the day's reading slots for the Readings picker, in print order. the
// corpus descriptors are spelled out on shared year-table days, where the
// book's own arrangement says them; split-set days keep position-only
// labels because the book does not assign their readings that way (a holy
// day's second reading may be the gospel)
