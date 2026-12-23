import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = join(import.meta.dir, "..");

const KJV_USFM_URL = "https://ebible.org/Scriptures/eng-kjv_usfm.zip";

// the KJV USFM source, shared by the KJV and KJVA generators: downloaded
// once into the tmp cache and extracted there
export async function ensureKjvUsfmSource(): Promise<string> {
  const cacheDir = join(tmpdir(), "bcp-kjv-usfm");
  const zipPath = join(cacheDir, "eng-kjv_usfm.zip");
  const extractedDir = join(cacheDir, "eng-kjv_usfm");
  await mkdir(cacheDir, { recursive: true });
  if (!existsSync(join(extractedDir, "41-TOBeng-kjv.usfm"))) {
    if (!existsSync(zipPath)) {
      const res = await fetch(KJV_USFM_URL);
      if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
      await writeFile(zipPath, Buffer.from(await res.arrayBuffer()));
    }
    await rm(extractedDir, { recursive: true, force: true });
    await mkdir(extractedDir, { recursive: true });
    const unzip = Bun.spawnSync([
      "unzip",
      "-o",
      "-q",
      zipPath,
      "-d",
      extractedDir,
    ]);
    if (unzip.exitCode !== 0) {
      throw new Error(`unzip failed: ${unzip.stderr?.toString()}`);
    }
  }
  return extractedDir;
}

export function projectPath(...parts: string[]): string {
  return join(ROOT, ...parts);
}

export async function readProjectText(...parts: string[]): Promise<string> {
  return readFile(projectPath(...parts), "utf8");
}

export async function readProjectJson<T>(...parts: string[]): Promise<T> {
  const source = await readProjectText(...parts);
  // SAFETY: callers read known project JSON files and validate the fields they use.
  return JSON.parse(source) as T;
}

export async function readPackageVersion(): Promise<string> {
  const pkg = await readProjectJson<{ version: string }>("package.json");
  return pkg.version;
}
