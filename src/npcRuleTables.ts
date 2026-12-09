// Pick-lists for NPC editors, read from the published rules chapter
// ("Enemy NPCs, Villains, and Monsters") instead of copying rules text into
// code: Specials, Tactics and the three Whisper-Touched manifestation tables.

import type { NpcSpecialKind } from "./npc";

export const NPC_RULES_CHAPTER_ASSET = "chapters/enemy-npcs-villains-and-monsters.json";

export type NpcRuleOption = {
  /** Die face(s) as written, e.g. "4" or "1–2". */
  roll: string;
  name: string;
  effect: string;
  /** "(X)" options can take several Special slots (Greater Manifestations). */
  variableCost: boolean;
};

export type NpcRuleTables = {
  specials: NpcRuleOption[];
  tactics: NpcRuleOption[];
  unsettling: NpcRuleOption[];
  lesser: NpcRuleOption[];
  greater: NpcRuleOption[];
};

type RulesCell = { text?: string; blocks?: RulesBlock[] };
type RulesBlock = {
  type?: string;
  text?: string;
  items?: Array<{ text?: string }>;
  rows?: RulesCell[][];
};
type RulesSection = { title?: string; content?: RulesBlock[]; sections?: RulesSection[] };

/** Plain text of a rules table cell, keeping paragraphs, list items and nested tables (one "a | b" line per row) in order. */
export function rulesCellText(cell: RulesCell | undefined): string {
  if (!cell) return "";
  const parts: string[] = [];
  if (cell.text && cell.text.trim() && cell.text.trim() !== "-") parts.push(cell.text.trim());
  for (const block of cell.blocks ?? []) {
    if (block.type === "paragraph" && block.text?.trim()) parts.push(block.text.trim());
    if (block.type === "list") {
      for (const item of block.items ?? []) if (item.text?.trim()) parts.push(`• ${item.text.trim()}`);
    }
    if (block.type === "table") {
      for (const row of block.rows ?? []) {
        const line = row.map((nested) => rulesCellText(nested).replace(/\n+/g, " ")).join(" | ").trim();
        if (line.replace(/[|\s]/g, "")) parts.push(line);
      }
    }
  }
  return parts.join("\n");
}

function tableOptions(rows: RulesCell[][]): NpcRuleOption[] {
  return rows.slice(1).flatMap((row) => {
    const roll = rulesCellText(row[0]);
    const name = rulesCellText(row[1]);
    // Roll tables only: skip rows whose first cell is not a die face (e.g. rows
    // of a table nested in a cell, which the parser currently merges in).
    if (!name || !/^\d+(\s*[–-]\s*\d+)?$/.test(roll)) return [];
    return [{ roll, name, effect: rulesCellText(row[2]), variableCost: /\(X\)\s*$/.test(name) }];
  });
}

const MANIFESTATION_SECTIONS: Array<[RegExp, keyof NpcRuleTables]> = [
  [/^unsettling manifestations$/i, "unsettling"],
  [/^lesser manifestations$/i, "lesser"],
  [/^greater manifestations$/i, "greater"],
];

/** Extract the pick-list tables from the chapter JSON (rules-api chapters/*.json). */
export function extractNpcRuleTables(chapter: RulesSection): NpcRuleTables {
  const out: NpcRuleTables = { specials: [], tactics: [], unsettling: [], lesser: [], greater: [] };

  const walk = (section: RulesSection) => {
    const title = section.title?.trim() ?? "";
    for (const block of section.content ?? []) {
      if (block.type !== "table" || !block.rows?.length) continue;
      const header = block.rows[0].map((cell) => rulesCellText(cell).toLowerCase());
      if (!/^1d\d+$/.test(header[0] ?? "")) continue;
      if (header[1] === "special") out.specials = tableOptions(block.rows);
      else if (header[1] === "tactic") out.tactics = tableOptions(block.rows);
      else if (header[1] === "manifestation") {
        const match = MANIFESTATION_SECTIONS.find(([pattern]) => pattern.test(title));
        if (match) out[match[1]] = tableOptions(block.rows);
      }
    }
    for (const child of section.sections ?? []) walk(child);
  };
  walk(chapter);
  return out;
}

