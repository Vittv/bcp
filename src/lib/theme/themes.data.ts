import type { ThemeDefinition, ThemeId } from "./themes";
import type { ThemeTokens } from "./tokens";

const WinchesterLight: ThemeTokens = {
  bg: "#e0dbd0",
  // shell tone: between the page and the chip surface, so the UI reads a
  // shade darker than the reading body
  chrome: "#d8d2c6",
  bgRaised: "#ece7dd",
  inputBg: "#ece7dd",
  surface: "#c8c0b2",
  surfaceSoft: "#d3cdc0",
  chromeHover: "#c8c0b2",
  // button plate: resting controls read as touchable without leaning on
  // their borders
  controlHover: "#c1b9aa",
  selectedBg: "#ece7dd",
  // keycap fill: recessed, darker than the surface
  keyBg: "rgba(44, 32, 32, 0.09)",
  todayBg: "rgba(122, 48, 64, 0.16)",

  border: "#cbc5bb",
  borderContent: "#a59d92",
  borderFaint: "rgba(44, 32, 32, 0.09)",

  text: "#2c2020",
  textSecondary: "#6b6159",
  onAccent: "#f6f1e8",

  accent: "#7a3040",

  // link-hint badge: wine chip with light text reads best on the light page
  hintBg: "#7a3040",
  hintText: "#f2ece4",

  scrollbar: "#a09589",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(20, 15, 15, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#3a68af",
    purple: "#7440ab",
    white: "#a3a3a3",
    gold: "#bb851b",
    green: "#52803a",
    red: "#a63d55",
    black: "#303035",
  },
  seasonRing: "rgba(44, 32, 32, 0.35)",
};

const WinchesterDark: ThemeTokens = {
  bg: "#1b191a",
  // shell tone: between the page and the chip surface, so the UI reads a
  // shade lighter than the reading body
  chrome: "#211f20",
  bgRaised: "#262425",
  inputBg: "#1f1d1f",
  surface: "#353133",
  surfaceSoft: "#262325",
  chromeHover: "#2b2829",
  controlHover: "#3a3638",
  selectedBg: "#262425",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(200, 95, 139, 0.30)",

  border: "#333034",
  borderContent: "#545053",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#d4d0d3",
  textSecondary: "#8d8985",
  onAccent: "#f6f1e8",

  accent: "#c85f8b",

  // link-hint badge: dark chip with pink text on the dark page
  hintBg: "#1b191a",
  hintText: "#c85f8b",

  scrollbar: "#5a5759",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(20, 15, 15, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#7e98e8",
    purple: "#6b4e97",
    white: "#cdcdcd",
    gold: "#f3be7c",
    green: "#7fa563",
    red: "#d8647e",
    black: "#3a3a3a",
  },
  seasonRing: "#00000055",
};

// Canterbury: the blue field and gold device of the Anglican Communion flag.
// the hues follow the flag's ultramarine and gold, held below brand saturation
// so long reading stays comfortable; the light page keeps a deeper gold accent.
const CanterburyLight: ThemeTokens = {
  bg: "#e2eaf6",
  chrome: "#d6e1f1",
  bgRaised: "#eef3fb",
  inputBg: "#eef3fb",
  surface: "#cbd8ed",
  surfaceSoft: "#cfdcef",
  chromeHover: "#cbd8ed",
  controlHover: "#b2c3dd",
  selectedBg: "#dfe8f6",
  keyBg: "rgba(26, 46, 86, 0.09)",
  todayBg: "rgba(150, 124, 55, 0.2)",

  border: "#bccae0",
  borderContent: "#8493ad",
  borderFaint: "rgba(26, 46, 86, 0.09)",

  text: "#1c2840",
  textSecondary: "#5d6a83",
  onAccent: "#fff9e8",

  accent: "#8a6414",

  hintBg: "#8a6414",
  hintText: "#fff9e8",

  scrollbar: "#94a2bb",

  scrim: "rgba(16, 20, 30, 0.5)",
  shadowColor: "#000000",
  shadowSoft: "rgba(26, 46, 86, 0.35)",
  shadowStrong: "rgba(16, 20, 30, 0.5)",
  panelShadow: "rgba(26, 46, 86, 0.18)",

  danger: "#b5363e",
  dangerText: "#ffffff",

  season: {
    blue: "#4a6699",
    purple: "#7a6396",
    white: "#b4b7bb",
    gold: "#a89147",
    green: "#5c7a60",
    red: "#a05a62",
    black: "#2f333b",
  },
  seasonRing: "rgba(26, 46, 86, 0.35)",
};
const CanterburyDark: ThemeTokens = {
  bg: "#181b2f",

  chrome: "#1d2034",
  bgRaised: "#262a3e",
  inputBg: "#202436",
  surface: "#282d3f",
  surfaceSoft: "#212638",
  chromeHover: "#25293c",
  controlHover: "#34394c",
  selectedBg: "#2f3447",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(212, 179, 86, 0.2)",

  border: "#3f475c",
  borderContent: "#778095",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#e7e9f2",
  textSecondary: "#a6adb8",
  onAccent: "#171927",

  accent: "#d4b356",

  hintBg: "#181b2f",
  hintText: "#d4b356",

  scrollbar: "#5f6677",

  scrim: "rgba(0, 0, 0, 0.6)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.45)",
  shadowStrong: "rgba(0, 0, 0, 0.6)",
  panelShadow: "rgba(10, 14, 32, 0.45)",

  danger: "#cf5a63",
  dangerText: "#ffffff",

  season: {
    blue: "#758fbb",
    purple: "#9b8acc",
    white: "#d9dded",
    gold: "#d9bf72",
    green: "#86a894",
    red: "#c98b96",
    black: "#3a425e",
  },
  seasonRing: "#00000066",
};

