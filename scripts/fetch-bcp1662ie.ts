#!/usr/bin/env bun
/**
 * one-off harvester for the IE Daily Office text.
 *
 * fetches a liturgical year of MP pages for the variable propers and a month
 * of MP and EP pages for the psalter and EP fixed texts, then writes the
 * licensed shell to src/lib/content/vendor/bcp1662ie/. fetched pages are
 * cached under IE_CACHE_DIR so a rerun stays cheap. scripture lessons are
 * deliberately ignored; the app renders them from its KJV modules.
 *
 * usage: bun scripts/fetch-bcp1662ie.ts [--gaps] [--limit N]
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const SITE = "https://ie.dailyoffice1662.com";
const OUT = path.join("src", "lib", "content", "vendor", "bcp1662ie");
const CACHE =
  process.env.IE_CACHE_DIR ?? path.join(tmpdir(), "bcp-1662ie-harvest");
const YEAR_START = "2026-11-29";
const YEAR_END = "2027-11-27";
const PSALTER_MONTH = "2027-06";
const REFERENCE_MP = "2026-11-25";
const REFERENCE_EP = "2026-11-25";
const RETRIEVED = new Date().toISOString().slice(0, 10);

const gapMode = process.argv.includes("--gaps");
const offset = process.argv.indexOf("--limit");
const limit = offset >= 0 ? Number(process.argv[offset + 1]) : undefined;
if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
  throw new Error("--limit must be a positive integer");
}

type Meta = {
  edition: "1662ie";
  title: string;
  source: string;
  retrieved: string;
  sources: string[];
  caveats: string[];
};

type Line = { speaker: "minister" | "people" | "all"; text: string };
type Collect = { title: string; text: string };
type Psalm = {
  parts: { title: string | null; verses: Record<string, string> }[];
};
type CycleDay = { morning: string[]; evening: string[] };
type NamedText = { id: string; title: string; text: string };
type OfficesDoc = {
  meta: Meta;
  common: {
    exhortation: string;
    confession: string;
    absolution_priest: string;
    lords_prayer: string;
    lords_prayer_opening: string;
    apostles_creed: string;
    athanasian_creed: string;
    grace: string;
    gloria_patri: string;
    openingSentences: { label: string; text: string; citation: string }[];
    suffrages: Line[];
    venite: { title: string; rubric: string; text: string };
    prayers: NamedText[];
  };
  offices: {
    id: string;
    name: string;
    openingVersicles: Line[];
    preces: Line[];
    canticles: { afterFirst: string[]; afterSecond: string[] };
  }[];
};
type CanticlesDoc = { meta: Meta; canticles: NamedText[] };
type CollectsDoc = { meta: Meta; collects: (NamedText & { office: string })[] };
type PropersDoc = {
  meta: Meta;
  collects: { name: string; date: string; text: string }[];
};
type PrayersDoc = {
  meta: Meta;
  rubric: string;
  prayers: NamedText[];
  thanksgivings: NamedText[];
};
type LitanyDoc = { meta: Meta; lines: { kind: string; text: string }[] };
type CycleDoc = { meta: Meta; days: Record<string, CycleDay> };
type PsalterDoc = { meta: Meta } & Record<string, Psalm | Meta>;
type VendorDoc =
  | OfficesDoc
  | CanticlesDoc
  | CollectsDoc
  | PropersDoc
  | PrayersDoc
  | LitanyDoc
  | CycleDoc
  | PsalterDoc;

function decode(s: string): string {
  return s
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_m, n: string) =>
      String.fromCodePoint(Number.parseInt(n, 16)),
    )
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");
}

function clean(html: string): string {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function inline(html: string): string {
  return clean(html).replace(/\n/g, " ").replace(/ +/g, " ").trim();
}

function mainArea(html: string): string {
  const start = html.indexOf('<div class="main-text-area">');
  const end = html.indexOf('<div class="main-right"');
  if (start < 0 || end < start) throw new Error("main text area not found");
  return html.slice(start + '<div class="main-text-area">'.length, end);
}

type Section = { title: string; body: string };

function sections(main: string): Section[] {
  const re = /<div class="main-rect doh"[^>]*>([\s\S]*?)<\/div>/g;
  const found = [...main.matchAll(re)];
  return found.map((m, i) => ({
    title: inline(m[1]),
    body: main.slice(
      (m.index ?? 0) + m[0].length,
      i + 1 < found.length ? (found[i + 1].index ?? main.length) : main.length,
    ),
  }));
}

function section(main: string, title: string): string {
  const found = sections(main).find((s) => s.title === title);
  if (!found) throw new Error(`section not found: ${title}`);
  return found.body;
}

function qaBlocks(body: string): string[] {
  return [...body.matchAll(/<div class="qa"[^>]*>([\s\S]*?)<\/div>/g)].map(
    (m) => m[1],
  );
}

function verseBlocks(body: string): string[] {
  return [...body.matchAll(/<div class="verse"[^>]*>([\s\S]*?)<\/div>/g)].map(
    (m) => clean(m[1]),
  );
}

function collectBlocks(qa: string): Collect[] {
  const re = /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)(?:<\/p>|<\/div>)/g;
  return [...qa.matchAll(re)].map((m) => ({
    title: inline(m[1]),
    text: clean(m[2]),
  }));
}

function speakerLines(qa: string): Line[] {
  const lines: Line[] = [];
  for (const m of qa.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)) {
    const parts = m[1]
      .split(/<br\s*\/?>/i)
      .map((p) => clean(p))
      .filter(Boolean);
    for (let i = 0; i < parts.length; i++) {
      const text = parts[i];
      let speaker: Line["speaker"];
      if (parts.length === 2) speaker = i === 0 ? "minister" : "people";
      else if (
        /^Let us pray\.$|^Lord, have mercy|^Christ, have mercy/.test(text)
      )
        speaker = "minister";
      else if (text.startsWith("Our Father,")) speaker = "all";
      else speaker = i % 2 === 0 ? "minister" : "people";
      lines.push({ speaker, text });
    }
  }
  return lines;
}

function pageLabel(main: string): string {
  const m = main.match(/<div style="font-size:0\.9rem[^"]*">([\s\S]*?)<\/div>/);
  return m ? inline(m[1]) : "";
}

function openingSentences(
  main: string,
): { label: string; text: string; citation: string }[] {
  const box = main.match(/<div class="line-text">([\s\S]*?)<\/div>/);
  if (!box) return [];
  return [...box[1].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => {
    const link = m[1].match(/<a[^>]*>([\s\S]*?)<\/a>/);
    const citation = link ? inline(link[1]) : "";
    const text = clean(m[1].replace(/<a[\s\S]*?<\/a>/g, ""));
    return { label: "General", text, citation };
  });
}

function dateRange(from: string, to: string): string[] {
  const dates: string[] = [];
  const day = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (day <= end) {
    dates.push(day.toISOString().slice(0, 10));
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return dates;
}

async function fetchPage(office: "mp" | "ep", date: string): Promise<string> {
  const url = `${SITE}/${office}.php?date=${date}`;
  const file = path.join(CACHE, `${office}-${date}.html`);
  try {
    return await readFile(file, "utf8");
  } catch {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; bcp-ie-harvester/1.0)",
      },
    });
    if (!res.ok) throw new Error(`${url} returned ${res.status}`);
    const html = await res.text();
    await mkdir(CACHE, { recursive: true });
    await writeFile(file, html);
    return html;
  }
}

async function pool<T, R>(
  tasks: T[],
  size: number,
  work: (task: T) => Promise<R>,
): Promise<R[]> {
  const slots: (R | undefined)[] = Array.from({ length: tasks.length });
  let next = 0;
  async function worker() {
    while (next < tasks.length) {
      const i = next++;
      slots[i] = await work(tasks[i]);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(size, tasks.length) }, () => worker()),
  );
  // SAFETY: a worker either fills its slot or the whole pool rejects, so no slot is left unset.
  return slots as R[];
}

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

async function writeJson(name: string, value: VendorDoc): Promise<void> {
  const target = path.join(OUT, name);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`);
  await writeFile(
    target.replace(/\.json$/, ".min.json"),
    `${JSON.stringify(value)}\n`,
  );
}

async function fillGaps() {
  const target = path.join(OUT, "office-text", "collects-proper.json");
  const doc =
    // SAFETY: the vendored proper-collect table shape is validated by scripts/check-bcp1662ie-vendor.ts.
    JSON.parse(await readFile(target, "utf8")) as PropersDoc;
  const have = new Set(doc.collects.map((c) => c.date));
  const missing = dateRange(REFERENCE_MP, YEAR_END).filter((d) => !have.has(d));
  if (missing.length === 0) {
    console.log("no proper-collect gaps");
    return;
  }
  const added: PropersDoc["collects"] = [];
  const errors: string[] = [];
  await pool(missing, 6, async (date) => {
    const main = mainArea(await fetchPage("mp", date));
    const name = pageLabel(main);
    const qa = qaBlocks(section(main, "Collects"))[0] ?? "";
    const proper = collectBlocks(qa).find(
      (c) =>
        c.title === "Collect of the Day" || c.title === "Collects of the Day",
    );
    if (!name || !proper?.text) {
      errors.push(`${date}: missing label or collect`);
      return;
    }
    added.push({ name, date, text: proper.text });
  });
  if (errors.length) throw new Error(`gap fill failed: ${errors.join("; ")}`);

  const byNameDate = new Map(
    doc.collects.map((c) => [`${c.name}|${c.date}`, c.text]),
  );
  for (const row of added) {
    const key = `${row.name}|${row.date}`;
    const prior = byNameDate.get(key);
    if (prior && prior !== row.text) {
      throw new Error(`gap fill text conflict for ${key}`);
    }
  }
  const uniqueAdded = added.filter(
    (c) => !byNameDate.has(`${c.name}|${c.date}`),
  );
  const collects = [...doc.collects, ...uniqueAdded].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  await writeJson("office-text/collects-proper.json", { ...doc, collects });

  const provenancePath = path.join(OUT, "PROVENANCE.md");
  const provenance = await readFile(provenancePath, "utf8");
  const heading = `### ${RETRIEVED}, proper-collect gap fill`;
  if (!provenance.includes(heading)) {
    const note = [
      heading,
      "",
      "The first harvest began on 2026-11-29 and matched only the singular",
      '"Collect of the Day" heading, leaving 76 dates in the covered year',
      "without a vendored collect. The missing dates were re-fetched from the",
      "authorized MP endpoint, parsing both the singular and plural headings.",
      `Added ${uniqueAdded.length} proper collects, ${collects.length} total.`,
      "Labels recur across years, so uniqueness is keyed by name and date.",
      "",
      "",
    ].join("\n");
    await writeFile(
      provenancePath,
      provenance.replace(
        "## If permission is withdrawn",
        `${note}## If permission is withdrawn`,
      ),
    );
  }
  const logPath = path.join(OUT, "extract.log");
  const log = await readFile(logPath, "utf8");
  const fillLog = [
    `Gap fill on ${RETRIEVED}`,
    `Missing dates fetched: ${missing.length}`,
    `Collects added: ${uniqueAdded.length}`,
    ...missing.map((d) => `${SITE}/mp.php?date=${d}`),
    "Collect headings accepted: Collect of the Day, Collects of the Day",
  ].join("\n");
  await writeFile(logPath, `${log.trimEnd()}\n\n${fillLog}\n`);
  console.log(
    `filled ${uniqueAdded.length} proper-collect gaps (${collects.length} total)`,
  );
}

async function main() {
  if (gapMode) return fillGaps();
  const yearDates = dateRange(YEAR_START, YEAR_END);
  const monthDates = dateRange(
    `${PSALTER_MONTH}-01`,
    `${PSALTER_MONTH}-30`,
  ).filter((d) => yearDates.includes(d));
  const mpDates = uniqueBy(
    [
      REFERENCE_MP,
      ...(limit ? yearDates.slice(0, limit) : yearDates),
      ...monthDates,
    ],
    (d) => d,
  );
  const epDates = uniqueBy(
    [REFERENCE_EP, ...(limit ? monthDates.slice(0, limit) : monthDates)],
    (d) => d,
  );

  const urls: string[] = [];
  const mp = await pool(mpDates, 2, async (date) => {
    urls.push(`${SITE}/mp.php?date=${date}`);
    return mainArea(await fetchPage("mp", date));
  });
  const ep = await pool(epDates, 2, async (date) => {
    urls.push(`${SITE}/ep.php?date=${date}`);
    return mainArea(await fetchPage("ep", date));
  });

  const reference = mp[0];
  const epReference = ep[0];
  const commonSection = (main: string, title: string) =>
    qaBlocks(section(main, title));
  const optionalSection = (main: string, title: string) => {
    try {
      return section(main, title);
    } catch {
      return "";
    }
  };

  const exhortation = clean(
    reference.match(/<div class="exhort">([\s\S]*?)<\/div>/)?.[1] ?? "",
  );
  const confession = clean(
    reference.match(/<p style="padding-left:1rem;">([\s\S]*?)<\/p>/)?.[1] ?? "",
  );
  const lordBlock = commonSection(reference, "Lord’s Prayer; Versicles");
  const salutationBlock = commonSection(
    reference,
    "Salutation; Kyrie; Lord’s Prayer; Suffrages",
  );
  const collectsBlock = commonSection(reference, "Collects");
  // the morning and evening books print different sets of occasional prayers
  const mpOther =
    mp
      .map((main) => qaBlocks(optionalSection(main, "Other Prayers"))[0] ?? "")
      .find(Boolean) ?? "";
  const other = uniqueBy(
    [
      ...collectBlocks(
        qaBlocks(optionalSection(epReference, "Other Prayers"))[0] ?? "",
      ),
      ...collectBlocks(mpOther),
    ],
    (c) => c.title,
  );
  const collects = collectBlocks(collectsBlock[0]);

  const lordsPrayer = inline(lordBlock[0]);
  const openingVersicles = speakerLines(lordBlock[1]);
  const salutation = speakerLines(salutationBlock[0]);
  const preces = salutation.filter((l) => !l.text.startsWith("Our Father,"));
  const lordsPrayerOpening =
    salutation.find((l) => l.text.startsWith("Our Father,"))?.text ?? "";
  const suffrages = preces.filter((l) =>
    /mercy|saving|salvation|rule|righteousness|inherit|peace|clean hearts|Holy Spirit/.test(
      l.text,
    ),
  );

  const creedBody = section(reference, "Apostles’ Creed");
  const apostlesCreed = inline(creedBody);
  const christmas = mainArea(await fetchPage("mp", "2026-12-25"));
  const athanasianCreed = inline(section(christmas, "Athanasian Creed"));

  const venite = verseBlocks(section(reference, "Psalms"));
  const gloriaIndex = venite.findIndex((v) => v.startsWith("Glory be"));
  const veniteText = venite
    .slice(0, gloriaIndex < 0 ? venite.length : gloriaIndex)
    .map((v) => v.replace(/^\d+\s+/, ""));
  const gloria = gloriaIndex < 0 ? "" : venite[gloriaIndex];

  const morningCanticles = verseBlocks(section(reference, "Te Deum laudamus"));
  const benedicitePage =
    mp
      .map((main) => optionalSection(main, "Benedicite, omnia opera Domini"))
      .find(Boolean) ?? "";
  const benedicite = verseBlocks(benedicitePage);
  const eveningCanticles = verseBlocks(section(epReference, "Magnificat"));

  const sentences = uniqueBy(
    mp.flatMap(openingSentences),
    (s) => `${s.text}|${s.citation}`,
  );
  const propers = uniqueBy(
    mp.flatMap((main, i) => {
      const label = pageLabel(main);
      const day = collectBlocks(qaBlocks(section(main, "Collects"))[0] ?? "");
      const proper = day.find(
        (c) =>
          c.title === "Collect of the Day" || c.title === "Collects of the Day",
      );
      return proper && label
        ? [{ name: label, date: mpDates[i], text: proper.text }]
        : [];
    }),
    (p) => `${p.name}|${p.text}`,
  );

  const psalms: Record<string, Psalm> = {};
  const conflicts: string[] = [];
  const parsePsalms = (main: string) => {
    const body = section(main, "Psalms");
    const re =
      /<h3 class="officeps"[^>]*>([\s\S]*?)<\/h3>|<div class="verse"[^>]*>([\s\S]*?)<\/div>/g;
    let current: string | null = null;
    let title: string | null = null;
    for (const m of body.matchAll(re)) {
      if (m[1] !== undefined) {
        const heading = inline(m[1]);
        const match = heading.match(/^Psalm\s+(\d+)/);
        if (match) {
          current = match[1];
          title =
            heading.replace(/^Psalm\s+\d+[:.]?\s*/, "").replace(/\.$/, "") ||
            null;
        } else {
          title = heading;
        }
        continue;
      }
      const verse = clean(m[2]);
      if (!current || verse.startsWith("Glory be")) continue;
      const vm = verse.match(/^(\d+)\s+([\s\S]*)$/);
      const number = vm ? vm[1] : "1";
      const text = vm ? vm[2] : verse;
      if (!psalms[current])
        psalms[current] = { parts: [{ title, verses: {} }] };
      const psalm = psalms[current];
      if (psalm.parts[0].title === null && title) psalm.parts[0].title = title;
      const existing = psalm.parts[0].verses[number];
      if (existing && existing !== text) {
        conflicts.push(`Psalm ${current}:${number}`);
      } else {
        psalm.parts[0].verses[number] = text;
      }
    }
  };
  for (const main of [...mp, ...ep]) parsePsalms(main);

  const litanyBody = section(reference, "Litany");
  const litanyLines = [
    ...litanyBody.matchAll(/<p([^>]*)>([\s\S]*?)<\/p>/g),
  ].map((m) => ({
    kind: !m[1].trim()
      ? "rubric"
      : /class="pre-response"/.test(m[1])
        ? "supplication"
        : "response",
    text: clean(m[2]),
  }));

  const source = `${SITE}/mp.php?date=YYYY-MM-DD`;
  const meta = (title: string, sources: string[], caveats: string[]): Meta => ({
    edition: "1662ie",
    title,
    source,
    retrieved: RETRIEVED,
    sources,
    caveats,
  });
  const attrs = [
    "Speaker attribution is inferred from the two-column versicle layout, not from markup.",
    "Small caps spans in the psalter are preserved as plain text.",
    "Scripture lessons are not part of this licensed shell and are not vendored.",
  ];

  await writeJson("office-text/offices.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - Daily Office fixed texts",
      urls.slice(0, 8),
      attrs,
    ),
    common: {
      exhortation,
      confession,
      absolution_priest: inline(qaBlocks(reference)[0] ?? ""),
      lords_prayer: lordsPrayer,
      lords_prayer_opening: lordsPrayerOpening,
      apostles_creed: apostlesCreed,
      athanasian_creed: athanasianCreed,
      grace: other.find((c) => c.title === "2 Corinthians 13:14")?.text ?? "",
      gloria_patri: gloria,
      openingSentences: sentences,
      suffrages,
      venite: {
        title: "Venite, exultemus Domino",
        rubric: "Psalm 95",
        text: veniteText.join("\n"),
      },
      prayers: other
        .filter((c) => c.title !== "2 Corinthians 13:14")
        .map((c) => ({
          id: c.title
            .toLowerCase()
            .replace(/[^a-z]+/g, "-")
            .replace(/^-|-$/g, ""),
          title: c.title,
          text: c.text,
        })),
    },
    offices: [
      {
        id: "morning",
        name: "The Order for Morning Prayer, Daily throughout the Year",
        openingVersicles,
        preces,
        canticles: {
          afterFirst: benedicite.length
            ? ["te-deum", "benedicite"]
            : ["te-deum"],
          afterSecond: ["benedictus"],
        },
      },
      {
        id: "evening",
        name: "The Order for Evening Prayer, Daily throughout the Year",
        openingVersicles,
        preces,
        canticles: {
          afterFirst: ["magnificat"],
          afterSecond: ["nunc-dimittis"],
        },
      },
    ],
  });

  await writeJson("office-text/canticles.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - Canticles",
      urls.slice(0, 8),
      attrs,
    ),
    canticles: [
      {
        id: "te-deum",
        title: "Te Deum Laudamus",
        text: morningCanticles.join("\n"),
      },
      ...(benedicite.length
        ? [
            {
              id: "benedicite",
              title: "Benedicite, omnia opera Domini",
              text: benedicite.join("\n"),
            },
          ]
        : []),
      {
        id: "benedictus",
        title: "Benedictus",
        text: verseBlocks(section(reference, "Benedictus")).join("\n"),
      },
      {
        id: "magnificat",
        title: "Magnificat",
        text: eveningCanticles.join("\n"),
      },
      {
        id: "nunc-dimittis",
        title: "Nunc Dimittis",
        text: verseBlocks(section(epReference, "Nunc dimittis")).join("\n"),
      },
    ],
  });

  const eveningCollects = collectBlocks(
    qaBlocks(section(epReference, "Collects"))[0] ?? "",
  );
  // SAFETY: the filter below removes every entry without both title and text.
  const fixedCollects = [
    {
      id: "morning-peace",
      office: "morning",
      ...collects.find((c) => c.title === "Collect for Peace"),
    },
    {
      id: "morning-grace",
      office: "morning",
      ...collects.find((c) => c.title === "Collect for Grace"),
    },
    {
      id: "evening-peace",
      office: "evening",
      ...eveningCollects.find((c) => c.title === "Collect for Peace"),
    },
    {
      id: "evening-grace",
      office: "evening",
      ...eveningCollects.find(
        (c) => c.title === "Collect for Aid against All Perils",
      ),
    },
  ].filter((c) => c.title && c.text) as {
    id: string;
    office: string;
    title: string;
    text: string;
  }[];

  await writeJson("office-text/collects.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - Fixed Daily Collects",
      urls.slice(0, 8),
      attrs,
    ),
    collects: fixedCollects,
  });

  await writeJson("office-text/collects-proper.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - Proper Collects",
      urls,
      [
        ...attrs,
        "Proper names come from the page's liturgical label because the collect heading only says Collect of the Day.",
      ],
    ),
    collects: propers,
  });

  await writeJson("office-text/prayers-thanksgivings.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - Prayers and Thanksgivings",
      urls.slice(0, 8),
      attrs,
    ),
    rubric:
      "Upon several occasions, to be used before the two final Prayers of the Litany, or of Morning and Evening Prayer.",
    prayers: other
      .filter(
        (c) =>
          c.title !== "A General Thanksgiving" &&
          c.title !== "2 Corinthians 13:14",
      )
      .map((c) => ({
        id: c.title
          .toLowerCase()
          .replace(/[^a-z]+/g, "-")
          .replace(/^-|-$/g, ""),
        title: c.title,
        text: c.text,
      })),
    thanksgivings: other
      .filter((c) => c.title === "A General Thanksgiving")
      .map((c) => ({
        id: "general-thanksgiving",
        title: c.title,
        text: c.text,
      })),
  });

  await writeJson("office-text/litany.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - The Litany",
      urls.slice(0, 8),
      [
        ...attrs,
        "Harvested from the authorized MP page; the app surfaces it as the IE Litany.",
      ],
    ),
    lines: litanyLines,
  });

  // SAFETY: this is the checked-in public-domain table, whose days map holds morning and evening arrays.
  const cycle = JSON.parse(
    await readFile(
      path.join(
        "src",
        "lib",
        "content",
        "vendor",
        "bcp1662",
        "psalter-cycle.json",
      ),
      "utf8",
    ),
  ) as { days: Record<string, CycleDay> };
  await writeJson("psalter-cycle.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - Monthly Psalter Cycle",
      ["src/lib/content/vendor/bcp1662/psalter-cycle.json"],
      [
        "The IE daily Table of Lessons is the original 1662 one, so these public-domain appointment tables are reused unchanged.",
      ],
    ),
    days: cycle.days,
  });

  const covered = Object.keys(psalms)
    .map(Number)
    .sort((a, b) => a - b);
  const missing = Array.from({ length: 150 }, (_, i) => i + 1).filter(
    (n) => !covered.includes(n),
  );
  await writeJson("psalter.json", {
    meta: meta(
      "1662 Book of Common Prayer, International Edition - Psalter",
      urls,
      [
        ...attrs,
        `Coverage: ${covered.length}/150 psalms.`,
        conflicts.length
          ? `Text conflicts, first reading kept: ${uniqueBy(conflicts, (c) => c).join(", ")}`
          : "No verse text conflicts between dates.",
      ],
    ),
    ...Object.fromEntries(covered.map((n) => [String(n), psalms[String(n)]])),
  });

  const log = [
    `Harvest on ${RETRIEVED}`,
    `MP dates: ${mpDates.length}, EP dates: ${epDates.length}`,
    ...urls,
    `Psalms covered: ${covered.length}/150`,
    `Missing: ${missing.join(", ") || "none"}`,
    `Verse conflicts: ${uniqueBy(conflicts, (c) => c).join(", ") || "none"}`,
    "Parsing rules: main-rect doh divs split sections; qa divs hold versicles and collects; verse divs hold canticle and psalm lines; scap spans become plain text; two-column br pairs map to minister/people lines.",
  ].join("\n");
  await writeFile(path.join(OUT, "extract.log"), `${log}\n`);

  console.log(
    `wrote IE vendor data: ${mpDates.length} MP, ${epDates.length} EP, ${sentences.length} sentences, ${propers.length} propers, ${covered.length}/150 psalms, ${conflicts.length} conflicts`,
  );
  if (missing.length) console.log(`missing psalms: ${missing.join(", ")}`);
}

await main();