/** Which pick-list feeds each Special kind in an editor. */
export const NPC_SPECIAL_KIND_TABLE: Record<NpcSpecialKind, keyof NpcRuleTables> = {
  special: "specials",
  unsettling: "unsettling",
  lesser: "lesser",
  greater: "greater",
};

// ---- Gear rules and the setting, for AI-written NPCs ------------------------------------

export const NPC_GEAR_CHAPTER_ASSET = "chapters/equipment-gear.json";
export const NPC_COMBAT_CHAPTER_ASSET = "chapters/combat.json";
export const NPC_WORLD_CHAPTER_ASSET = "chapters/the-world.json";

export type NpcNamedRule = { name: string; effect: string };

export type NpcGearRules = {
  weaponKeywords: NpcNamedRule[];
  armourKeywords: NpcNamedRule[];
  /** "effect" is the type's special effect ("" for none), plus what it covers. */
  damageTypes: Array<NpcNamedRule & { description: string }>;
};

/** Finds the table whose title row (first cell) reads `title`, anywhere in the chapter. */
function findTitledTable(chapter: RulesSection, title: string): RulesCell[][] | null {
  for (const block of chapter.content ?? []) {
    if (block.type === "table" && block.rows?.length && rulesCellText(block.rows[0][0]).toLowerCase() === title.toLowerCase()) {
      return block.rows;
    }
  }
  for (const child of chapter.sections ?? []) {
    const found = findTitledTable(child, title);
    if (found) return found;
  }
  return null;
}

/**
 * The weapon and armour keyword tables (Equipment & Gear chapter) and the damage types
 * (Combat chapter), so generated NPCs reuse the game's own keywords.
 */
export function extractNpcGearRules(gearChapter: RulesSection, combatChapter: RulesSection): NpcGearRules {
  const named = (rows: RulesCell[][] | null) =>
    (rows ?? []).slice(1).flatMap((row) => {
      const name = rulesCellText(row[0]);
      const effect = rulesCellText(row[1]).replace(/\s+/g, " ");
      return name ? [{ name, effect }] : [];
    });
  const damageTypes = (findTitledTable(combatChapter, "Damage Types") ?? []).slice(1).flatMap((row) => {
    const name = rulesCellText(row[0]);
    if (!name || name.toLowerCase() === "type") return [];
    const effect = rulesCellText(row[1]).replace(/\s+/g, " ");
    return [{ name, effect: effect === "-" ? "" : effect, description: rulesCellText(row[2]).replace(/\s+/g, " ") }];
  });
  return {
    weaponKeywords: named(findTitledTable(gearChapter, "Weapon keywords")),
    armourKeywords: named(findTitledTable(gearChapter, "Armour keywords")),
    damageTypes,
  };
}

/** A chapter as plain text: "### Section" headings, paragraphs and list items; at most `maxChars`. */
export function rulesChapterText(chapter: RulesSection, maxChars = 20000): string {
  const lines: string[] = [];
  const walk = (section: RulesSection, depth: number) => {
    if (depth > 0 && section.title?.trim()) lines.push(`${"#".repeat(Math.min(depth + 2, 5))} ${section.title.trim()}`);
    for (const block of section.content ?? []) {
      if (block.type === "paragraph" && block.text?.trim()) lines.push(block.text.trim());
      if (block.type === "list") for (const item of block.items ?? []) if (item.text?.trim()) lines.push(`- ${item.text.trim()}`);
    }
    for (const child of section.sections ?? []) walk(child, depth + 1);
  };
  walk(chapter, 0);
  const text = lines.join("\n");
  return text.length > maxChars ? `${text.slice(0, maxChars).replace(/\s+\S*$/, "")} …` : text;
}
