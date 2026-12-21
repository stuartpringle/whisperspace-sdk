// NPC / bestiary stat blocks, following the "Enemy NPCs, Villains, and Monsters"
// chapter of the rules. NPCs do not use PC attributes/skills: they roll
// 1d12 + a broad Competency, and everything else hangs off their Tier.
//
// The numeric tables below mirror the rules chapter; test/npc.test.ts compares
// them against the published chapter so a rules edit cannot drift silently.

export const NPC_COMPETENCY_IDS = [
  "physical",
  "reflex",
  "social",
  "toughness",
  "willpower",
  "mental",
  "cybernetics",
  "melee",
  "ranged",
  "military",
  "technical",
  "piloting",
  "gunnery",
] as const;

export type NpcCompetencyId = (typeof NPC_COMPETENCY_IDS)[number];

export const NPC_COMPETENCY_LABELS: Record<NpcCompetencyId, string> = {
  physical: "Physical",
  reflex: "Reflex",
  social: "Social",
  toughness: "Toughness",
  willpower: "Willpower",
  mental: "Mental",
  cybernetics: "Cybernetics",
  melee: "Melee",
  ranged: "Ranged",
  military: "Military",
  technical: "Technical",
  piloting: "Piloting",
  gunnery: "Gunnery",
};

/** Which Competency an NPC rolls when a rule calls for a given PC skill. */
export const NPC_SKILL_COMPETENCY: Record<string, NpcCompetencyId> = {
  athletics: "physical",
  powerlift: "physical",
  balance: "reflex",
  evade: "reflex",
  finesse: "reflex",
  instinct: "reflex",
  stealth: "reflex",
  bearing: "social",
  negotiate: "social",
  persuade: "social",
  streetwise: "social",
  subterfuge: "social",
  toughness: "toughness",
  endurance: "toughness",
  willpower: "willpower",
  composure: "willpower",
  observe: "mental",
  psychology: "mental",
  recall: "mental",
  history: "mental",
  linguistics: "mental",
  natural_sciences: "mental",
  research: "mental",
  cybernetics: "cybernetics",
  melee_weapons: "melee",
  melee_unarmed: "melee",
  weapons_light: "ranged",
  weapons_medium: "ranged",
  weapons_heavy: "ranged",
  weapons_exotic: "ranged",
  tactics: "military",
  explosives: "military",
  power_armour: "military",
  material_sciences: "technical",
  computers: "technical",
  cryptology: "technical",
  electronics: "technical",
  engineering: "technical",
  first_aid: "technical",
  forgery: "technical",
  piloting: "piloting",
  navigation: "piloting",
  remote_operation: "piloting",
  sensors: "piloting",
  systems_interface: "piloting",
  gunnery: "gunnery",
};

/** "When a rule calls for a general Attribute check, use the most relevant Competency." */
export const NPC_ATTRIBUTE_COMPETENCY: Record<"phys" | "ref" | "soc" | "ment", NpcCompetencyId> = {
  phys: "physical",
  ref: "reflex",
  soc: "social",
  ment: "mental",
};

export type NpcTier = 0 | 1 | 2 | 3 | 4 | 5;
export const NPC_TIERS: readonly NpcTier[] = [0, 1, 2, 3, 4, 5];

export type NpcWounds = { light: number; moderate: number; heavy: number };
export type NpcRange = { min: number; max: number | null };
export type NpcCompetencySlot = { rating: number; count: number };

export type NpcTierRules = {
  tier: NpcTier;
  typical: string;
  wounds: NpcWounds;
  stressLimit: number;
  /** Starting-point Competency distribution, highest rating first. */
  competencies: NpcCompetencySlot[];
  /** Typical natural attack damage (max null = open-ended, e.g. "4+"). */
  naturalDamage: NpcRange;
  /** Typical Protection. */
  protection: NpcRange;
};

