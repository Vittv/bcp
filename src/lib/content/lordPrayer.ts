// Lord's Prayer is rendered as one inline block everywhere so drop caps and
// prose layout read as a single prayer; keep the helper for call sites that
// still expect a line array
export function lordsPrayerLines(text: string): string[] {
  const line = text.replace(/\s*\n\s*/g, " ").trim();
  return line ? [line] : [];
}

export type LordsPrayerStyle = "default" | "traditional" | "contemporary";
export type LordsPrayerForm = "traditional" | "contemporary";

// the 1979 Rite I (traditional) and Rite II (contemporary) forms, kept as the
// canonical texts for the global swap. 1979 stores the prayer as lines
// (opening, petition, petition+doxology); other traditions store one block.
const TRADITIONAL_LINES = [
  "Our Father, who art in heaven,\n    hallowed be thy Name,\n    thy kingdom come,\n    thy will be done,\n    on earth as it is in heaven.",
  "Give us this day our daily bread.\nAnd forgive us our trespasses,\n    as we forgive those\n    who trespass against us.",
  "And lead us not into temptation,\n    but deliver us from evil.\nFor thine is the kingdom,\n    and the power, and the glory,\n    for ever and ever. Amen.",
];

const TRADITIONAL_LINES_NO_DOXOLOGY = [
  TRADITIONAL_LINES[0],
  TRADITIONAL_LINES[1],
  "And lead us not into temptation,\n    but deliver us from evil.",
];

const CONTEMPORARY_LINES = [
  "Our Father in heaven,\n    hallowed be your Name,\n    your kingdom come,\n    your will be done,\n    on earth as in heaven.",
  "Give us today our daily bread.\nForgive us our sins\n    as we forgive those\n    who sin against us.",
  "Save us from the time of trial,\n    and deliver us from evil.\nFor the kingdom, the power,\n    and the glory are yours,\n    now and for ever. Amen.",
];

const CONTEMPORARY_LINES_NO_DOXOLOGY = [
  CONTEMPORARY_LINES[0],
  CONTEMPORARY_LINES[1],
  "Save us from the time of trial,\n    and deliver us from evil.",
];

const TRADITIONAL_FULL =
  "Our Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation, but deliver us from evil. For thine is the kingdom, and the power, and the glory, for ever and ever. Amen.";

const CONTEMPORARY_FULL =
  "Our Father in heaven, hallowed be your Name, your kingdom come, your will be done, on earth as in heaven. Give us today our daily bread. Forgive us our sins as we forgive those who sin against us. Save us from the time of trial, and deliver us from evil. For the kingdom, the power, and the glory are yours, now and for ever. Amen.";

const TRADITIONAL_NO_DOXOLOGY =
  "Our Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation, but deliver us from evil. Amen.";

const CONTEMPORARY_NO_DOXOLOGY =
  "Our Father in heaven, hallowed be your Name, your kingdom come, your will be done, on earth as in heaven. Give us today our daily bread. Forgive us our sins as we forgive those who sin against us. Save us from the time of trial, and deliver us from evil. Amen.";

export function lordsPrayerForm(
  style: LordsPrayerStyle,
  defaultForm: LordsPrayerForm,
): LordsPrayerForm {
  if (style === "traditional" || style === "contemporary") return style;
  return defaultForm;
}

export function defaultLordsPrayerForm(officeId: string): LordsPrayerForm {
  if (
    officeId.endsWith("-rite-two") ||
    officeId === "noonday" ||
    officeId === "compline"
  ) {
    return "contemporary";
  }
  return "traditional";
}

export function lordsPrayerLinesForForm(
  form: LordsPrayerForm,
  opts?: { doxology?: boolean },
): string[] {
  const doxology = opts?.doxology !== false;
  if (form === "contemporary") {
    return doxology
      ? [...CONTEMPORARY_LINES]
      : [...CONTEMPORARY_LINES_NO_DOXOLOGY];
  }
  return doxology ? [...TRADITIONAL_LINES] : [...TRADITIONAL_LINES_NO_DOXOLOGY];
}

export function lordsPrayerTextForForm(
  form: LordsPrayerForm,
  opts?: { doxology?: boolean },
): string {
  const doxology = opts?.doxology !== false;
  if (form === "contemporary") {
    return doxology ? CONTEMPORARY_FULL : CONTEMPORARY_NO_DOXOLOGY;
  }
  return doxology ? TRADITIONAL_FULL : TRADITIONAL_NO_DOXOLOGY;
}