// Oxford: blue-grey surfaces with a saturated azure accent that stays legible
// on either page.
const OxfordLight: ThemeTokens = {
  bg: "#e7eaef",
  chrome: "#dde1e8",
  bgRaised: "#f1f3f7",
  inputBg: "#f1f3f7",
  surface: "#d3d8e1",
  surfaceSoft: "#d7dbe4",
  chromeHover: "#d3d8e1",
  controlHover: "#c1c8d3",
  selectedBg: "#e3e7ee",
  keyBg: "rgba(30, 41, 59, 0.09)",
  todayBg: "rgba(47, 95, 208, 0.16)",

  border: "#ccd2dc",
  borderContent: "#9aa3b2",
  borderFaint: "rgba(30, 41, 59, 0.09)",

  text: "#1e293b",
  textSecondary: "#5b6678",
  onAccent: "#f8fafc",

  accent: "#2f5fd0",

  // link-hint badge: azure chip with near-white text
  hintBg: "#2f5fd0",
  hintText: "#eef2fb",

  scrollbar: "#98a2b3",

  scrim: "rgba(15, 23, 42, 0.45)",
  shadowColor: "#0f172a",
  shadowSoft: "rgba(15, 23, 42, 0.35)",
  shadowStrong: "rgba(15, 23, 42, 0.45)",
  panelShadow: "rgba(15, 23, 42, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#2f5fd0",
    purple: "#6d28d9",
    white: "#94a3b8",
    gold: "#b45309",
    green: "#15803d",
    red: "#be123c",
    black: "#334155",
  },
  seasonRing: "rgba(30, 41, 59, 0.35)",
};

const OxfordDark: ThemeTokens = {
  bg: "#12161c",
  chrome: "#141920",
  bgRaised: "#1b212b",
  inputBg: "#161b22",
  surface: "#212730",
  surfaceSoft: "#1c222a",
  chromeHover: "#1e232c",
  controlHover: "#2b333f",
  selectedBg: "#1b212b",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(110, 168, 254, 0.30)",

  border: "#2a323d",
  borderContent: "#4b5563",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#cbd5e1",
  textSecondary: "#8b95a5",
  onAccent: "#f8fafc",

  accent: "#6ea8fe",

  // link-hint badge: near-black chip with a bright azure glyph
  hintBg: "#12161c",
  hintText: "#6ea8fe",

  scrollbar: "#4b5563",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(9, 12, 17, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#7ea6ff",
    purple: "#a78bfa",
    white: "#cbd5e1",
    gold: "#f3be7c",
    green: "#86c07a",
    red: "#f1748c",
    black: "#475569",
  },
  seasonRing: "#00000055",
};

