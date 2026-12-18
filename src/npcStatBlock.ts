// NPC stat blocks as text, in the rulebook's layout ("NPC Stat Block Template" in the NPC chapter):
// write one out (copy into notes, a document, a forum post) and read one back in (paste the
// rulebook's example, a module's printed NPC, or one copied from here). Reading is forgiving:
// Markdown marks and bullets are ignored, "Armor"/"Armour" and "Special"/"Specials" both work,
// published weapons and armour are recognised by name, anything else becomes natural gear.

import {
  NPC_COMPETENCY_IDS,
  NPC_COMPETENCY_LABELS,
  NPC_DEFAULT_MOVEMENT_FT,
  NPC_SKILL_COMPETENCY,
  NPC_TIER_RULES,
  NPC_TYPES,
  NPC_TYPE_LABELS,
  formatNpcWounds,
  isNpcTier,
  resolveNpcStats,
  type NpcArmour,
  type NpcAttack,
  type NpcCompetencyId,
  type NpcRecordV1,
  type NpcSpecial,
  type NpcTier,
  type NpcType,
  type NpcWounds,
} from "./npc";
import { NPC_RANGES, formatNpcArmour, formatNpcAttack, resolveNpcArmour, resolveNpcAttack, type NpcGearData } from "./npcGear";

const DASH = " — ";

/** The stat block as text, laid out like the rulebook's. */
export function npcToStatBlockText(npc: NpcRecordV1, gear: NpcGearData): string {
  const stats = resolveNpcStats(npc);
  const typeLine = [NPC_TYPE_LABELS[npc.type] ?? npc.type, npc.whisperTouched ? "Whisper-Touched" : null, npc.faction || null].filter(Boolean).join(", ");
  const competencies = NPC_COMPETENCY_IDS.filter((id) => (npc.competencies[id] ?? 0) > 0)
    .sort((a, b) => (npc.competencies[b] ?? 0) - (npc.competencies[a] ?? 0))
    .map((id) => `- ${NPC_COMPETENCY_LABELS[id]} +${npc.competencies[id]}`);
  const list = (items: string[]) => (items.length ? items : ["- None"]);
  const lines = [
    `Name: ${npc.name}`,
    `Tier: ${npc.tier}`,
    `Type/Faction: ${typeLine}`,
    "",
    `Movement: ${stats.movement} ft`,
    `Wounds: ${formatNpcWounds(stats.wounds)}`,
    `Stress: 0 / ${stats.stressLimit}`,
    "",
    "Competencies:",
    ...list(competencies),
    "Unlisted Competencies: +0",
    "",
    "Attacks:",
    ...list((npc.attacks ?? []).map((a) => resolveNpcAttack(a, gear)).map((a) => `- ${a.name}${DASH}${formatNpcAttack(a)}`)),
    "",
    "Armour:",
    ...list((npc.armour ?? []).map((a) => resolveNpcArmour(a, gear)).map((a) => `- ${a.name}${DASH}${formatNpcArmour(a)}`)),
    "",
    "Specials:",
    ...list((npc.specials ?? []).map((s) => `- ${s.name}${s.kind && s.kind !== "special" ? ` (${s.kind === "greater" && s.cost && s.cost > 1 ? `greater ${s.cost}` : s.kind})` : ""}${DASH}${s.effect}`)),
  ];
  if (npc.tactics?.text) lines.push("", "Tactics:", `- ${npc.tactics.name ? `${npc.tactics.name}${DASH}` : ""}${npc.tactics.text}`);
  if (npc.description) lines.push("", "Description:", npc.description);
  return lines.join("\n");
}

export type NpcStatBlockParse = {
  /** The NPC read (id "", fresh timestamps); check it with validateNpcRecordV1 before saving. */
  record: NpcRecordV1;
  /** What couldn't be read, line by line, for the person pasting. */
  warnings: string[];
};

