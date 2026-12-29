/**
 * one office document as the editions print it, in one vocabulary.
 *
 * Fields an edition does not print are omitted. Where editions name the same
 * thing differently, the field carries the shared name and a comment records
 * the printed term. This is a render contract, not a composer: liturgical
 * rules stay in each edition's own modules.
 */
import type { CalendarDate, CalendarEdition } from "../calendar/types";
import type {
  CanticlePassage,
  CollectPassage,
  KjvPassage,
  OfficeSectionKey,
  PsalmPassage,
} from "./types";

export type OfficeMenuKey =
  | "psalm"
  | "reading"
  | "collect"
  | "mission"
  | "blessing"
  | "added-prayer"
  | "prayer-option";

/** one printed option a control offers. */
export type OfficeMenuOption = {
  id: string;
  label: string;
  /** the popover row's text when it should differ from the trigger's */
  menuLabel?: string;
  /** rows sharing a group are preceded once by this heading */
  group?: string;
};

/** one picker the document offers: its anchor and printed options. */
export type OfficeControl = {
  /** the printed menu or choice group this control belongs to */
  anchor: string;
  options: OfficeMenuOption[];
};

/** every picker in the document, keyed by its anchor name. */
export type OfficeControls = Record<string, OfficeControl>;

/** one appointed lesson as the 1979 office lists it. */
export type ComposedLesson = {
  number: 1 | 2 | 3;
  label: string;
  ref: string;
  optional?: boolean;
};

export type OfficeDocumentNode = OfficeDocumentNodeBody & {
  // the TOC row this node anchors, when it opens one (see office/tokens.ts)
  token?: string;
};

type OfficeDocumentNodeBody =
  | {
      kind: "heading";
      text: string;
      /** 1962 prints a rule under some headings. */
      rule?: boolean;
      /** 1962 marks a heading that introduces scripture. */
      scripture?: boolean;
      /** an edition prints extra air above this heading */
      spaced?: boolean;
      citation?: string;
    }
  | {
      kind: "section-heading";
      text: string;
      /** any edition's picker anchored in the rule */
      menu?: OfficeMenuKey;
    }
  | {
      kind: "rubric";
      text: string;
      /** 1962 anchors a choice control to a rubric. */
      choiceAnchorFor?: string;
      choiceGroup?: string;
      choiceId?: string;
    }
  | {
      kind: "text";
      text: string;
      /** editions print different speaker words; the view maps them */
      speaker?: string;
      citation?: string;
      /** 1662/1962 print a large initial on some prayers. */
      dropCap?: boolean;
      /** 1962 groups occasional prayers. */
      group?: string;
      suggested?: boolean;
      seasonLabel?: string;
      collect?: boolean;
      lordsPrayer?: boolean;
      lordsPrayerFirst?: boolean;
      lordsPrayerLast?: boolean;
      /** inline control anchor printed by any edition */
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
      choiceHeading?: string;
      choiceRubric?: string;
      choiceRubricSlug?: string;
    }
  | {
      kind: "psalm";
      /** 1662/1962 print a set of references. */
      refs?: string[];
      passages?: Array<{ ref: string; passage: PsalmPassage }>;
      /** 1979 resolves one passage per node. */
      passage?: PsalmPassage;
      citation?: string;
      optional?: boolean;
      incipit?: string;
      /** prints as a song: no citation title and no verse numbers */
      song?: boolean;
      /** 1662 distinguishes proper from monthly course psalms. */
      source?: "proper" | "monthly";
      gloriaPatri?: string;
    }
  | {
      kind: "lesson";
      slot: "first" | "second";
      label: string;
      ref?: string;
      normalized?: string;
      passages: KjvPassage[];
      error?: string;
    }
  | { kind: "lessons"; lessons: ComposedLesson[] }
  | { kind: "reading"; lesson: ComposedLesson }
  | {
      kind: "canticle";
      /** 1979 numbers its slots; older books order them first/second. */
      slot: 1 | 2 | "first" | "second";
      suggested: boolean;
      /** 1979 supplies the resolved passage, possibly chosen as none. */
      passage?: CanticlePassage | null;
      /** 1662/1962 supply the printed canticle. */
      id?: string;
      title?: string;
      rubric?: string;
      text?: string;
    }
  | {
      kind: "creed";
      id: "apostles" | "athanasian";
      title: string;
      rubric?: string;
      text: string;
      suggested: boolean;
    }
  | {
      kind: "collect";
      passage: CollectPassage;
      /** the feast the collect belongs to, for linking its title */
      slug?: string;
      appointment?: string;
    }
  | { kind: "fixed-collect"; text: string; title?: string }
  | {
      kind: "occasional";
      id: string;
      title: string;
      text: string;
      group?: string;
      suggested?: boolean;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
    }
  | {
      kind: "placeholder";
      key: string;
      text: string;
      choiceGroup?: string;
      choiceId?: string;
    }
  | { kind: "menu"; menu: OfficeMenuKey };

/** the printed section keys, every edition's included. */
export type OfficeDocumentSectionKey =
  | OfficeSectionKey
  | "collects"
  | "closing"
  | "litany"
  | "suffrages";

export type EditionOfficeSection = {
  key: OfficeDocumentSectionKey;
  heading?: string | null;
  nodes: OfficeDocumentNode[];
  // the primary TOC row for this section (see lib/office/tokens.ts)
  token?: string;
};

export type EditionOfficeDocument<
  T extends EditionOfficeSection = EditionOfficeSection,
> = {
  edition: CalendarEdition;
  /** the printed office identity, e.g. "morning" or "evening". */
  office?: string;
  officeName: string;
  date: CalendarDate;
  /** the proper title of the day, when the edition prints one. */
  title?: string;
  sections: T[];
  /** the pickers this office prints; selection stays with the view. */
  controls?: OfficeControls;
  notes: string[];
};