// Vague: soft, low-contrast greys and desaturated pastels with a periwinkle
// accent. the dark set is drawn directly from the palette (black page, graphite
// surfaces, iris accent); the light set is a derived companion that keeps the
// same muted hues on a cool off-white page.
const VagueLight: ThemeTokens = {
  bg: "#e5e5e7",
  chrome: "#dcdce1",
  bgRaised: "#eeeeef",
  inputBg: "#eeeeef",
  surface: "#d3d3db",
  surfaceSoft: "#d5d5dd",
  chromeHover: "#d3d3db",
  controlHover: "#9b9baa",
  selectedBg: "#e7e7ea",
  keyBg: "rgba(20, 20, 21, 0.08)",
  todayBg: "rgba(79, 99, 196, 0.14)",

  border: "#c7c7cc",
  borderContent: "#8d8d96",
  borderFaint: "rgba(20, 20, 21, 0.08)",

  text: "#23232b",
  textSecondary: "#4f4f56",
  onAccent: "#f7f7fb",

  accent: "#4f63c4",

  hintBg: "#4f63c4",
  hintText: "#f2f3fa",

  scrollbar: "#a3a3ad",

  scrim: "rgba(20, 20, 24, 0.42)",
  shadowColor: "#141415",
  shadowSoft: "rgba(15, 15, 20, 0.32)",
  shadowStrong: "rgba(15, 15, 20, 0.42)",
  panelShadow: "rgba(15, 15, 20, 0.16)",

  danger: "#c14a63",
  dangerText: "#ffffff",

  season: {
    blue: "#4257b0",
    purple: "#6d4f86",
    white: "#9a9aa8",
    gold: "#a8791f",
    green: "#5c7f43",
    red: "#b8425c",
    black: "#3a3a45",
  },
  seasonRing: "rgba(20, 20, 28, 0.35)",
};

const VagueDark: ThemeTokens = {
  bg: "#171719",
  chrome: "#19191e",
  bgRaised: "#1c1c24",
  inputBg: "#1c1c24",
  surface: "#272731",
  surfaceSoft: "#212129",
  chromeHover: "#23232b",
  controlHover: "#31313e",
  selectedBg: "#1c1c24",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(126, 152, 232, 0.30)",

  border: "#2c2c37",
  borderContent: "#535369",
  borderFaint: "rgba(205, 205, 205, 0.07)",

  text: "#cdcdcd",
  textSecondary: "#878787",
  onAccent: "#141415",

  accent: "#7e98e8",

  hintBg: "#141415",
  hintText: "#7e98e8",

  scrollbar: "#606079",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(5, 5, 8, 0.18)",

  danger: "#d8647e",
  dangerText: "#141415",

  season: {
    blue: "#7e98e8",
    purple: "#bb9dbd",
    white: "#cdcdcd",
    gold: "#f3be7c",
    green: "#7fa563",
    red: "#d8647e",
    black: "#606079",
  },
  seasonRing: "#00000055",
};

// Salisbury: pale Chilmark limestone under a slate-blue sky. a quiet,
// cool-neutral family.
const SalisburyLight: ThemeTokens = {
  bg: "#eceae4",
  chrome: "#e3e1d9",
  bgRaised: "#f4f3ee",
  inputBg: "#f4f3ee",
  surface: "#dbd8cd",
  surfaceSoft: "#dedcd1",
  chromeHover: "#dbd8cd",
  controlHover: "#cecbbf",
  selectedBg: "#e7e4dc",
  keyBg: "rgba(38, 40, 43, 0.09)",
  todayBg: "rgba(74, 107, 138, 0.16)",

  border: "#d3cfc5",
  borderContent: "#9a978d",
  borderFaint: "rgba(38, 40, 43, 0.09)",

  text: "#2b2f33",
  textSecondary: "#5f6360",
  onAccent: "#f6f7f8",

  accent: "#4a6b8a",

  hintBg: "#4a6b8a",
  hintText: "#eef2f6",

  scrollbar: "#a5a29a",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(20, 24, 28, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#3f6a94",
    purple: "#6a4d8f",
    white: "#9aa0a3",
    gold: "#9c7a2a",
    green: "#557452",
    red: "#a5434f",
    black: "#2c3136",
  },
  seasonRing: "rgba(38, 40, 43, 0.35)",
};