type Section = "competencies" | "attacks" | "armour" | "specials" | "tactics" | "description" | "notes";
const SECTION_HEADS: Array<[RegExp, Section]> = [
  [/^competenc(y|ies)$/, "competencies"],
  [/^(attacks?|weapons?)$/, "attacks"],
  [/^(armou?r|armou?rs)$/, "armour"],
  [/^(specials?|abilities|manifestations?)$/, "specials"],
  [/^tactics?$/, "tactics"],
  [/^description$/, "description"],
  [/^notes?$/, "notes"],
];

const clean = (line: string) =>
  line
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*(?:[-*•▪◦]|\d+[.)])\s+/, "")
    .replace(/^\*(.*)\*$/, "$1")
    .trim();
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
/** "Name — rest", "Name - rest", "Name: rest", or just "Name". */
function splitNamed(line: string): [string, string] {
  const m = line.match(/^(.+?)\s+[—–-]\s+(.*)$/) ?? line.match(/^([^:]{1,60}):\s+(.*)$/);
  return m ? [m[1].trim(), m[2].trim()] : [line.trim(), ""];
}
const int = (s: string | undefined) => (s != null && /^\d+$/.test(s.trim()) ? Number(s.trim()) : undefined);

function parseWounds(text: string): NpcWounds | null {
  const pick = (re: RegExp) => Number(text.match(re)?.[1] ?? 0);
  const light = pick(/(\d+)\s*(?:l\b|light)/i);
  const moderate = pick(/(\d+)\s*(?:m\b|mod(?:erate)?)/i);
  const heavy = pick(/(\d+)\s*(?:h\b|heavy)/i);
  return light || moderate || heavy ? { light, moderate, heavy } : null;
}

function parseRange(parts: string[]): { range?: string; rest: string[] } {
  const rest: string[] = [];
  let range: string | undefined;
  for (const part of parts) {
    const bare = norm(part.replace(/\s*range$/i, ""));
    const known = NPC_RANGES.find((r) => norm(r) === bare) ?? (bare === "med" ? "Medium" : undefined);
    if (!range && known) range = known;
    else rest.push(part);
  }
  return { range, rest };
}

function parseAttack(line: string, gear: NpcGearData | undefined, warnings: string[]): NpcAttack {
  const [name, rest] = splitNamed(line);
  const weapon = gear?.weapons.find((w) => norm(w.name) === norm(name));
  if (weapon?.id) return { source: "gear", gearId: weapon.id, name: weapon.name };
  const parts = rest.split(",").map((p) => p.trim()).filter(Boolean);
  let useDC: number | undefined;
  let damage: number | undefined;
  const other: string[] = [];
  for (const part of parts) {
    const dc = part.match(/^(?:use\s*)?dc\s*(\d+)$/i);
    const dmg = part.match(/^(?:damage|dmg)\s*(\d+)$/i) ?? part.match(/^(\d+)\s*(?:damage|dmg)$/i);
    if (dc && useDC === undefined) useDC = Number(dc[1]);
    else if (dmg && damage === undefined) damage = Number(dmg[1]);
    else other.push(part);
  }
  const { range, rest: leftover } = parseRange(other);
  // A lone word after the numbers is the damage type (Ballistic, Blade…); the rest are keywords.
  const typeIndex = leftover.findIndex((p) => /^[A-Za-z][A-Za-z-]*$/.test(p));
  const damageType = typeIndex >= 0 ? leftover.splice(typeIndex, 1)[0] : undefined;
  if (useDC === undefined || damage === undefined) warnings.push(`Attack "${name}": no ${useDC === undefined ? "DC" : "damage"} found; check it.`);
  return {
    source: "natural",
    name,
    ...(useDC !== undefined ? { useDC } : {}),
    ...(damage !== undefined ? { damage } : {}),
    ...(range ? { range } : {}),
    ...(damageType ? { damageType } : {}),
    ...(leftover.length ? { keywords: leftover } : {}),
  };
}

