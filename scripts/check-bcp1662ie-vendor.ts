#!/usr/bin/env bun
/**
 * validate the vendored IE Daily Office text.
 *
 * checks JSON/minified parity, the license marker on every file, required
 * texts, canticle references, proper collect uniqueness, and psalm coverage.
 * this does not re-fetch the source site; see PROVENANCE.md and extract.log.
 *
 * usage: bun scripts/check-bcp1662ie-vendor.ts
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const base = path.join("src", "lib", "content", "vendor", "bcp1662ie");
const creditLine =
  "From The 1662 Book of Common Prayer: International Edition (IVP Academic, 2021). All rights to new material and updated language reserved.";
const productLink = "https://www.ivpress.com/the-1662-book-of-common-prayer";

// biome-ignore lint/suspicious/noExplicitAny: script-level JSON parsing of heterogeneous vendor files
async function readJson(name: string): Promise<any> {
  return JSON.parse(await readFile(path.join(base, name), "utf8"));
}

function fail(msg: string, failures: string[]) {
  failures.push(msg);
}

async function main() {
  const failures: string[] = [];
  const entries = await readdir(base, { recursive: true });
  const jsonNames = entries
    .filter((e) => e.endsWith(".json") && !e.endsWith(".min.json"))
    .sort();
  if (jsonNames.length === 0) fail("no vendor JSON files found", failures);

  const dirs = new Set<string>();
  for (const name of jsonNames) {
    const pretty = await readJson(name);
    const minName = name.replace(/\.json$/, ".min.json");
    if (!entries.includes(minName)) {
      fail(`${minName} missing`, failures);
    } else {
      const min = await readJson(minName);
      if (JSON.stringify(pretty) !== JSON.stringify(min)) {
        fail(`${minName} does not match ${name}`, failures);
      }
    }
    const meta = pretty?.meta;
    if (meta?.edition !== "1662ie")
      fail(`${name}: meta.edition !== 1662ie`, failures);
    if (!meta?.title) fail(`${name}: meta.title missing`, failures);
    if (!meta?.source) fail(`${name}: meta.source missing`, failures);
    if (!meta?.retrieved) fail(`${name}: meta.retrieved missing`, failures);

    const dir = path.dirname(name);
    dirs.add(dir === "." ? "" : dir);
  }

  for (const dir of dirs) {
    const readmePath = path.join(base, dir, "README.md");
    let readme: string;
    try {
      readme = await readFile(readmePath, "utf8");
    } catch {
      fail(`${path.join(dir, "README.md")} missing`, failures);
      continue;
    }
    if (!readme.includes("LICENSE NOTICE")) {
      fail(`${path.join(dir, "README.md")} missing LICENSE NOTICE`, failures);
    }
    if (!readme.includes("not covered by the repository MIT license")) {
      fail(
        `${path.join(dir, "README.md")} missing non-MIT statement`,
        failures,
      );
    }
  }

  const offices = await readJson("office-text/offices.json");
  const common = offices?.common ?? {};
  for (const key of [
    "exhortation",
    "confession",
    "absolution_priest",
    "lords_prayer",
    "lords_prayer_opening",
    "apostles_creed",
    "athanasian_creed",
    "grace",
    "gloria_patri",
  ]) {
    if (typeof common[key] !== "string" || !common[key].trim()) {
      fail(`offices.common.${key} missing`, failures);
    }
  }
  if (
    !Array.isArray(common.openingSentences) ||
    common.openingSentences.length === 0
  ) {
    fail("offices.common.openingSentences missing/empty", failures);
  }
  if (!Array.isArray(common.suffrages) || common.suffrages.length === 0) {
    fail("offices.common.suffrages missing/empty", failures);
  }
  const officeIds = (offices?.offices ?? []).map((o: { id?: string }) => o.id);
  for (const id of ["morning", "evening"]) {
    const office = (offices?.offices ?? []).find(
      (o: { id?: string }) => o.id === id,
    );
    if (!office) {
      fail(`offices missing ${id}`, failures);
      continue;
    }
    if (
      !Array.isArray(office.openingVersicles) ||
      !office.openingVersicles.length
    ) {
      fail(`offices.${id}.openingVersicles missing/empty`, failures);
    }
    if (!Array.isArray(office.preces) || !office.preces.length) {
      fail(`offices.${id}.preces missing/empty`, failures);
    }
  }
  if (officeIds.length !== 2)
    fail(`expected 2 offices, got ${officeIds.length}`, failures);

  const canticles = await readJson("office-text/canticles.json");
  const canticleIds = new Set(
    (canticles?.canticles ?? []).map((c: { id: string }) => c.id),
  );
  for (const id of ["te-deum", "benedictus", "magnificat", "nunc-dimittis"]) {
    if (!canticleIds.has(id)) fail(`canticles missing ${id}`, failures);
  }
  for (const office of offices?.offices ?? []) {
    for (const slot of ["afterFirst", "afterSecond"] as const) {
      for (const id of office.canticles?.[slot] ?? []) {
        if (!canticleIds.has(id)) {
          fail(
            `office ${office.id} references unknown canticle ${id}`,
            failures,
          );
        }
      }
    }
  }
  for (const canticle of canticles?.canticles ?? []) {
    if (typeof canticle.text !== "string" || !canticle.text.trim()) {
      fail(`canticle ${canticle.id} has no text`, failures);
    }
  }

  const collects = await readJson("office-text/collects.json");
  for (const id of [
    "morning-peace",
    "morning-grace",
    "evening-peace",
    "evening-grace",
  ]) {
    const collect = (collects?.collects ?? []).find(
      (c: { id: string }) => c.id === id,
    );
    if (!collect?.text) fail(`collects missing ${id}`, failures);
  }
  const collectIds = collects?.collects.map((c: { id: string }) => c.id);
  if (new Set(collectIds).size !== collectIds.length) {
    fail("duplicate fixed collect ids", failures);
  }

  const propers = await readJson("office-text/collects-proper.json");
  const properKeys = (propers?.collects ?? []).map(
    (c: { name: string; date: string }) => `${c.name}|${c.date}`,
  );
  if (new Set(properKeys).size !== properKeys.length) {
    fail("duplicate proper collect name/date", failures);
  }
  for (const proper of propers?.collects ?? []) {
    if (!proper.name || !proper.text)
      fail("proper collect missing name or text", failures);
  }

  const prayers = await readJson("office-text/prayers-thanksgivings.json");
  if (
    !Array.isArray(prayers?.thanksgivings) ||
    !prayers.thanksgivings.some(
      (p: { id?: string }) => p.id === "general-thanksgiving",
    )
  ) {
    fail("prayers-thanksgivings missing general-thanksgiving", failures);
  }

  const litany = await readJson("office-text/litany.json");
  if (!Array.isArray(litany?.lines) || litany.lines.length === 0) {
    fail("litany lines missing/empty", failures);
  }

  const psalter = await readJson("psalter.json");
  const psalmKeys = Object.keys(psalter)
    .filter((k) => /^\d+$/.test(k))
    .map(Number)
    .sort((a, b) => a - b);
  const expected = Array.from({ length: 150 }, (_, i) => i + 1);
  if (JSON.stringify(psalmKeys) !== JSON.stringify(expected)) {
    fail(
      `psalter has ${psalmKeys.length} numeric psalms, expected 150`,
      failures,
    );
  }
  for (const key of psalmKeys) {
    const psalm = psalter[String(key)];
    const verses = psalm?.parts?.[0]?.verses ?? {};
    const numbers = Object.keys(verses)
      .map(Number)
      .sort((a, b) => a - b);
    if (numbers.length === 0) {
      fail(`psalm ${key} has no verses`, failures);
      continue;
    }
    if (
      JSON.stringify(numbers) !== JSON.stringify(numbers.map((_, i) => i + 1))
    ) {
      fail(`psalm ${key} verse numbers are not contiguous from 1`, failures);
    }
    for (const text of Object.values(verses)) {
      if (typeof text !== "string" || !text.trim()) {
        fail(`psalm ${key} has an empty verse`, failures);
      }
    }
  }

  const cycle = await readJson("psalter-cycle.json");
  const dayKeys = Object.keys(cycle?.days ?? {});
  if (dayKeys.length !== 30)
    fail(`psalter-cycle has ${dayKeys.length} days, expected 30`, failures);
  for (const day of dayKeys) {
    const entry = cycle.days[day];
    if (!Array.isArray(entry?.morning) || !Array.isArray(entry?.evening)) {
      fail(`psalter-cycle day ${day} missing slots`, failures);
    }
  }

  const notices = await readFile(
    path.join("public", "licenses", "THIRD-PARTY-NOTICES.txt"),
    "utf8",
  );
  if (!notices.includes("1662 Book of Common Prayer, International Edition")) {
    fail("third-party notices missing IE section", failures);
  }
  if (!notices.includes(creditLine))
    fail("third-party notices missing credit line", failures);
  if (!notices.includes(productLink))
    fail("third-party notices missing product link", failures);

  if (failures.length) {
    console.error(`bcp1662ie vendor check failed (${failures.length}):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(
    `bcp1662ie vendor ok: ${jsonNames.length} JSON files, 150 psalms`,
  );
}

await main();