const SalisburyDark: ThemeTokens = {
  bg: "#181b1e",
  chrome: "#1b1e22",
  bgRaised: "#21252a",
  inputBg: "#1d2125",
  surface: "#272b30",
  surfaceSoft: "#22252a",
  chromeHover: "#24272c",
  controlHover: "#2f343a",
  selectedBg: "#21252a",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(127, 163, 196, 0.30)",

  border: "#2f353c",
  borderContent: "#4f565e",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#d3d6d8",
  textSecondary: "#8b9096",
  onAccent: "#10161c",

  accent: "#7fa3c4",

  hintBg: "#181b1e",
  hintText: "#7fa3c4",

  scrollbar: "#555b62",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(9, 12, 15, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#7fa3c4",
    purple: "#a98bd8",
    white: "#cdd1d3",
    gold: "#e0b368",
    green: "#86b07c",
    red: "#e07d88",
    black: "#4a5058",
  },
  seasonRing: "#00000055",
};

// York: honey Magnesian limestone lit by the Minster's cobalt Rose Window,
// named for the northern province's seat.
const YorkLight: ThemeTokens = {
  bg: "#efe6d5",
  chrome: "#e8ddc8",
  bgRaised: "#f7f0e2",
  inputBg: "#f7f0e2",
  surface: "#e0d3bc",
  surfaceSoft: "#e3d6c1",
  chromeHover: "#e0d3bc",
  controlHover: "#d4c5a8",
  selectedBg: "#ece2d0",
  keyBg: "rgba(51, 41, 28, 0.09)",
  todayBg: "rgba(47, 74, 143, 0.16)",

  border: "#d8cbb4",
  borderContent: "#a2937a",
  borderFaint: "rgba(51, 41, 28, 0.09)",

  text: "#33291c",
  textSecondary: "#6b5f4c",
  onAccent: "#f5f7fc",

  accent: "#2f4a8f",

  hintBg: "#2f4a8f",
  hintText: "#eef2fb",

  scrollbar: "#b0a184",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(35, 26, 12, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#2f4a8f",
    purple: "#6d3f8f",
    white: "#a99b82",
    gold: "#a5761a",
    green: "#5a7233",
    red: "#a63b3b",
    black: "#3a3123",
  },
  seasonRing: "rgba(51, 41, 28, 0.35)",
};

const YorkDark: ThemeTokens = {
  bg: "#1c1913",
  chrome: "#1f1c15",
  bgRaised: "#262219",
  inputBg: "#221e16",
  surface: "#2e2920",
  surfaceSoft: "#28231c",
  chromeHover: "#2a251d",
  controlHover: "#3a3326",
  selectedBg: "#262219",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(111, 143, 216, 0.30)",

  border: "#3a3322",
  borderContent: "#5c5240",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#ddd3c2",
  textSecondary: "#948a76",
  onAccent: "#10172e",

  accent: "#6f8fd8",

  hintBg: "#1c1913",
  hintText: "#6f8fd8",

  scrollbar: "#5a5140",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(15, 12, 6, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#6f8fd8",
    purple: "#b48fd8",
    white: "#d8cfbd",
    gold: "#e8b967",
    green: "#9bb56f",
    red: "#e08a7a",
    black: "#4f4738",
  },
  seasonRing: "#00000055",
};

// Chester: the city's Triassic New Red Sandstone, mottled red and white, whose
// iron-red grain gives the cathedral its famous warm, pinkish glow. the page is
// the pale weathered stone; the accent is the stone's own deep iron-red.
const ChesterLight: ThemeTokens = {
  bg: "#e9ded4",
  chrome: "#e2d5c9",
  bgRaised: "#f4ece3",
  inputBg: "#f4ece3",
  surface: "#daccbe",
  surfaceSoft: "#ddd0c2",
  chromeHover: "#daccbe",
  controlHover: "#cebeae",
  selectedBg: "#e4d8cc",
  keyBg: "rgba(58, 36, 26, 0.09)",
  todayBg: "rgba(162, 71, 42, 0.16)",

  border: "#d2c3b4",
  borderContent: "#a28f7c",
  borderFaint: "rgba(58, 36, 26, 0.09)",

  text: "#3a2a22",
  textSecondary: "#6f5b4a",
  onAccent: "#f7efe6",

  accent: "#a4472a",

  // link-hint badge: the sandstone red with light stone text
  hintBg: "#a4472a",
  hintText: "#f6ece1",

  scrollbar: "#a8927e",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(38, 22, 12, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#3f6096",
    purple: "#704a8f",
    white: "#a99a8a",
    gold: "#a8791f",
    green: "#527a4a",
    red: "#a83a2c",
    black: "#35271f",
  },
  seasonRing: "rgba(58, 36, 26, 0.35)",
};

