// Quick NPCs: a role (guard, thug, sniper, beast…) at a tier becomes a full stat block by the NPC
// chapter's steps: the tier's wounds/Stress, its Competency ratings given out in the role's order,
// published gear that fits the tier (or natural attacks and armour), a Special (two from tier 4) and
// Tactics. Specials and Tactics are named from the chapter's tables; their text comes from the
// published chapter (NpcRuleTables), not from here.

import {
  NPC_TIER_RULES,
  buildNpcNaturalAttack,
  npcExpectedCompetencyRatings,
  type NpcArmour,
  type NpcAttack,
  type NpcCompetencyId,
  type NpcNaturalAttackKind,
  type NpcRecordV1,
  type NpcSpecial,
  type NpcTier,
  type NpcType,
} from "./npc";
import type { NpcGearData } from "./npcGear";
import type { NpcRuleTables } from "./npcRuleTables";

/** Gear chosen by tier: the last entry whose minTier the NPC reaches. */
type ByTier<T> = Array<{ minTier: NpcTier } & T>;

export type NpcTemplate = {
  id: string;
  name: string;
  /** One line for pickers. */
  summary: string;
  type: NpcType;
  /** Competencies in the order the tier's ratings go to them (highest first). */
  competencies: NpcCompetencyId[];
  /** Published weapons (gearId), by tier. */
  weapons?: ByTier<{ gearIds: string[] }>;
  /** Natural attacks (Optional Natural Attack Generator). */
  natural?: Array<{ name: string; kind: NpcNaturalAttackKind; range?: string; damageType?: string }>;
  /** Published armour (gearId), by tier. */
  armour?: ByTier<{ gearId: string }>;
  /** Natural armour at the tier's typical Protection. */
  naturalArmour?: string;
  /** Specials from the chapter's table, by name: the first always, the second from tier 4. None: a non-combatant. */
  specials: string[];
  /** A Tactic from the chapter's table, by name. */
  tactics: string;
};

export const NPC_TEMPLATES: readonly NpcTemplate[] = [
  {
    id: "guard",
    name: "Security guard",
    summary: "Holds a post behind cover with a shotgun or rifle",
    type: "human",
    competencies: ["ranged", "reflex", "military", "toughness"],
    weapons: [{ minTier: 0, gearIds: ["pistol"] }, { minTier: 1, gearIds: ["shotgun"] }, { minTier: 3, gearIds: ["rifle", "stun_baton"] }],
    armour: [{ minTier: 1, gearId: "flak_jacket" }, { minTier: 3, gearId: "milsec_bodyplate" }],
    specials: ["Opening Strike", "Guardian"],
    tactics: "Defensive",
  },
  {
    id: "thug",
    name: "Thug",
    summary: "Street muscle with a blade, braver in a crowd",
    type: "human",
    competencies: ["melee", "physical", "toughness", "social"],
    weapons: [{ minTier: 0, gearIds: ["switchblade"] }, { minTier: 2, gearIds: ["switchblade", "boom_stick"] }, { minTier: 4, gearIds: ["fusion_blade", "pistol"] }],
    armour: [{ minTier: 1, gearId: "scrap_armour" }, { minTier: 3, gearId: "streetweave_jacket" }],
    specials: ["Pack Tactics", "Relentless"],
    tactics: "Opportunistic",
  },
  {
    id: "ganger",
    name: "Ganger",
    summary: "Fast, hits and runs with an SMG",
    type: "human",
    competencies: ["ranged", "reflex", "melee", "social"],
    weapons: [{ minTier: 0, gearIds: ["compact_smg"] }, { minTier: 2, gearIds: ["compact_smg", "switchblade"] }, { minTier: 4, gearIds: ["smg", "switchblade"] }],
    armour: [{ minTier: 1, gearId: "streetweave_jacket" }],
    specials: ["Opening Strike", "Desperate Fighter"],
    tactics: "Skirmisher",
  },
  {
    id: "soldier",
    name: "Soldier",
    summary: "Trained trooper: rifle, body armour, keeps heads down",
    type: "human",
    competencies: ["ranged", "military", "toughness", "reflex"],
    weapons: [{ minTier: 0, gearIds: ["rifle"] }, { minTier: 3, gearIds: ["rifle", "grenade_launcher"] }, { minTier: 5, gearIds: ["photon_rifle", "grenade_launcher"] }],
    armour: [{ minTier: 1, gearId: "flak_jacket" }, { minTier: 2, gearId: "milsec_bodyplate" }, { minTier: 4, gearId: "heavy_bodyplate" }],
    specials: ["Steady Marksman", "Opening Strike"],
    tactics: "Suppressor",
  },
  {
    id: "sniper",
    name: "Sniper",
    summary: "Keeps its distance and a clear line of sight",
    type: "human",
    competencies: ["ranged", "reflex", "mental", "military"],
    weapons: [{ minTier: 0, gearIds: ["rifle"] }, { minTier: 2, gearIds: ["heavy_rifle", "pistol"] }, { minTier: 4, gearIds: ["photon_rifle", "pistol"] }],
    armour: [{ minTier: 2, gearId: "kevlar_clothing" }, { minTier: 4, gearId: "synthweave_armour" }],
    specials: ["Steady Marksman", "Exposed Flank"],
    tactics: "Sniper",
  },
  {
    id: "brute",
    name: "Brute",
    summary: "Big, armoured, charges whoever is closest",
    type: "human",
    competencies: ["melee", "toughness", "physical", "willpower"],
    weapons: [{ minTier: 0, gearIds: ["stun_baton"] }, { minTier: 2, gearIds: ["fusion_blade"] }, { minTier: 4, gearIds: ["rocket_maul"] }],
    armour: [{ minTier: 1, gearId: "scrap_armour" }, { minTier: 3, gearId: "breaching_plate" }, { minTier: 4, gearId: "heavy_bodyplate" }],
    specials: ["Knockdown", "Relentless"],
    tactics: "Berserk",
  },
  {
    id: "hacker",
    name: "Hacker",
    summary: "Works systems from cover, runs when found",
    type: "human",
    competencies: ["technical", "mental", "cybernetics", "reflex"],
    weapons: [{ minTier: 0, gearIds: ["pistol"] }, { minTier: 3, gearIds: ["compact_smg"] }],
    armour: [{ minTier: 2, gearId: "kevlar_clothing" }],
    specials: ["Desperate Fighter", "Opening Strike"],
    tactics: "Cowardly",
  },
  {
    id: "leader",
    name: "Leader",
    summary: "Officer or boss: directs the others, guards the objective",
    type: "human",
    competencies: ["social", "military", "ranged", "willpower"],
    weapons: [{ minTier: 0, gearIds: ["pistol"] }, { minTier: 3, gearIds: ["smg", "fusion_blade"] }, { minTier: 5, gearIds: ["tesla_rifle", "fusion_blade"] }],
    armour: [{ minTier: 1, gearId: "kevlar_clothing" }, { minTier: 3, gearId: "synthweave_armour" }, { minTier: 5, gearId: "basic_power_armour" }],
    specials: ["Guardian", "Terrifying Strike"],
    tactics: "Strategist",
  },
  {
    id: "civilian",
    name: "Civilian",
    summary: "Not a fighter: talks, hides, surrenders",
    type: "human",
    competencies: ["social", "mental", "technical", "reflex"],
    specials: [],
    tactics: "Cowardly",
  },
  {
    id: "drone",
    name: "Security drone",
    summary: "Robot: armoured shell, SMG, no fear",
    type: "robot",
    competencies: ["ranged", "reflex", "toughness", "technical"],
    weapons: [{ minTier: 0, gearIds: ["compact_smg"] }, { minTier: 2, gearIds: ["smg"] }, { minTier: 4, gearIds: ["gauss_cannon"] }],
    naturalArmour: "Plated shell",
    specials: ["Fearless", "Steady Marksman"],
    tactics: "Aggressive",
  },
  {
    id: "beast",
    name: "Predator",
    summary: "Creature: claws and bite, hunts the weakest",
    type: "fauna",
    competencies: ["physical", "melee", "reflex", "toughness"],
    natural: [
      { name: "Claws", kind: "standard", range: "Melee", damageType: "Blade" },
      { name: "Bite", kind: "powerful", range: "Melee", damageType: "Blade" },
    ],
    naturalArmour: "Tough hide",
    specials: ["Pack Tactics", "Terrifying Strike"],
    tactics: "Hunter",
  },
];

