#!/usr/bin/env bun
/**
 * Report imports of src/lib/content/vendor/** from outside edition modules.
 *
 * The dependency direction allows vendor data to reach the app only through
 * the owning edition module (src/lib/content/<edition>/). Everything else is a
 * violation that should be replaced by an edition accessor.
 *
 * Known importers are listed in ALLOWLIST so the report stays readable and the
 * list can shrink as importers move behind edition accessors. Default mode
 * only reports; pass --strict to fail when a non-allowlisted import appears.
 *
 * Usage: bun scripts/check-vendor-imports.ts [--strict]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { projectPath, ROOT } from "./shared";

const STRICT = process.argv.includes("--strict");

const SRC = projectPath("src");
const VENDOR = projectPath("src", "lib", "content", "vendor");
const EDITION_ROOTS = [
  "bcp1662",
  "bcp1662ie",
  "bcp1928",
  "bcp1962",
  "bcp1979",
].map((edition) => projectPath("src", "lib", "content", edition));

// known importers, one entry per file; the list shrinks as each file moves
// behind an edition accessor. the baseline is green under --strict, so a new
// entry here is a deliberate decision and any other importer fails strict.
const ALLOWLIST = new Set([
  // ui and screens
  // calendar
  "src/lib/calendar/lesserFeasts.ts",
  // office composition
  // shared aggregators
  // scripture owner modules and their prefetch consumer
  "src/lib/content/kjv.ts",
  "src/lib/content/kjva.ts",
  "src/lib/content/web.ts",
  "src/lib/content/prefetchScripture.ts",
  "src/lib/content/lessonPassages.ts",
]);

// content tests stay in one folder by policy and may import vendor directly
const TEST_DIR = "src/lib/content/__tests__/";

type Finding = { file: string; target: string; allowed: boolean };

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (/\.tsx?$/.test(entry.name)) files.push(full);
  }
  return files;
}

function isInside(file: string, dir: string): boolean {
  const rel = path.relative(dir, file);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function specifiers(source: string): string[] {
  const pattern =
    /(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*)["']([^"']+)["']/g;
  return [...source.matchAll(pattern)].map((match) => match[1]);
}

async function main(): Promise<void> {
  const findings: Finding[] = [];
  for (const file of await walk(SRC)) {
    if (
      isInside(file, VENDOR) ||
      EDITION_ROOTS.some((root) => isInside(file, root))
    ) {
      continue;
    }
    const source = await readFile(file, "utf8");
    const relative = path.relative(ROOT, file);
    for (const specifier of specifiers(source)) {
      if (!specifier.startsWith(".")) continue;
      const target = path.resolve(path.dirname(file), specifier);
      if (!isInside(target, VENDOR)) continue;
      findings.push({
        file: relative,
        target: path.relative(SRC, target),
        allowed: ALLOWLIST.has(relative) || relative.startsWith(TEST_DIR),
      });
    }
  }

  const violations = findings.filter((finding) => !finding.allowed);
  for (const finding of findings) {
    const tag = finding.allowed ? "allowed" : "VIOLATION";
    console.log(`${tag} ${finding.file} -> ${finding.target}`);
  }
  console.log(
    `\n${findings.length} vendor imports in ${new Set(findings.map((f) => f.file)).size} files, ${violations.length} outside the allowlist`,
  );

  if (STRICT && violations.length > 0) process.exitCode = 1;
}

await main();