const ChesterDark: ThemeTokens = {
  bg: "#1b1817",
  chrome: "#1e1b1a",
  bgRaised: "#262322",
  inputBg: "#201d1c",
  surface: "#2c2928",
  surfaceSoft: "#252221",
  chromeHover: "#282524",
  controlHover: "#363331",
  selectedBg: "#262322",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(198, 156, 136, 0.26)",

  border: "#37332f",
  borderContent: "#59524c",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#d6d0ca",
  textSecondary: "#98918b",
  onAccent: "#1b110d",

  // muted clay rather than the raw iron-red: the deep ground needs a gentle
  // accent, not the stone at full strength, and the page stays near-neutral
  // so the warmth lives in the accent instead of tinting every surface brown
  accent: "#c69c88",

  // link-hint badge: near-black stone with the softened sandstone as the glyph
  hintBg: "#1b1817",
  hintText: "#c69c88",

  scrollbar: "#59524c",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(12, 6, 3, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#7ea6d8",
    purple: "#b48fd8",
    white: "#d6d0ca",
    gold: "#d8b57f",
    green: "#86b07c",
    red: "#cf9d8c",
    black: "#4a3c33",
  },
  seasonRing: "#00000055",
};

// Lindisfarne: the North Sea and the Lindisfarne Gospels' gold leaf. a cool,
// luminous family built around a sea-teal accent.
const LindisfarneLight: ThemeTokens = {
  bg: "#e6ecec",
  chrome: "#d9e4e4",
  bgRaised: "#f1f5f5",
  inputBg: "#f1f5f5",
  surface: "#ccdcdc",
  surfaceSoft: "#d0dfdf",
  chromeHover: "#ccdcdc",
  controlHover: "#b8cdcd",
  selectedBg: "#dfe8e8",
  keyBg: "rgba(34, 49, 58, 0.09)",
  todayBg: "rgba(31, 122, 140, 0.16)",

  border: "#c9d6d6",
  borderContent: "#8fa3a6",
  borderFaint: "rgba(34, 49, 58, 0.09)",

  text: "#22313a",
  textSecondary: "#566a70",
  onAccent: "#f2fbfb",

  accent: "#1f7a8c",

  hintBg: "#1f7a8c",
  hintText: "#eafafc",

  scrollbar: "#93a7a9",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(12, 26, 30, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#2f6ea8",
    purple: "#6a4d8f",
    white: "#93a6a4",
    gold: "#a8811f",
    green: "#4f7f5a",
    red: "#a6424f",
    black: "#26333a",
  },
  seasonRing: "rgba(34, 49, 58, 0.35)",
};

const LindisfarneDark: ThemeTokens = {
  bg: "#0f1719",
  chrome: "#111b1d",
  bgRaised: "#172426",
  inputBg: "#142022",
  surface: "#1d2a2c",
  surfaceSoft: "#182325",
  chromeHover: "#192527",
  controlHover: "#253639",
  selectedBg: "#172426",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(86, 198, 208, 0.30)",

  border: "#24363a",
  borderContent: "#3f5a5f",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#ccd8d9",
  textSecondary: "#7f9698",
  onAccent: "#08191c",

  accent: "#56c6d0",

  hintBg: "#0f1719",
  hintText: "#56c6d0",

  scrollbar: "#3f5a5f",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(4, 14, 16, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#6cb8d8",
    purple: "#a98bd8",
    white: "#cdd8d6",
    gold: "#e0c168",
    green: "#86c79a",
    red: "#e07d88",
    black: "#3f5a5f",
  },
  seasonRing: "#00000055",
};

// Durham: weathered northern stone above the Wear, with the Prince-Bishops'
// amethyst. a purple-leaning family that sits easily with Advent and Lent.
const DurhamLight: ThemeTokens = {
  bg: "#e4e1e6",
  chrome: "#dbd8df",
  bgRaised: "#f0eef3",
  inputBg: "#f0eef3",
  surface: "#d3cfd8",
  surfaceSoft: "#d6d2db",
  chromeHover: "#d3cfd8",
  controlHover: "#c5bfcc",
  selectedBg: "#ded9e4",
  keyBg: "rgba(42, 36, 48, 0.09)",
  todayBg: "rgba(107, 63, 160, 0.16)",

  border: "#c8c2cf",
  borderContent: "#948ca2",
  borderFaint: "rgba(42, 36, 48, 0.09)",

  text: "#2a2430",
  textSecondary: "#605868",
  onAccent: "#f7f4fb",

  accent: "#6b3fa0",

  hintBg: "#6b3fa0",
  hintText: "#f0e9f8",

  scrollbar: "#a29aab",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(20, 14, 28, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#3f5ca8",
    purple: "#6b3fa0",
    white: "#9a94a4",
    gold: "#9c7a2a",
    green: "#4f7a52",
    red: "#a63b4f",
    black: "#2c2632",
  },
  seasonRing: "rgba(42, 36, 48, 0.35)",
};