function parseArmour(line: string, gear: NpcGearData | undefined): NpcArmour {
  const [name, rest] = splitNamed(line);
  const item = gear?.armour.find((a) => norm(a.name) === norm(name));
  if (item?.id) return { source: "gear", gearId: item.id, name: item.name };
  const parts = rest.split(",").map((p) => p.trim()).filter(Boolean);
  let protection: number | undefined;
  let durability: number | undefined;
  const keywords: string[] = [];
  for (const part of parts) {
    const p = part.match(/^(?:protection|prot)\s*(\d+)$/i);
    const d = part.match(/^(?:durability|dur)\s*(\d+)$/i);
    if (p) protection = Number(p[1]);
    else if (d) durability = Number(d[1]);
    else keywords.push(part);
  }
  return {
    source: "natural",
    name,
    ...(protection !== undefined ? { protection } : {}),
    ...(durability !== undefined ? { durability } : {}),
    ...(keywords.length ? { keywords } : {}),
  };
}

function parseSpecial(line: string): NpcSpecial {
  const [rawName, effect] = splitNamed(line);
  const kindMatch = rawName.match(/\((unsettling|lesser|greater)(?:\s*(?:manifestation)?\s*(\d+))?(?:\s*manifestation)?\)\s*$/i);
  const name = kindMatch ? rawName.slice(0, kindMatch.index).trim() : rawName;
  const kind = kindMatch?.[1].toLowerCase() as NpcSpecial["kind"] | undefined;
  const cost = int(kindMatch?.[2]);
  return { name, effect: effect || name, ...(kind ? { kind } : {}), ...(kind === "greater" && cost && cost > 1 ? { cost } : {}) };
}

function parseType(text: string): { type?: NpcType; whisperTouched?: boolean; faction?: string } {
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
  let type: NpcType | undefined;
  let whisperTouched: boolean | undefined;
  const rest: string[] = [];
  for (const part of parts) {
    // "Human / Humanoid" (the label), "Humanoid", "human"…
    const found = NPC_TYPES.find((t) => norm(NPC_TYPE_LABELS[t]) === norm(part) || NPC_TYPE_LABELS[t].split("/").some((w) => norm(w) === norm(part)) || t === norm(part) || (t === "robot" && /^(robot|drone|machine|android)s?$/i.test(part)) || (t === "fauna" && /^(beast|animal|creature)s?$/i.test(part)));
    if (!type && found) type = found;
    else if (/^whisper[- ]?touched$/i.test(part)) whisperTouched = true;
    else rest.push(part);
  }
  return { type, whisperTouched, ...(rest.length ? { faction: rest.join(", ") } : {}) };
}

