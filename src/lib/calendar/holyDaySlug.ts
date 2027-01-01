import { sanctoraleBySlug } from "../content/bcp1979/sanctorale";
import { feastBySlug } from "./feastsByTradition";

const NAME_TO_SLUG: Record<string, string> = {
  "all saints": "all-saints",
  "all saints day": "all-saints",
  annunciation: "annunciation",
  "annunciation of our lady": "annunciation",
  "circumcision of christ": "circumcision-of-our-lord",
  "circumcision of our lord": "circumcision-of-our-lord",
  "the circumcision of christ": "circumcision-of-our-lord",
  "the circumcision of our lord": "circumcision-of-our-lord",
  "conversion of saint paul": "conversion-of-st-paul",
  "conversion of st paul": "conversion-of-st-paul",
  epiphany: "epiphany",
  "holy cross day": "holy-cross",
  "holy innocents": "holy-innocents",
  innocents: "holy-innocents",
  "innocents day": "holy-innocents",
  "joseph of nazareth": "joseph",
  "nativity of christ": "christmas-day",
  "nativity of christ christmas day": "christmas-day",
  "nativity of saint john the baptist": "nativity-of-st-john-the-baptist",
  "nativity of st john baptist": "nativity-of-st-john-the-baptist",
  "nativity of st john the baptist": "nativity-of-st-john-the-baptist",
  "presentation of christ in the temple": "presentation",
  "purification of the virgin mary": "presentation",
  "saint andrew": "st-andrew",
  "saint andrew the apostle": "st-andrew",
  "saint barnabas": "st-barnabas",
  "saint barnabas the apostle": "st-barnabas",
  "saint bartholomew": "st-bartholomew",
  "saint bartholomew the apostle": "st-bartholomew",
  "saint james": "st-james",
  "saint james the apostle": "st-james",
  "saint john baptist": "nativity-of-st-john-the-baptist",
  "saint john the baptist": "nativity-of-st-john-the-baptist",
  "saint john the evangelist": "st-john",
  "saint luke": "st-luke",
  "saint luke the evangelist": "st-luke",
  "saint mark": "st-mark",
  "saint mark the evangelist": "st-mark",
  "saint mary the virgin": "st-mary-the-virgin",
  "saint matthew": "st-matthew",
  "saint matthew the apostle": "st-matthew",
  "saint matthias": "st-matthias",
  "saint matthias the apostle": "st-matthias",
  "saint michael and all angels": "st-michael-and-all-angels",
  "saint paul": "conversion-of-st-paul",
  "saint peter": "peter-and-paul",
  "saint philip and saint james": "philip-and-james",
  "saint philip and saint james the apostles": "philip-and-james",
  "saint simon and saint jude": "simon-and-jude",
  "saint stephen": "st-stephen",
  "saint stephen the martyr": "st-stephen",
  "saint thomas": "st-thomas",
  "saint thomas the apostle": "st-thomas",
  "the annunciation of the blessed virgin mary": "annunciation",
  "the holy innocents": "holy-innocents",
  "the nativity of christ": "christmas-day",
  "the presentation of christ in the temple": "presentation",
  "the transfiguration of our lord": "transfiguration",
  transfiguration: "transfiguration",
  "visit of the blessed virgin mary to elizabeth": "visitation",
  visitation: "visitation",
};

function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/\bst\.?\b/g, "saint")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const DAY_KEY_TO_SLUG: Record<string, string> = {
  "all-saints": "all-saints",
  annunciation: "annunciation",
  circumcision: "circumcision-of-our-lord",
  epiphany: "epiphany",
  "holy-cross": "holy-cross",
  "holy-innocents": "holy-innocents",
  innocents: "holy-innocents",
  "nativity-of-st-john-the-baptist": "nativity-of-st-john-the-baptist",
  "octave-day":
    "the-octave-day-of-christmas-and-circumcision-of-our-lord-being-new-year-s-day",
  presentation: "presentation",
  "st-andrew": "st-andrew",
  "st-barnabas": "st-barnabas",
  "st-bartholomew": "st-bartholomew",
  "st-james": "st-james",
  "st-john": "st-john",
  "st-luke": "st-luke",
  "st-mark": "st-mark",
  "st-mary-the-virgin": "st-mary-the-virgin",
  "st-matthew": "st-matthew",
  "st-matthias": "st-matthias",
  "st-michael-and-all-angels": "st-michael-and-all-angels",
  "st-paul": "conversion-of-st-paul",
  "st-peter": "peter-and-paul",
  "st-philip-and-st-james": "philip-and-james",
  "st-simon-and-st-jude": "simon-and-jude",
  "st-stephen": "st-stephen",
  "st-thomas": "st-thomas",
  transfiguration: "transfiguration",
  visitation: "visitation",
};

function isOpenHolyDaySlug(slug: string): boolean {
  return !!sanctoraleBySlug(slug) || !!feastBySlug(slug);
}

export function holyDaySlugForName(
  name: string | undefined,
): string | undefined {
  if (!name) return undefined;
  const key = normalize(name);
  const slug = NAME_TO_SLUG[key] ?? DAY_KEY_TO_SLUG[name];
  if (!slug) return undefined;
  return isOpenHolyDaySlug(slug) ? slug : undefined;
}

export function holyDaySlugForKey(key: string | undefined): string | undefined {
  if (!key) return undefined;
  const slug = DAY_KEY_TO_SLUG[key];
  if (!slug) return undefined;
  return isOpenHolyDaySlug(slug) ? slug : undefined;
}

export function holyDayDisplayName(
  name: string,
  slug: string | undefined,
): string {
  if (!slug) return name;
  return sanctoraleBySlug(slug)?.title ?? name;
}