const DurhamDark: ThemeTokens = {
  bg: "#17141c",
  chrome: "#1a1620",
  bgRaised: "#201b28",
  inputBg: "#1c1823",
  surface: "#2a2433",
  surfaceSoft: "#231f2b",
  chromeHover: "#25202d",
  controlHover: "#362d40",
  selectedBg: "#201b28",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(169, 139, 216, 0.30)",

  border: "#2e2738",
  borderContent: "#4d4459",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#d6d0dc",
  textSecondary: "#8b8394",
  onAccent: "#130f1a",

  accent: "#a98bd8",

  hintBg: "#17141c",
  hintText: "#a98bd8",

  scrollbar: "#4d4459",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(10, 7, 15, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#8ba0e0",
    purple: "#a98bd8",
    white: "#d8d2de",
    gold: "#e0b368",
    green: "#86b07c",
    red: "#e07d88",
    black: "#4a4256",
  },
  seasonRing: "#00000055",
};

// Iona: the machair's green and the Sound's slate. a restful Celtic family
// built around a sea-green accent.
const IonaLight: ThemeTokens = {
  bg: "#e9ece6",
  chrome: "#dfe3d9",
  bgRaised: "#f3f5f0",
  inputBg: "#f3f5f0",
  surface: "#d5dbcc",
  surfaceSoft: "#d9ded1",
  chromeHover: "#d5dbcc",
  controlHover: "#c5ceba",
  selectedBg: "#e2e6dc",
  keyBg: "rgba(38, 48, 42, 0.09)",
  todayBg: "rgba(63, 125, 106, 0.16)",

  border: "#cbd3c4",
  borderContent: "#92a08d",
  borderFaint: "rgba(38, 48, 42, 0.09)",

  text: "#26302a",
  textSecondary: "#5a685f",
  onAccent: "#f2faf6",

  accent: "#3f7d6a",

  hintBg: "#3f7d6a",
  hintText: "#eaf6f0",

  scrollbar: "#9aa894",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(14, 26, 20, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#3f6ea0",
    purple: "#6a4d8f",
    white: "#97a199",
    gold: "#a8811f",
    green: "#4f7f52",
    red: "#a6424f",
    black: "#2a332d",
  },
  seasonRing: "rgba(38, 48, 42, 0.35)",
};

const IonaDark: ThemeTokens = {
  bg: "#121815",
  chrome: "#151b18",
  bgRaised: "#1b2320",
  inputBg: "#171f1c",
  surface: "#212926",
  surfaceSoft: "#1c2421",
  chromeHover: "#1e2522",
  controlHover: "#293430",
  selectedBg: "#1b2320",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(111, 191, 159, 0.30)",

  border: "#28332e",
  borderContent: "#43544c",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#cfdad3",
  textSecondary: "#82958b",
  onAccent: "#0b1712",

  accent: "#6fbf9f",

  hintBg: "#121815",
  hintText: "#6fbf9f",

  scrollbar: "#43544c",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(5, 13, 9, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#7fa3d0",
    purple: "#a98bd8",
    white: "#cfd8d1",
    gold: "#e0c168",
    green: "#86c79a",
    red: "#e07d88",
    black: "#43544c",
  },
  seasonRing: "#00000055",
};

// Washington: the National Cathedral's grey gneiss and the crimson of its
// rose window. the American Episcopal flagship.
const WashingtonLight: ThemeTokens = {
  bg: "#e8e8ea",
  chrome: "#dfdfe2",
  bgRaised: "#f3f3f5",
  inputBg: "#f3f3f5",
  surface: "#d6d6da",
  surfaceSoft: "#dadadd",
  chromeHover: "#d6d6da",
  controlHover: "#c6c6cc",
  selectedBg: "#e1e1e5",
  keyBg: "rgba(35, 38, 43, 0.09)",
  todayBg: "rgba(143, 45, 60, 0.16)",

  border: "#cdcdd2",
  borderContent: "#98989f",
  borderFaint: "rgba(35, 38, 43, 0.09)",

  text: "#23262b",
  textSecondary: "#5d6067",
  onAccent: "#fbf3f4",

  accent: "#8f2d3c",

  hintBg: "#8f2d3c",
  hintText: "#fbeef0",

  scrollbar: "#a2a2a8",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(24, 16, 18, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#3f5ca8",
    purple: "#6a4d8f",
    white: "#9a9ea4",
    gold: "#a8791f",
    green: "#4f7a52",
    red: "#8f2d3c",
    black: "#2c3036",
  },
  seasonRing: "rgba(35, 38, 43, 0.35)",
};

