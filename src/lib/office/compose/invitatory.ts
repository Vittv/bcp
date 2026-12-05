import type { OfficeItem } from "../../content/types";
import type { OfficeRite } from "../types";
import type { ComposeContext } from "./shared";

export const ANTIPHON_GROUPS: Record<string, (ctx: ComposeContext) => boolean> =
  {
    "In Advent": (c) => c.season === "advent",
    "On the Twelve Days of Christmas": (c) => c.season === "christmas",
    "From the Epiphany through the Baptism of Christ, and on the Feasts of the Transfiguration and Holy Cross":
      (c) => c.season === "epiphany",
    "In Lent": (c) => c.season === "lent" || c.season === "holy-week",
    "From Easter Day until the Ascension": (c) =>
      c.season === "easter" && !c.ascensionOrAfter,
    "From Ascension Day until the Day of Pentecost": (c) =>
      c.season === "easter" && c.ascensionOrAfter,
    "On the Day of Pentecost": (c) => c.season === "pentecost",
    "On Trinity Sunday": (c) => c.isTrinity,
    "On other Sundays and weekdays": (c) =>
      c.season === "after-pentecost" && c.holyDay === undefined,
    "The Alleluias in the following Antiphons are used only in Easter Season.":
      (c) => c.season === "easter" || c.season === "pentecost",
    "On Feasts of the Incarnation": (c) =>
      c.litSlot.day.kind === "special" &&
      new Set([
        "christmas-day",
        "epiphany",
        "baptism",
        "annunciation",
        "presentation",
        "transfiguration",
        "ascension",
      ]).has(c.litSlot.day.name),
    "On all Saints and other Major Saints' Days": (c) =>
      c.holyDay !== undefined,
  };

export function isAntiphonMarker(text: string): boolean {
  return text in ANTIPHON_GROUPS;
}

export function invitatoryChoice(
  ctx: ComposeContext,
): "venite" | "jubilate" | "pascha" | "phos" {
  if (ctx.officeId.startsWith("morning")) {
    const explicit = ctx.prefs.customization?.invitatory;
    if (explicit) return explicit;
    return ctx.slot.week.kind === "easter-week" ? "pascha" : "venite";
  }
  const explicit = ctx.prefs.customization?.invitatory;
  if (explicit === "venite" || explicit === "jubilate") return explicit;
  return "phos";
}

// the printed default: Venite, replaced by Pascha nostrum in Easter Week.
export function defaultInvitatory(
  ctx: ComposeContext,
): "venite" | "jubilate" | "pascha" | "phos" {
  if (!ctx.officeId.startsWith("morning")) return "phos";
  return ctx.slot.week.kind === "easter-week" ? "pascha" : "venite";
}

export function invitatoryPsalmOf(
  text: string,
): "venite" | "jubilate" | "pascha" | undefined {
  if (text.startsWith("Venite")) return "venite";
  if (text.startsWith("Jubilate")) return "jubilate";
  if (text.includes("Pascha nostrum")) return "pascha";
  return undefined;
}

export function invitatoryPsalmItems(
  choice: "venite" | "jubilate",
  rite: OfficeRite,
): OfficeItem[] {
  if (choice === "venite") {
    if (rite === "One") {
      return [
        { kind: "heading", text: "Venite", citation: "Psalm 95:1-7" },
        {
          kind: "text",
          text: "O come, let us sing unto the Lord; let us heartily rejoice in the strength of our salvation.",
        },
        {
          kind: "text",
          text: "Let us come before his presence with thanksgiving and show ourselves glad in him with psalms.",
        },
        {
          kind: "text",
          text: "For the Lord is a great God, and a great King above all gods.",
        },
        {
          kind: "text",
          text: "In his hand are the corners of the earth, and the strength of the hills is his also.",
        },
        {
          kind: "text",
          text: "The sea is his, and he made it, and his hands prepared the dry land.",
        },
        {
          kind: "text",
          text: "O come, let us worship and fall down, and kneel before the Lord our Maker.",
        },
        {
          kind: "text",
          text: "For he is the Lord our God, and we are the people of his pasture and the sheep of his hand.",
        },
        {
          kind: "text",
          text: "O worship the Lord in the beauty of holiness; let the whole earth stand in awe of him.",
        },
        {
          kind: "text",
          text: "For he cometh, for he cometh to judge the world and with righteousness to judge the world and the peoples with his truth.",
        },
      ];
    }
    return [
      { kind: "heading", text: "Venite", citation: "Psalm 95:1-7" },
      {
        kind: "text",
        text: "Come let us sing to the Lord; let us shout for joy to the Rock of our salvation.",
      },
      {
        kind: "text",
        text: "Let us come before his presence with thanksgiving and raise a loud shout to him with psalms.",
      },
      {
        kind: "text",
        text: "For the Lord is a great God, and a great King above all gods.",
      },
      {
        kind: "text",
        text: "In his hand are the caverns of the earth, and the heights of the hills are his also.",
      },
      {
        kind: "text",
        text: "The sea is his, for he made it, and his hands have molded the dry land.",
      },
      {
        kind: "text",
        text: "Come, let us bow down, and bend the knee, and kneel before the Lord our Maker.",
      },
      {
        kind: "text",
        text: "For he is our God, and we are the people of his pasture and the sheep of his hand. Oh, that today you would hearken to his voice!",
      },
    ];
  }
  if (rite === "One") {
    return [
      { kind: "heading", text: "Jubilate", citation: "Psalm 100" },
      {
        kind: "text",
        text: "Be joyful in the Lord, all ye lands; serve the Lord with gladness and come before his presence with a song.",
      },
      {
        kind: "text",
        text: "Be ye sure that the Lord he is God; it is he that hath made us and we ourselves; we are his people and the sheep of his pasture.",
      },
      {
        kind: "text",
        text: "O go your way into his gates with thanksgiving and into his courts with praise; be thankful unto him and speak good of his Name.",
      },
      {
        kind: "text",
        text: "For the Lord is gracious; his mercy is everlasting; and his truth endureth from generation to generation.",
      },
    ];
  }
  return [
    { kind: "heading", text: "Jubilate", citation: "Psalm 100" },
    {
      kind: "text",
      text: "Be joyful in the Lord, all you lands; serve the Lord with gladness and come before his presence with song.",
    },
    {
      kind: "text",
      text: "Know this: The Lord himself is God; he himself has made us, and we are his; we are his people and the sheep of his pasture.",
    },
    {
      kind: "text",
      text: "Enter his gates with thanksgiving; go into his courts with praise; give thanks to him and call upon his Name.",
    },
    {
      kind: "text",
      text: "For the Lord is good; his mercy is everlasting; and his faithfulness endures from age to age.",
    },
  ];
}

// the appointed psalms, text inline, followed by the office's conclusion.