export const NPC_TIER_RULES: Record<NpcTier, NpcTierRules> = {
  0: {
    tier: 0,
    typical: "Fodder, weak creatures, swarms",
    wounds: { light: 2, moderate: 0, heavy: 0 },
    stressLimit: 2,
    competencies: [{ rating: 1, count: 1 }],
    naturalDamage: { min: 1, max: 1 },
    protection: { min: 0, max: 0 },
  },
  1: {
    tier: 1,
    typical: "Weak threats, common guards",
    wounds: { light: 3, moderate: 1, heavy: 0 },
    stressLimit: 3,
    competencies: [{ rating: 2, count: 1 }, { rating: 1, count: 1 }],
    naturalDamage: { min: 2, max: 2 },
    protection: { min: 1, max: 1 },
  },
  2: {
    tier: 2,
    typical: "Standard foes, experienced combatants",
    wounds: { light: 4, moderate: 2, heavy: 1 },
    stressLimit: 4,
    competencies: [{ rating: 3, count: 1 }, { rating: 2, count: 2 }],
    naturalDamage: { min: 2, max: 3 },
    protection: { min: 1, max: 2 },
  },
  3: {
    tier: 3,
    typical: "Dangerous enemies, veterans",
    wounds: { light: 4, moderate: 2, heavy: 1 },
    stressLimit: 5,
    competencies: [{ rating: 3, count: 2 }, { rating: 2, count: 2 }],
    naturalDamage: { min: 3, max: 3 },
    protection: { min: 2, max: 2 },
  },
  4: {
    tier: 4,
    typical: "Elite enemies, powerful leaders",
    wounds: { light: 5, moderate: 3, heavy: 1 },
    stressLimit: 6,
    competencies: [{ rating: 4, count: 2 }, { rating: 3, count: 2 }],
    naturalDamage: { min: 3, max: 4 },
    protection: { min: 2, max: 3 },
  },
  5: {
    tier: 5,
    typical: "Major villains, exceptional threats",
    wounds: { light: 6, moderate: 3, heavy: 2 },
    stressLimit: 7,
    competencies: [{ rating: 5, count: 2 }, { rating: 4, count: 2 }],
    naturalDamage: { min: 4, max: null },
    protection: { min: 3, max: 3 },
  },
};

export const NPC_DEFAULT_MOVEMENT_FT = 30;

export const NPC_TYPES = ["human", "robot", "fauna", "flora", "nanite"] as const;
export type NpcType = (typeof NPC_TYPES)[number];
/** "Any living creature may be Whisper-Touched": machines and nanite entities cannot be. */
export const NPC_WHISPER_TOUCHED_TYPES: readonly NpcType[] = ["human", "fauna", "flora"];

export const NPC_TYPE_LABELS: Record<NpcType, string> = {
  human: "Human / Humanoid",
  robot: "Robot",
  fauna: "Fauna",
  flora: "Flora",
  nanite: "Nanite Entity",
};

export type NpcNaturalAttackKind = "quick" | "standard" | "powerful";
export type NpcNaturalAttackOption = {
  kind: NpcNaturalAttackKind;
  label: string;
  /** Inclusive 1d6 roll range for the optional generator. */
  roll: [number, number];
  useDC: number;
  damageModifier: number;
};

export const NPC_NATURAL_ATTACK_OPTIONS: readonly NpcNaturalAttackOption[] = [
  { kind: "quick", label: "Quick", roll: [1, 2], useDC: 7, damageModifier: -1 },
  { kind: "standard", label: "Standard", roll: [3, 4], useDC: 8, damageModifier: 0 },
  { kind: "powerful", label: "Powerful", roll: [5, 6], useDC: 10, damageModifier: 1 },
];

// ---- Record shape -----------------------------------------------------------

export type NpcAttack = {
  /** "gear": a published weapon, stats come from the rules by gearId. "natural": stats stored here. */
  source: "gear" | "natural";
  gearId?: string;
  name: string;
  useDC?: number;
  damage?: number;
  range?: string;
  damageType?: string;
  keywords?: string[];
  notes?: string;
};

export type NpcArmour = {
  source: "gear" | "natural";
  gearId?: string;
  name: string;
  protection?: number;
  durability?: number;
  keywords?: string[];
  notes?: string;
};

/**
 * Specials and Whisper-Touched manifestations share one list:
 * - "special" (default): a normal Special, uses one Special slot
 * - "unsettling": narrative only, no slot cost
 * - "lesser": one is free on a Whisper-Touched NPC, no slot cost
 * - "greater": uses one Special slot, or `cost` (X) slots for "(X)" manifestations
 */
