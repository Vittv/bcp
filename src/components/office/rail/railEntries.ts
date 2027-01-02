import type { OfficeSectionKey } from "../../../lib/content/types";
import { sectionControlAvailable } from "../../../lib/office/controlAvailability";
import {
  type OfficeTokenGroup,
  officeTokenId,
  TOKEN,
  tokenDepth,
  tokenGroup,
  tokenLabel,
} from "../../../lib/office/tokens";
import type { MenuKey, OfficeDocument } from "../../../lib/office/types";

// the minimum both composed office shapes share: sections of nodes, each
// possibly carrying a token. 1979 composes ComposedSections, the editions
// compose EditionOfficeSections; the outline reads either.
// a passage in either document's shape; only the canticle fields are read
export type RailPassage = {
  number?: number;
  title?: string;
  psalm?: number;
};

export type RailOutlineNode = {
  kind: string;
  token?: string;
  menu?: string;
  text?: string;
  title?: string;
  slot?: 1 | 2 | "first" | "second";
  passage?: RailPassage | null;
  // edition pickers anchored on a node instead of a menu
  choiceGroup?: string;
  choiceAnchorFor?: string;
};

export type RailOutlineSection = {
  key: string;
  heading?: string | null;
  token?: string;
  menu?: string;
  /** pickers the section owns, for outlines that are not OfficeDocuments */
  controls?: RailControl[];
  nodes: RailOutlineNode[];
};

export type RailOutlineSource = {
  sections: RailOutlineSection[];
  // the edition's own picker registry, keyed by anchor
  controls?: Record<string, { anchor: string; options: { label?: string }[] }>;
};

export type OfficeRailEntry = {
  /** the DOM id this row anchors, pinned on the token node in the prose */
  id: string;
  token: string;
  /** the composed section this row belongs to */
  sectionKey: string;
  label: string;
  /** 0 for a movement row, 1+ for a sub-entry */
  depth: number;
  /** the pickers this row opens, in render order */
  controls: RailControl[];
};

// one picker a row can open; the rail turns it into a control
export type RailControl =
  | { kind: "section"; sectionKey: OfficeSectionKey }
  | { kind: "menu"; menu: MenuKey }
  | { kind: "canticle"; slot: 1 | 2; caption: string }
  | { kind: "choice"; anchor: string; caption: string }
  | { kind: "psalm-cycle" }
  | { kind: "lords-prayer" };

// the DOM id OfficeSectionList pins on each section wrapper, kept for
// sections that never received a token
export function officeSectionId(key: string): string {
  return `office-section-${key}`;
}

// the anchor a section uses in the prose: its token row when it has one
export function sectionDomId(section: { key: string; token?: string }): string {
  return section.token
    ? officeTokenId(section.token)
    : officeSectionId(section.key);
}

export type OfficeRailGroup = OfficeTokenGroup;

// the office's big movements, so the rail can set an ornament between them
export function railGroup(entry: OfficeRailEntry): OfficeRailGroup {
  return tokenGroup(entry.token);
}

export function railControlKey(control: RailControl): string {
  switch (control.kind) {
    case "section":
      return `section:${control.sectionKey}`;
    case "menu":
      return `menu:${control.menu}`;
    case "canticle":
      return `canticle:${control.slot}`;
    case "choice":
      return `choice:${control.anchor}`;
    case "psalm-cycle":
      return "psalm-cycle";
    case "lords-prayer":
      return "lords-prayer";
  }
}

// the row a picker belongs to when it never appears on a node
const ANCHOR_TOKENS: Record<string, string> = {
  opening: TOKEN.openingSentence,
  absolution: TOKEN.confession,
  "confession-length": TOKEN.confession,
  psalm: TOKEN.psalter,
  reading: TOKEN.lessons,
  creed: TOKEN.creed,
  canticleFirst: TOKEN.lessons,
  canticleSecond: TOKEN.lessons,
  prayer: TOKEN.lordsPrayer,
  collect: TOKEN.collect,
  "family-collect": TOKEN.collect,
  "midday-prayer": TOKEN.collect,
  mission: TOKEN.mission,
  "additional-prayer": TOKEN.conclusion,
};

