import type { Bcp1662Observance } from "../../calendar/bcp1662";
import type { CalendarDate } from "../../calendar/types";
import type { KjvPassage, PsalmPassage } from "../types";
import type {
  Bcp1662DayComposition,
  Bcp1662LessonPair,
  Bcp1662Office,
  getBcp1662HolyDayProperLessons,
} from "../vendor/bcp1662";

export type { Bcp1662Observance };

export type Bcp1662ResolvedLessons = {
  morning:
    | Bcp1662LessonPair
    | { first: string; second?: string | null }
    | string;
  evening:
    | Bcp1662LessonPair
    | { first: string; second?: string | null }
    | string;
  source: "daily" | "holy-day-proper" | "sunday-proper";
  name?: string;
};

export type Bcp1662ComposedDate = {
  date: CalendarDate;
  observance: Bcp1662Observance;
  daily?: Bcp1662DayComposition;
  sundayProper?: {
    name: string;
    mattins: string | Bcp1662LessonPair;
    evensong: string | Bcp1662LessonPair;
  };
  holyDayProper?: ReturnType<typeof getBcp1662HolyDayProperLessons>;
  properPsalms?: { name: string; mattins: number[]; evensong: number[] };
  monthlyPsalms?: { morning: string[]; evening: string[] };
  notes: string[];
};

export type Bcp1662ResolvedPassage = {
  ref: string;
  normalized: string;
  /** First resolved passage (for convenience/backward compatibility). */
  passage: KjvPassage | null;
  /** All resolved passages/ranges for the lesson ref. */
  passages: KjvPassage[];
  error?: string;
};

export type Bcp1662ResolvedOffice = {
  date: CalendarDate;
  office: Bcp1662Office;
  source: Bcp1662ResolvedLessons["source"] | "unknown";
  name?: string;
  lessons: Bcp1662ResolvedPassage[];
  /** Proper psalms (psalm numbers) when appointed. */
  psalms?: number[];
  /** Monthly 30-day cycle psalms (psalm refs/segments) for the office. */
  monthlyPsalms?: string[];
  psalmsSource: "proper" | "monthly";
  notes: string[];
};

export type Bcp1662OfficeSectionKey =
  | "opening"
  | "psalms"
  | "lessons"
  | "creed"
  | "prayers"
  | "collects"
  | "closing"
  | "litany";

export type Bcp1662OfficeNode =
  | { kind: "heading"; text: string; spaced?: boolean }
  // a block title promoted to the section rule; a collect rule carries the
  // picker that selects which printed collect is shown
  | { kind: "section-heading"; text: string; menu?: "collect" | "mission" }
  | { kind: "rubric"; text: string; choiceGroup?: string; choiceId?: string }
  | {
      kind: "text";
      text: string;
      speaker?: string;
      dropCap?: boolean;
      choiceGroup?: string;
      choiceId?: string;
      choiceLabel?: string;
      choiceHeading?: string;
      choiceRubric?: string;
      choiceRubricSlug?: string;
      citation?: string;
    }
  | {
      kind: "psalm";
      refs: string[];
      passages: Array<{ ref: string; passage: PsalmPassage }>;
      source: "proper" | "monthly";
      /** said after each passage when the edition appoints it there */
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
      group: "Prayers" | "Thanksgivings";
      /** on by default when an edition allows several at once */
      suggested?: boolean;
    }
  | {
      kind: "placeholder";
      key: string;
      text: string;
      choiceGroup?: string;
      choiceId?: string;
    };

export type Bcp1662ComposedSection = {
  key: Bcp1662OfficeSectionKey;
  heading?: string;
  nodes: Bcp1662OfficeNode[];
};

export type Bcp1662ComposedOffice = {
  edition: "1662";
  office: Bcp1662Office;
  officeName: string;
  date: CalendarDate;
  observance: Bcp1662Observance;
  title?: string;
  sections: Bcp1662ComposedSection[];
  notes: string[];
};

/**
 * Resolve lesson strings to scripture passages (best-effort).
 * `parse` should parse a (possibly normalized) reference into lookup params and
 * `load` should return the passage (or null). This keeps 1662 composition
 * decoupled from a specific scripture translation while reusing existing loaders.
 */