export const NPC_SPECIAL_KINDS = ["special", "unsettling", "lesser", "greater"] as const;
export type NpcSpecialKind = (typeof NPC_SPECIAL_KINDS)[number];
export type NpcSpecial = { name: string; effect: string; kind?: NpcSpecialKind; cost?: number };

/** Special slots used: normal Specials plus Greater Manifestations (X-cost ones use X). */
export function npcSpecialSlotsUsed(specials: readonly NpcSpecial[] | undefined): number {
  return (specials ?? []).reduce((total, s) => {
    const kind = s.kind ?? "special";
    if (kind === "special") return total + 1;
    if (kind === "greater") return total + (s.cost ?? 1);
    return total;
  }, 0);
}
export type NpcTactics = { name?: string; text: string };
export type NpcImages = { portrait?: string; token?: string };

export type NpcRecordV1 = {
  id: string;
  version: 1;
  name: string;
  tier: NpcTier;
  type: NpcType;
  whisperTouched?: boolean;
  faction?: string;
  description?: string;
  /** Feet; defaults to NPC_DEFAULT_MOVEMENT_FT. */
  movement?: number;
  /** Override for unusual wound tracks; defaults to the tier's. */
  wounds?: NpcWounds;
  /** Override; defaults to the tier's. */
  stressLimit?: number;
  /** Only Competencies above +0 need to be listed. */
  competencies: Partial<Record<NpcCompetencyId, number>>;
  attacks?: NpcAttack[];
  armour?: NpcArmour[];
  specials?: NpcSpecial[];
  tactics?: NpcTactics;
  images?: NpcImages;
  tags?: string[];
  notes?: string;
  /** The author's word that AI was used (contentAi.ts); with aiNote, what for (up to CONTENT_AI_NOTE_MAX). */
  aiUse?: "some";
  aiNote?: string;
  createdAt: string;
  updatedAt: string;
};

// ---- Helpers ----------------------------------------------------------------

export function isNpcTier(value: unknown): value is NpcTier {
  return typeof value === "number" && (NPC_TIERS as readonly number[]).includes(value);
}

export function npcTierRules(tier: NpcTier): NpcTierRules {
  return NPC_TIER_RULES[tier];
}

/** Effective wounds / Stress Limit / movement, applying tier defaults. */
export function resolveNpcStats(record: Pick<NpcRecordV1, "tier" | "wounds" | "stressLimit" | "movement">) {
  const rules = NPC_TIER_RULES[record.tier];
  return {
    wounds: record.wounds ?? { ...rules.wounds },
    stressLimit: record.stressLimit ?? rules.stressLimit,
    movement: record.movement ?? NPC_DEFAULT_MOVEMENT_FT,
  };
}

/** Unlisted Competencies are +0. */
export function npcCompetency(record: Pick<NpcRecordV1, "competencies">, id: NpcCompetencyId): number {
  return record.competencies[id] ?? 0;
}

/** Modifier an NPC uses when a rule asks for a PC skill (e.g. Parry → Melee). */
export function npcModifierForSkill(record: Pick<NpcRecordV1, "competencies">, skillId: string): number {
  const id = NPC_SKILL_COMPETENCY[skillId];
  return id ? npcCompetency(record, id) : 0;
}

/** All 13 Competencies with their effective modifier, for a "show all" view. */
export function listNpcCompetencies(record: Pick<NpcRecordV1, "competencies">) {
  return NPC_COMPETENCY_IDS.map((id) => ({
    id,
    label: NPC_COMPETENCY_LABELS[id],
    value: npcCompetency(record, id),
    listed: record.competencies[id] != null && record.competencies[id] !== 0,
  }));
}

/** Expand the tier's distribution into ratings, highest first: Tier 2 → [3, 2, 2]. */
export function npcExpectedCompetencyRatings(tier: NpcTier): number[] {
  return NPC_TIER_RULES[tier].competencies.flatMap((slot) => Array<number>(slot.count).fill(slot.rating));
}

export function npcNaturalAttackOptionForRoll(d6: number): NpcNaturalAttackOption {
  const option = NPC_NATURAL_ATTACK_OPTIONS.find((o) => d6 >= o.roll[0] && d6 <= o.roll[1]);
  if (!option) throw new RangeError(`d6 roll must be 1-6, got ${d6}`);
  return option;
}