// the row a hosted picker falls back to when no node names it
export function anchorToken(anchor: string): string | undefined {
  return ANCHOR_TOKENS[anchor];
}

// whether an outline control is the same picker a view hosts
export function controlMatchesAnchor(
  control: RailControl,
  anchor: string,
): boolean {
  switch (control.kind) {
    case "choice":
      return control.anchor === anchor;
    case "menu":
      return control.menu === anchor;
    case "canticle":
      return (
        anchor === (control.slot === 1 ? "canticleFirst" : "canticleSecond")
      );
    case "section":
    case "psalm-cycle":
    case "lords-prayer":
      return false;
  }
}

const ANCHOR_CAPTIONS: Record<string, string> = {
  opening: "Opening Sentence",
  absolution: "Absolution",
  psalm: "Psalm",
  reading: "Reading",
  canticleFirst: "First Canticle",
  canticleSecond: "Second Canticle",
  prayer: "Prayer",
  collect: "Collect",
  "family-collect": "Family Collect",
  "midday-prayer": "Midday Prayer",
};

function choiceControl(
  anchor: string,
  controls?: RailOutlineSource["controls"],
): RailControl {
  return {
    kind: "choice",
    anchor,
    caption:
      ANCHOR_CAPTIONS[anchor] ??
      controls?.[anchor]?.anchor.replace(/[-_]/g, " ") ??
      anchor,
  };
}

// only the 1979 document carries live choices, so only it offers pickers
function isOfficeDocument(
  source: RailOutlineSource,
): source is RailOutlineSource & OfficeDocument {
  return "choices" in source && "office" in source;
}

function passageTitle(passage: RailPassage): {
  number?: number;
  title?: string;
} {
  return { number: passage.number, title: passage.title };
}

function nodeLabel(node: RailOutlineNode, token: string): string {
  switch (node.kind) {
    case "heading":
    case "section-heading":
      return node.text ?? tokenLabel(token);
    case "canticle": {
      const { number, title } = passageTitle(node.passage ?? {});
      const name = title ?? node.title;
      if (!name) return tokenLabel(token);
      return number ? `Canticle ${number}. ${name}` : name;
    }
    default:
      return tokenLabel(token);
  }
}

function canticleCaption(slot: 1 | 2): string {
  return slot === 1 ? "First Canticle" : "Second Canticle";
}

function nodeControls(
  node: RailOutlineNode,
  controls?: RailOutlineSource["controls"],
): RailControl[] {
  switch (node.kind) {
    case "menu":
      // SAFETY: a menu's key is one of the shared printed menus
      return [{ kind: "menu", menu: node.menu as MenuKey }];
    case "section-heading":
      // SAFETY: a rule menu is one of the shared printed menus
      return node.menu ? [{ kind: "menu", menu: node.menu as MenuKey }] : [];
    case "canticle": {
      // a canticle is a picker inside the lessons row, not a row of its own
      const slot = node.slot === 1 || node.slot === "first" ? 1 : 2;
      return [{ kind: "canticle", slot, caption: canticleCaption(slot) }];
    }
    case "text":
    case "occasional":
    case "placeholder":
      return node.choiceGroup && controls?.[node.choiceGroup]
        ? [choiceControl(node.choiceGroup, controls)]
        : [];
    case "rubric":
      return node.choiceAnchorFor && controls?.[node.choiceAnchorFor]
        ? [choiceControl(node.choiceAnchorFor, controls)]
        : [];
    default:
      return [];
  }
}

/**
 * One row per token, in document order. A section contributes its primary
 * row; nodes with their own token add sub-entries; a control on a node
 * without a token joins the most recent row, so loose pickers never float
 * out of the outline.
 */
