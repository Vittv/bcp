import type { Bcp1962Observance } from "../../calendar/bcp1962";
import type { CalendarDate } from "../../calendar/types";
import type { Half, KjvPassage, LessonRef, PsalmPassage } from "../types";
import type { Bcp1962LessonSet, Bcp1962Office } from "../vendor/bcp1962";

export type { Bcp1962Observance };

export type Bcp1962LessonSource =
  | "sunday"
  | "holy-day-proper"
  | "feria"
  | "unknown";

export type Bcp1962ComposedDate = {
  date: CalendarDate;
  observance: Bcp1962Observance;
  lessons?: Bcp1962LessonSet;
  source: Bcp1962LessonSource;
  name?: string;
  /** a fixed holy day that names an ordinary weekday */
  holyDay?: string;
  psalms?: { mattins?: string; evensong?: string };
  weekdayPsalms?: { mattins: string; evensong: string };
  psalmsSource: "proper" | "weekday" | "none";
  notes: string[];
};

export type Bcp1962LessonPassage = {
  ref: string;
  passage: KjvPassage;
  optional: boolean;
  half?: Half;
};

export type Bcp1962ResolvedPassage = {
  ref: string;
  normalized: string;
  /** Structured parse of the citation, keeping optional ranges and verse halves. */
  parsed?: LessonRef;
  /** Each appointed range with its alternative/half markers intact. */
  ranges?: Bcp1962LessonPassage[];
  passage: KjvPassage | null;
  passages: KjvPassage[];
  psalmCitations?: string[];
  error?: string;
};

export type Bcp1962ResolvedOffice = {
  date: CalendarDate;
  office: Bcp1962Office;
  source: Bcp1962LessonSource;
  name?: string;
  lessons: Bcp1962ResolvedPassage[];
  psalms?: string[];
  psalmsSource: "proper" | "weekday" | "none";
  notes: string[];
};

export type Bcp1962LitanyNode =
  | { kind: "rubric"; text: string; choiceAnchorFor?: string }
  | { kind: "heading"; text: string }
  | {
      kind: "text";
      text: string;
      speaker?: "minister" | "people" | "all";
      citation?: string;
      dropCap?: boolean;
      lordsPrayer?: boolean;
      lordsPrayerFirst?: boolean;
      lordsPrayerLast?: boolean;
      collect?: boolean;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
    };

export type Bcp1962LitanyDoc = {
  edition: "1962";
  officeName: "The Litany";
  date: CalendarDate;
  title?: string;
  nodes: Bcp1962LitanyNode[];
};

export type Bcp1962OfficeSectionKey =
  | "opening"
  | "psalms"
  | "lessons"
  | "creed"
  | "prayers"
  | "suffrages"
  | "collects"
  | "closing";

export type Bcp1962OfficeNode =
  | {
      kind: "heading";
      text: string;
      rule?: boolean;
      scripture?: boolean;
      spaced?: boolean;
      citation?: string;
    }
  // a block title promoted to the section rule; a collect rule carries the
  // picker that selects which printed collect is shown
  | {
      kind: "section-heading";
      text: string;
      menu?: "collect" | "mission" | "psalm" | "reading";
    }
  | {
      kind: "rubric";
      text: string;
      choiceAnchorFor?: string;
      choiceGroup?: string;
      choiceId?: string;
    }
  | {
      kind: "text";
      text: string;
      speaker?: string;
      group?: string;
      suggested?: boolean;
      citation?: string;
      seasonLabel?: string;
      collect?: boolean;
      dropCap?: boolean;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
      choiceHeading?: string;
      choiceRubric?: string;
      choiceRubricSlug?: string;
      lordsPrayer?: boolean;
      lordsPrayerFirst?: boolean;
      lordsPrayerLast?: boolean;
    }
  | {
      kind: "psalm";
      refs: string[];
      passages: Array<{ ref: string; passage: PsalmPassage }>;
      song?: boolean;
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
  | {
      kind: "canticle";
      slot: "first" | "second";
      id: string;
      title: string;
      rubric?: string;
      text: string;
      suggested: boolean;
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
      kind: "occasional";
      id: string;
      title: string;
      text: string;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
    };

export type Bcp1962ComposedSection = {
  key: Bcp1962OfficeSectionKey;
  heading?: string;
  nodes: Bcp1962OfficeNode[];
};

export type Bcp1962OfficeId = Bcp1962Office | "noonday" | "compline";

export type Bcp1962ComposedOffice = {
  edition: "1962";
  office: Bcp1962OfficeId;
  officeName: string;
  date: CalendarDate;
  title?: string;
  sections: Bcp1962ComposedSection[];
  notes: string[];
};