export function npcTemplate(id: string): NpcTemplate | undefined {
  return NPC_TEMPLATES.find((t) => t.id === id);
}

const byTier = <T>(list: ByTier<T> | undefined, tier: NpcTier) => [...(list ?? [])].reverse().find((e) => tier >= e.minTier);
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * A stat block from a template at a tier. `tables` (the published chapter's) give the Specials'
 * and Tactics' text; `gear` names the published weapons and armour (without it, ids stand in).
 */
export function npcFromTemplate(
  template: NpcTemplate,
  tier: NpcTier,
  opts: { tables: NpcRuleTables; gear?: NpcGearData; name?: string; id?: string; now?: string },
): NpcRecordV1 {
  const rules = NPC_TIER_RULES[tier];
  const ratings = npcExpectedCompetencyRatings(tier);
  const competencies: NpcRecordV1["competencies"] = {};
  template.competencies.slice(0, ratings.length).forEach((id, i) => (competencies[id] = ratings[i]));

  const gearName = (list: Array<{ id?: string; name: string }> | undefined, id: string) => list?.find((g) => g.id === id)?.name ?? id;
  const attacks: NpcAttack[] = [
    ...(byTier(template.weapons, tier)?.gearIds ?? []).map((gearId) => ({ source: "gear" as const, gearId, name: gearName(opts.gear?.weapons, gearId) })),
    // A low-tier creature gets one natural attack, a dangerous one both.
    ...(template.natural ?? []).slice(0, tier >= 3 ? 2 : 1).map(({ kind, ...fields }) => buildNpcNaturalAttack(tier, kind, fields)),
  ];
  const worn = byTier(template.armour, tier);
  const protection = rules.protection.max ?? rules.protection.min;
  const armour: NpcArmour[] = worn
    ? [{ source: "gear", gearId: worn.gearId, name: gearName(opts.gear?.armour, worn.gearId) }]
    : template.naturalArmour && protection > 0
      ? [{ source: "natural", name: template.naturalArmour, protection }]
      : [];

  const specials: NpcSpecial[] = template.specials
    .slice(0, tier >= 4 ? 2 : 1)
    .map((name) => opts.tables.specials.find((s) => sameName(s.name, name)))
    .filter((s): s is NonNullable<typeof s> => !!s)
    .map((s) => ({ name: s.name, effect: s.effect }));
  const tactic = opts.tables.tactics.find((t) => sameName(t.name, template.tactics));
  const now = opts.now ?? new Date().toISOString();

  return {
    id: opts.id ?? "",
    version: 1,
    name: opts.name?.trim() || template.name,
    tier,
    type: template.type,
    competencies,
    ...(attacks.length ? { attacks } : {}),
    ...(armour.length ? { armour } : {}),
    ...(specials.length ? { specials } : {}),
    ...(tactic ? { tactics: { name: tactic.name, text: tactic.effect } } : {}),
    createdAt: now,
    updatedAt: now,
  };
}