export function railEntries(document: RailOutlineSource): OfficeRailEntry[] {
  const out: OfficeRailEntry[] = [];
  const byToken = new Map<string, OfficeRailEntry>();
  const add = (
    token: string,
    sectionKey: string,
    label: string,
    controls: RailControl[],
  ): OfficeRailEntry => {
    let entry = byToken.get(token);
    if (!entry) {
      entry = {
        id: officeTokenId(token),
        token,
        sectionKey,
        label,
        depth: tokenDepth(token),
        controls: [],
      };
      byToken.set(token, entry);
      out.push(entry);
    }
    for (const control of controls) {
      if (
        !entry.controls.some(
          (c) => railControlKey(c) === railControlKey(control),
        )
      ) {
        entry.controls.push(control);
      }
    }
    if (
      token === TOKEN.lordsPrayer &&
      !entry.controls.some((c) => c.kind === "lords-prayer")
    ) {
      entry.controls.push({ kind: "lords-prayer" });
    }
    return entry;
  };

  for (const section of document.sections) {
    if (section.nodes.length === 0) continue;
    const sectionControls: RailControl[] = [];
    if (isOfficeDocument(document)) {
      // SAFETY: an OfficeDocument's sections are keyed by OfficeSectionKey
      const sectionKey = section.key as OfficeSectionKey;
      if (sectionControlAvailable(document, sectionKey)) {
        sectionControls.push({ kind: "section", sectionKey });
      }
      if (
        sectionKey === "psalms" &&
        (document.choices.psalmCitations?.length ?? 0) > 0
      ) {
        sectionControls.push({ kind: "psalm-cycle" });
      }
    }
    // a printed menu split into its own section lives on the section itself
    // SAFETY: a split section's menu is one of the shared printed menus
    const sectionMenu = section.menu as MenuKey | undefined;
    if (
      sectionMenu &&
      isOfficeDocument(document) &&
      document.choices.menus?.[sectionMenu]
    ) {
      sectionControls.push({ kind: "menu", menu: sectionMenu });
    }
    if (section.controls) sectionControls.push(...section.controls);
    let lastToken: string | undefined;
    if (section.token) {
      add(
        section.token,
        section.key,
        section.heading ?? tokenLabel(section.token),
        sectionControls,
      );
      lastToken = section.token;
    } else if (sectionControls.length > 0) {
      // a section without a token still needs a row when it owns a picker
      lastToken = `prayers.${section.key}`;
      add(
        lastToken,
        section.key,
        section.heading ?? tokenLabel(lastToken),
        sectionControls,
      );
    }
    for (const node of section.nodes) {
      const controls = nodeControls(node, document.controls).filter((c) => {
        if (c.kind === "menu") {
          return (
            isOfficeDocument(document) && !!document.choices.menus?.[c.menu]
          );
        }
        return true;
      });
      if (node.token) {
        add(node.token, section.key, nodeLabel(node, node.token), controls);
        lastToken = node.token;
        continue;
      }
      if (controls.length === 0) {
        // a section heading without a token still names the row
        if (node.kind === "section-heading" && node.text && !lastToken) {
          lastToken = `prayers.${section.key}`;
          add(lastToken, section.key, node.text, []);
        }
        continue;
      }
      // a loose picker joins the row it sits under, never a new one
      lastToken = lastToken ?? `prayers.${section.key}`;
      const label =
        node.kind === "section-heading" && node.text
          ? node.text
          : tokenLabel(lastToken);
      add(lastToken, section.key, label, controls);
    }
  }

  // every registered picker is acknowledged once, even when its anchor never
  // appears on a node; place it on the row its anchor names
  const acknowledged = new Set(
    out.flatMap((row) => row.controls.map(railControlKey)),
  );
  // a registry anchor and a node control can name the same picker
  const isAcknowledged = (anchor: string) => {
    const key =
      anchor === "canticleFirst"
        ? "canticle:1"
        : anchor === "canticleSecond"
          ? "canticle:2"
          : `choice:${anchor}`;
    return acknowledged.has(key) || acknowledged.has(`menu:${anchor}`);
  };
  for (const anchor of Object.keys(document.controls ?? {})) {
    if (isAcknowledged(anchor)) continue;
    const token = ANCHOR_TOKENS[anchor];
    const row = token ? byToken.get(token) : undefined;
    if (!row) continue;
    if (anchor === "canticleFirst" || anchor === "canticleSecond") {
      const slot = anchor === "canticleFirst" ? 1 : 2;
      row.controls.push({
        kind: "canticle",
        slot,
        caption: canticleCaption(slot),
      });
    } else {
      row.controls.push(choiceControl(anchor, document.controls));
    }
  }
  return out;
}