/**
 * Optional Natural Attack Generator: base damage from the tier (defaults to the
 * low end of its range), adjusted by the chosen/rolled attack type.
 */
export function buildNpcNaturalAttack(
  tier: NpcTier,
  kind: NpcNaturalAttackKind,
  fields: Omit<NpcAttack, "source" | "useDC" | "damage"> & { baseDamage?: number },
): NpcAttack {
  const option = NPC_NATURAL_ATTACK_OPTIONS.find((o) => o.kind === kind);
  if (!option) throw new RangeError(`unknown natural attack kind: ${kind}`);
  const { baseDamage, ...rest } = fields;
  const base = baseDamage ?? NPC_TIER_RULES[tier].naturalDamage.min;
  return {
    ...rest,
    source: "natural",
    useDC: option.useDC,
    damage: Math.max(1, base + option.damageModifier),
  };
}

export function formatNpcWounds(wounds: NpcWounds): string {
  const parts = [`${wounds.light}L`];
  if (wounds.moderate) parts.push(`${wounds.moderate}M`);
  if (wounds.heavy) parts.push(`${wounds.heavy}H`);
  return parts.join(" / ");
}

// ---- AI image prompts --------------------------------------------------------

const NPC_IMAGE_TYPE_NOUNS: Record<NpcType, string> = {
  human: "a human or humanoid",
  robot: "a robot",
  fauna: "an animal or creature",
  flora: "a plant or plant-like organism",
  nanite: "a nanite entity, a shifting swarm of microscopic machines",
};

/**
 * A first draft of the subject description for an AI-generated portrait or token,
 * built from the stat block. The server adds the house art style and the framing
 * for the image kind; the editor lets the user rewrite this before generating.
 */
export function buildNpcImagePrompt(
  npc: Pick<NpcRecordV1, "name" | "type" | "whisperTouched" | "faction" | "description" | "attacks" | "armour" | "specials">,
): string {
  const parts: string[] = [];
  const name = npc.name.trim();
  const faction = npc.faction?.trim();
  parts.push(`${name ? `${name}, ` : ""}${NPC_IMAGE_TYPE_NOUNS[npc.type]}${faction ? ` of the ${faction}` : ""}.`);
  const description = npc.description?.trim();
  if (description) parts.push(/[.!?]$/.test(description) ? description : `${description}.`);
  const weapons = (npc.attacks ?? []).map((a) => a.name.trim()).filter(Boolean);
  if (weapons.length) parts.push(`${npc.type === "human" || npc.type === "robot" ? "Armed with" : "Attacks with"}: ${weapons.join(", ")}.`);
  const armour = (npc.armour ?? []).map((a) => a.name.trim()).filter(Boolean);
  if (armour.length) parts.push(`${npc.type === "human" ? "Wearing" : "Protected by"}: ${armour.join(", ")}.`);
  // Unsettling Manifestations are descriptive, so their text goes in; Lesser/Greater ones are
  // mechanical, so only their (evocative) names do. Plain Specials are mechanics: left out.
  const specials = npc.specials ?? [];
  const unsettling = specials
    .filter((s) => s.kind === "unsettling" && s.name.trim())
    .map((s) => (s.effect.trim() ? `${s.name.trim()} (${s.effect.trim().replace(/[.\s]+$/, "")})` : s.name.trim()));
  const powers = specials
    .filter((s) => (s.kind === "lesser" || s.kind === "greater") && s.name.trim())
    .map((s) => s.name.replace(/\s*\(X\)\s*$/i, "").trim());
  if (npc.whisperTouched || unsettling.length || powers.length) {
    const hints = [
      ...(unsettling.length ? [`its strangeness: ${unsettling.join("; ")}`] : []),
      ...(powers.length ? [`hint at its Whisperspace powers: ${powers.join(", ")}`] : []),
    ];
    parts.push(
      hints.length
        ? `Whisper-touched, shown subtly and uncannily rather than as obvious magic; ${hints.join("; ")}.`
        : "Whisper-touched: subtly wrong in an uncanny way, with faint signs of an alien influence (an unnatural glint in the eyes, slightly distorted features or light).",
    );
  }
  return parts.join(" ");
}