const WashingtonDark: ThemeTokens = {
  bg: "#141517",
  chrome: "#17181b",
  bgRaised: "#1e2023",
  inputBg: "#1a1c1f",
  surface: "#25272a",
  surfaceSoft: "#1f2023",
  chromeHover: "#212225",
  controlHover: "#2e3236",
  selectedBg: "#1e2023",
  keyBg: "rgba(0, 0, 0, 0.32)",
  todayBg: "rgba(215, 107, 120, 0.30)",

  border: "#2b2f34",
  borderContent: "#4b5057",
  borderFaint: "rgba(255, 255, 255, 0.07)",

  text: "#d2d3d6",
  textSecondary: "#8a8d92",
  onAccent: "#16090c",

  accent: "#d76b78",

  hintBg: "#141517",
  hintText: "#d76b78",

  scrollbar: "#4b5057",

  scrim: "rgba(0, 0, 0, 0.45)",
  shadowColor: "#000000",
  shadowSoft: "rgba(0, 0, 0, 0.35)",
  shadowStrong: "rgba(0, 0, 0, 0.45)",
  panelShadow: "rgba(9, 7, 8, 0.18)",

  danger: "#e81123",
  dangerText: "#ffffff",

  season: {
    blue: "#8ba0e0",
    purple: "#a98bd8",
    white: "#d3d5d8",
    gold: "#e0b368",
    green: "#86b07c",
    red: "#d76b78",
    black: "#474c53",
  },
  seasonRing: "#00000055",
};

// St Paul's: pale Portland stone with a warm amber, distinct from Chester's rust.
const StPaulsLight: ThemeTokens = {
  ...WinchesterLight,
  bg: "#e9e6dc",
  chrome: "#e0ddd1",
  bgRaised: "#f2f0e8",
  inputBg: "#f2f0e8",
  surface: "#d8d4c6",
  surfaceSoft: "#dbd8ca",
  chromeHover: "#d8d4c6",
  controlHover: "#cbc7b8",
  selectedBg: "#e4e0d3",
  keyBg: "rgba(56, 52, 38, 0.09)",
  todayBg: "rgba(168, 118, 23, 0.16)",
  border: "#cbc7b9",
  borderContent: "#918d7e",
  borderFaint: "rgba(56, 52, 38, 0.09)",
  text: "#302d24",
  textSecondary: "#676353",
  onAccent: "#fbf8ee",
  accent: "#a87617",
  hintBg: "#a87617",
  hintText: "#fbf8ee",
  scrollbar: "#a39e8f",
  panelShadow: "rgba(28, 26, 16, 0.18)",
  season: { ...WinchesterLight.season, gold: "#c09329" },
  seasonRing: "rgba(56, 52, 38, 0.35)",
};
const StPaulsDark: ThemeTokens = {
  ...WinchesterDark,
  bg: "#1b1a16",
  chrome: "#1e1d18",
  bgRaised: "#25241e",
  inputBg: "#1f1e19",
  surface: "#2b2a24",
  surfaceSoft: "#26251f",
  chromeHover: "#272621",
  controlHover: "#34322b",
  selectedBg: "#25241e",
  todayBg: "rgba(196, 184, 120, 0.24)",
  border: "#35332b",
  borderContent: "#5a584d",
  text: "#dedcd0",
  textSecondary: "#999587",
  onAccent: "#1d1a0d",
  accent: "#c4b878",
  hintBg: "#1b1a16",
  hintText: "#c4b878",
  scrollbar: "#5f5c52",
  panelShadow: "rgba(16, 15, 8, 0.18)",
  season: { ...WinchesterDark.season, gold: "#c4b878" },
  seasonRing: "#00000055",
};