/** Read a pasted stat block. `gear` lets published weapons and armour be recognised by name. */
export function npcFromStatBlockText(text: string, opts: { gear?: NpcGearData; now?: string } = {}): NpcStatBlockParse {
  const warnings: string[] = [];
  let name = "";
  let tier: NpcTier | undefined;
  let typeInfo: ReturnType<typeof parseType> = {};
  let movement: number | undefined;
  let wounds: NpcWounds | null = null;
  let stressLimit: number | undefined;
  const competencies: Partial<Record<NpcCompetencyId, number>> = {};
  const attacks: NpcAttack[] = [];
  const armour: NpcArmour[] = [];
  const specials: NpcSpecial[] = [];
  let tactics: NpcRecordV1["tactics"];
  const description: string[] = [];
  const notes: string[] = [];
  let section: Section | null = null;

  for (const raw of text.split(/\r?\n/)) {
    let line = clean(raw).replace(/^#+\s*/, "");
    if (!line) continue;
    const label = line.match(/^([A-Za-z/ -]{2,30}):\s*(.*)$/);
    const key = label ? norm(label[1]) : norm(line.replace(/:$/, ""));
    const value = label ? label[2].trim() : "";
    const head = SECTION_HEADS.find(([re]) => re.test(key));
    if (head) {
      section = head[1];
      if (!value) continue;
      // "Tactics: Hunter — Stalks one target.": the rest of the line is the section's first entry.
      line = value;
    } else if (label) {
      if (key === "name" || key === "example npc" || key === "npc") { name = value; section = null; continue; }
      if (key === "tier") { const t = Number(value.match(/\d+/)?.[0]); if (isNpcTier(t)) tier = t; else warnings.push(`Tier "${value}" isn't 0–5.`); continue; }
      if (key === "type/faction" || key === "type" || key === "faction") {
        if (key === "faction") typeInfo = { ...typeInfo, faction: value };
        else typeInfo = { ...typeInfo, ...parseType(value) };
        continue;
      }
      if (key === "movement" || key === "move" || key === "speed") { movement = int(value.match(/\d+/)?.[0]); continue; }
      if (key === "wounds") { wounds = parseWounds(value); if (!wounds) warnings.push(`Wounds "${value}" not read.`); continue; }
      if (key === "stress" || key === "stress limit") { stressLimit = Number(value.match(/(\d+)\s*$/)?.[1]) || undefined; continue; }
      if (key === "unlisted competencies") continue;
    }
    switch (section) {
      case "competencies": {
        const m = line.match(/^([A-Za-z ]+?)\s*\+?\s*(\d+)$/);
        const id = m ? NPC_COMPETENCY_IDS.find((c) => norm(NPC_COMPETENCY_LABELS[c]) === norm(m[1])) : undefined;
        // A character skill ("Stealth +2") counts towards its Competency, as the chapter maps them.
        const viaSkill = m && !id ? NPC_SKILL_COMPETENCY[norm(m[1]).replace(/[^a-z]+/g, "_")] : undefined;
        if (id && m) competencies[id] = Number(m[2]);
        else if (viaSkill && m) {
          competencies[viaSkill] = Math.max(competencies[viaSkill] ?? 0, Number(m[2]));
          warnings.push(`"${line}" is a skill: read as ${NPC_COMPETENCY_LABELS[viaSkill]} +${m[2]}.`);
        } else if (!/^none$/i.test(line)) warnings.push(`Competency "${line}" not recognised.`);
        break;
      }
      case "attacks":
        if (!/^none$/i.test(line)) attacks.push(parseAttack(line, opts.gear, warnings));
        break;
      case "armour":
        if (!/^none$/i.test(line)) armour.push(parseArmour(line, opts.gear));
        break;
      case "specials":
        if (!/^none$/i.test(line)) specials.push(parseSpecial(line));
        break;
      case "tactics": {
        const [first, rest] = splitNamed(line);
        tactics = rest && first.split(" ").length <= 3 ? { name: first, text: rest } : { text: line };
        break;
      }
      case "description":
        description.push(line);
        break;
      case "notes":
        notes.push(line);
        break;
      default:
        // A first line on its own is the name (a heading like "Example NPC: Station Security Guard" too).
        if (!name && !label) name = line.replace(/^example npc:\s*/i, "");
        else if (!name && label && key.startsWith("example npc")) name = value;
        else notes.push(line);
    }
  }

  if (tier === undefined) {
    tier = 1;
    warnings.push("No tier given: set to 1.");
  }
  if (!name) warnings.push("No name given.");
  if (!typeInfo.type) warnings.push("No type given: set to Human.");
  const tierRules = NPC_TIER_RULES[tier];
  const sameWounds = wounds && wounds.light === tierRules.wounds.light && wounds.moderate === tierRules.wounds.moderate && wounds.heavy === tierRules.wounds.heavy;
  if (specials.some((s) => s.kind && s.kind !== "special")) typeInfo.whisperTouched = true;
  const now = opts.now ?? new Date().toISOString();
  const record: NpcRecordV1 = {
    id: "",
    version: 1,
    name: name || "New NPC",
    tier,
    type: typeInfo.type ?? "human",
    ...(typeInfo.whisperTouched ? { whisperTouched: true } : {}),
    ...(typeInfo.faction ? { faction: typeInfo.faction } : {}),
    ...(description.length ? { description: description.join("\n") } : {}),
    ...(movement && movement !== NPC_DEFAULT_MOVEMENT_FT ? { movement } : {}),
    ...(wounds && !sameWounds ? { wounds } : {}),
    ...(stressLimit && stressLimit !== tierRules.stressLimit ? { stressLimit } : {}),
    competencies,
    ...(attacks.length ? { attacks } : {}),
    ...(armour.length ? { armour } : {}),
    ...(specials.length ? { specials } : {}),
    ...(tactics ? { tactics } : {}),
    ...(notes.length ? { notes: notes.join("\n") } : {}),
    createdAt: now,
    updatedAt: now,
  };
  return { record, warnings };
}
