// vendors the ui icon subset from lucide into a data module so the bundler
// resolves only the glyphs the app uses. run `bun tools/icons/vendor-lucide.mjs`
// after bumping lucide to refresh the file.
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ICONS = {
  Book: "book-open",
  Bookmark: "bookmark",
  Calendar: "calendar",
  Check: "check",
  ChevronLeft: "chevron-left",
  ChevronRight: "chevron-right",
  Clock: "clock",
  Coffee: "coffee",
  Copy: "copy",
  Cross: "cross",
  Crown: "crown",
  DeviceDesktop: "monitor",
  DeviceLaptop: "laptop",
  Download: "download",
  FileText: "file-text",
  Help: "circle-question-mark",
  InfoCircle: "info",
  LayoutSidebar: "panel-left",
  LayoutSidebarRight: "panel-right",
  List: "list",
  Moon: "moon",
  Printer: "printer",
  Search: "search",
  Settings: "settings",
  Sparkles: "sparkles",
  Star: "star",
  Sun: "sun",
  Typography: "type",
  WifiOff: "wifi-off",
  X: "x",
};

// icons not shipped by lucide; kept as static glyph data
const EXTRA = {
  Bible: [
    ["path", { d: "M19 4v16h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12" }],
    ["path", { d: "M19 16h-12a2 2 0 0 0 -2 2" }],
    ["path", { d: "M12 7v6" }],
    ["path", { d: "M10 9h4" }],
  ],
  BrandGithub: [
    [
      "path",
      {
        d: "M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5",
      },
    ],
  ],
  BrandDiscord: [
    ["path", { d: "M8 12a1 1 0 1 0 2 0a1 1 0 0 0 -2 0" }],
    ["path", { d: "M14 12a1 1 0 1 0 2 0a1 1 0 0 0 -2 0" }],
    [
      "path",
      {
        d: "M15.5 17c0 1 1.5 3 2 3c1.5 0 2.833 -1.667 3.5 -3c.667 -1.667 .5 -5.833 -1.5 -11.5c-1.457 -1.015 -3 -1.34 -4.5 -1.5l-.972 1.923a11.913 11.913 0 0 0 -4.053 0l-.975 -1.923c-1.5 .16 -3.043 .485 -4.5 1.5c-2 5.667 -2.167 9.833 -1.5 11.5c.667 1.333 2 3 3.5 3c.5 0 2 -2 2 -3",
      },
    ],
    ["path", { d: "M7 16.5c3.5 1 6.5 1 10 0" }],
  ],
  Music: [
    ["path", { d: "M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" }],
    ["path", { d: "M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" }],
    ["path", { d: "M9 17v-13h10v13" }],
    ["path", { d: "M9 8h10" }],
  ],
  Share2: [
    [
      "path",
      {
        d: "M8 9h-1a2 2 0 0 0 -2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-8a2 2 0 0 0 -2 -2h-1",
      },
    ],
    ["path", { d: "M12 14v-11" }],
    ["path", { d: "M9 6l3 -3l3 3" }],
  ],
};

const root = new URL("../..", import.meta.url).pathname;
const iconsDir = join(root, "node_modules/lucide/dist/esm/icons");
const out = join(root, "src/components/shell/icons.lucide.generated.ts");

function cleanAttrs(attrs) {
  const out = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (v === true) out[k] = true;
    else out[k] = String(v);
  }
  return out;
}

const entries = [];
for (const [name, file] of Object.entries(ICONS)) {
  const mod = await import(join(iconsDir, `${file}.mjs`));
  const node = mod.default;
  if (!Array.isArray(node)) {
    throw new Error(`${file} did not export a lucide icon node`);
  }
  const glyph = node.map(([tag, attrs]) => [tag, cleanAttrs(attrs)]);
  entries.push([name, glyph]);
}
for (const [name, glyph] of Object.entries(EXTRA)) {
  entries.push([name, glyph]);
}
entries.sort((a, b) => a[0].localeCompare(b[0]));

const body =
  `// generated from lucide by tools/icons/vendor-lucide.mjs; do not hand-edit\n` +
  `export type IconNode = [string, Record<string, string | true>];\n\n` +
  `export const GLYPHS: Record<string, IconNode[]> = ${JSON.stringify(
    Object.fromEntries(entries),
    null,
    2,
  )};\n`;

const prev = await readFile(out, "utf8").catch(() => "");
await writeFile(out, body);
execFileSync("bunx", ["biome", "format", "--write", out], { stdio: "ignore" });
const formatted = await readFile(out, "utf8");
if (prev !== formatted) {
  console.log(`wrote ${entries.length} glyphs to ${out}`);
} else {
  console.log(`up to date (${entries.length} glyphs)`);
}
