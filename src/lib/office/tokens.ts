import type { MenuKey } from "./types";

// a token classifies one TOC row and anchors it in the prose. the first
// segment is the office movement (the TOC group); the rest names the role.
// tokens never supply a row's label: the document's own heading text does,
// with these constants only as the fallback for rows the book prints bare.
export type OfficeTokenGroup = "opening" | "word" | "prayers";

export const TOKEN = {
  openingSentence: "opening.sentence",
  confession: "opening.confession",
  absolution: "opening.absolution",
  invitatory: "word.invitatory",
  psalter: "word.psalter",
  lessons: "word.lessons",
  canticleFirst: "word.canticle.first",
  canticleSecond: "word.canticle.second",
  creed: "word.creed",
  lordsPrayer: "prayers.lord",
  suffrages: "prayers.suffrages",
  collect: "prayers.collect",
  mission: "prayers.mission",
  thanksgiving: "prayers.thanksgiving",
  chrysostom: "prayers.chrysostom",
  conclusion: "prayers.conclusion",
  blessing: "prayers.blessing",
  addedPrayer: "prayers.added",
  litany: "prayers.litany",
} as const;

export type OfficeToken = string;

export function tokenGroup(token: OfficeToken): OfficeTokenGroup {
  switch (token.split(".")[0]) {
    case "opening":
      return "opening";
    case "word":
      return "word";
    default:
      return "prayers";
  }
}

export function tokenDepth(token: OfficeToken): number {
  return token.split(".").length - 1;
}

// the DOM id a token anchors; the rail tracks these ids in the prose
export function officeTokenId(token: OfficeToken): string {
  return `office-token-${token.replace(/\./g, "-")}`;
}

const TOKEN_LABELS: Record<string, string> = {
  [TOKEN.openingSentence]: "Opening Sentence",
  [TOKEN.confession]: "Confession of Sin",
  [TOKEN.absolution]: "Absolution",
  [TOKEN.invitatory]: "Invitatory",
  [TOKEN.psalter]: "The Psalms",
  [TOKEN.lessons]: "The Lessons",
  [TOKEN.canticleFirst]: "First Canticle",
  [TOKEN.canticleSecond]: "Second Canticle",
  [TOKEN.creed]: "The Creed",
  [TOKEN.lordsPrayer]: "The Lord's Prayer",
  [TOKEN.suffrages]: "Suffrages",
  [TOKEN.collect]: "The Collect",
  [TOKEN.mission]: "Prayers for Mission",
  [TOKEN.thanksgiving]: "The General Thanksgiving",
  [TOKEN.chrysostom]: "A Prayer of St. Chrysostom",
  [TOKEN.conclusion]: "Conclusion",
  [TOKEN.blessing]: "The Closing Blessing",
  [TOKEN.addedPrayer]: "Additional Prayer",
  [TOKEN.litany]: "The Litany",
};

// only for rows the document leaves unlabeled; a printed heading always wins
export function tokenLabel(token: OfficeToken): string {
  return TOKEN_LABELS[token] ?? token;
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// a heading's own words, for rules with no named movement token left
export function headingSlug(text: string): string {
  return slug(text) || "section";
}

// the named movements the books print as rules, shared by every edition pass
export function knownHeadingToken(text: string): string | undefined {
  const t = text.trim().toLowerCase();
  if (t.startsWith("confession") || /general confession/.test(t))
    return TOKEN.confession;
  if (t.startsWith("the absolution")) return TOKEN.absolution;
  if (/^the lord'?s prayer$/.test(t) || /^the prayers$/.test(t))
    return TOKEN.lordsPrayer;
  if (t.startsWith("suffrages")) return TOKEN.suffrages;
  if (/^the collect$/.test(t) || /collect of the day/.test(t))
    return TOKEN.collect;
  if (/general thanksgiving/.test(t)) return TOKEN.thanksgiving;
  if (/chrysostom/.test(t)) return TOKEN.chrysostom;
  if (/nunc dimittis/.test(t)) return TOKEN.conclusion;
  if (t.startsWith("venite")) return TOKEN.invitatory;
  return undefined;
}

// the printed menu a section or node offers maps to the row it configures
export function menuToken(menu: MenuKey): OfficeToken {
  switch (menu) {
    case "psalm":
      return TOKEN.psalter;
    case "reading":
      return TOKEN.lessons;
    case "collect":
      return TOKEN.collect;
    case "mission":
      return TOKEN.mission;
    case "blessing":
      return TOKEN.blessing;
    case "added-prayer":
      return TOKEN.addedPrayer;
    case "prayer-option":
      return TOKEN.addedPrayer;
  }
}