// St Patrick's: Irish green stone with a gold accent, the two colours of the
// cathedral's seasonal dress rather than a hue-matched page.
const StPatricksLight: ThemeTokens = {
  ...WinchesterLight,
  bg: "#e1e8df",
  chrome: "#d6e0d3",
  bgRaised: "#edf1e9",
  inputBg: "#edf1e9",
  surface: "#cbd8c7",
  surfaceSoft: "#cedbcb",
  chromeHover: "#cbd8c7",
  controlHover: "#b7c6b2",
  selectedBg: "#dbe4d7",
  keyBg: "rgba(40, 58, 38, 0.09)",
  todayBg: "rgba(154, 138, 79, 0.14)",
  border: "#c2cfbf",
  borderContent: "#84967f",
  borderFaint: "rgba(40, 58, 38, 0.09)",
  text: "#243026",
  textSecondary: "#566553",
  onAccent: "#251d08",
  accent: "#9a8a4f",
  hintBg: "#9a8a4f",
  hintText: "#fff9e8",
  scrollbar: "#95a490",
  panelShadow: "rgba(18, 32, 18, 0.18)",
  season: { ...WinchesterLight.season, green: "#3a7a4c", gold: "#ab9a58" },
  seasonRing: "rgba(40, 58, 38, 0.35)",
};
const StPatricksDark: ThemeTokens = {
  ...WinchesterDark,
  bg: "#121a15",
  chrome: "#151d18",
  bgRaised: "#1a241d",
  inputBg: "#161f19",
  surface: "#212b24",
  surfaceSoft: "#1c261f",
  chromeHover: "#1e2721",
  controlHover: "#2a362d",
  selectedBg: "#1a241d",
  todayBg: "rgba(200, 187, 133, 0.24)",
  border: "#29362c",
  borderContent: "#4a5e4d",
  text: "#d6e0d4",
  textSecondary: "#8b9d8a",
  onAccent: "#1a1405",
  accent: "#c8bb85",
  hintBg: "#121a15",
  hintText: "#c8bb85",
  scrollbar: "#566657",
  panelShadow: "rgba(8, 18, 10, 0.18)",
  season: { ...WinchesterDark.season, green: "#69b884", gold: "#c8bb85" },
  seasonRing: "#00000055",
};

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  canterbury: {
    id: "canterbury",
    label: "Canterbury",
    light: CanterburyLight,
    dark: CanterburyDark,
  },
  winchester: {
    id: "winchester",
    label: "Winchester",
    light: WinchesterLight,
    dark: WinchesterDark,
  },
  oxford: {
    id: "oxford",
    label: "Oxford",
    light: OxfordLight,
    dark: OxfordDark,
  },
  vague: {
    id: "vague",
    label: "Vague",
    light: VagueLight,
    dark: VagueDark,
  },
  salisbury: {
    id: "salisbury",
    label: "Salisbury",
    light: SalisburyLight,
    dark: SalisburyDark,
  },
  york: {
    id: "york",
    label: "York",
    light: YorkLight,
    dark: YorkDark,
  },
  chester: {
    id: "chester",
    label: "Chester",
    light: ChesterLight,
    dark: ChesterDark,
  },
  lindisfarne: {
    id: "lindisfarne",
    label: "Lindisfarne",
    light: LindisfarneLight,
    dark: LindisfarneDark,
  },
  durham: {
    id: "durham",
    label: "Durham",
    light: DurhamLight,
    dark: DurhamDark,
  },
  iona: {
    id: "iona",
    label: "Iona",
    light: IonaLight,
    dark: IonaDark,
  },
  washington: {
    id: "washington",
    label: "Washington",
    light: WashingtonLight,
    dark: WashingtonDark,
  },
  "st-pauls": {
    id: "st-pauls",
    label: "St Paul's",
    light: StPaulsLight,
    dark: StPaulsDark,
  },
  "st-patricks": {
    id: "st-patricks",
    label: "St Patrick's",
    light: StPatricksLight,
    dark: StPatricksDark,
  },
};

// the order the appearance picker lists the families in.
export const THEME_LIST: ThemeDefinition[] = [
  THEMES.winchester,
  THEMES.canterbury,
  THEMES.oxford,
  THEMES.salisbury,
  THEMES.york,
  THEMES.chester,
  THEMES.lindisfarne,
  THEMES.durham,
  THEMES.iona,
  THEMES.washington,
  THEMES["st-pauls"],
  THEMES["st-patricks"],
  THEMES.vague,
];
