// Nanomancy rules data shared by the builder and the bestiary: fields, range bands and the
// Nanomantic Effects table. test/nanomancy.test.ts compares the table against the published
// rules chapter so a rules edit cannot drift silently.
import { NPC_TIER_RULES, npcSpecialSlotsUsed, type NpcRecordV1, type NpcSpecial } from "./npc";

export type NanomancyField = "burner" | "physic" | "kinetic";
export type NanomancyRangeBand = "Melee" | "Very Near" | "Near" | "Medium" | "Long" | "Very Long" | "Extreme";

export type NanomancyEffect = {
  id: string;
  name: string;
  field: NanomancyField;
  /** A number, "9-nd" (9 minus ND) or "counter" (the incoming Nanomancy roll). */
  dc: number | "9-nd" | "counter";
  range: NanomancyRangeBand;
  stressBase: number;
  stressPerAction: number;
  actionMin: number;
  actionMax: number;
  /** As the rules write it, e.g. "2", "1 to 3", "1 reaction". */
  actionLabel: string;
  /** The rules' effect text. */
  summary: string;
};

export const NANOMANCY_RANGE_BANDS: NanomancyRangeBand[] = ["Melee", "Very Near", "Near", "Medium", "Long", "Very Long", "Extreme"];
export const NANOMANCY_FIELDS: NanomancyField[] = ["burner", "physic", "kinetic"];
export const nanomancyFieldLabel = (field: NanomancyField) => `${field.charAt(0).toUpperCase()}${field.slice(1)}`;

/** Nanomancy feat: "Choose a Nanomancy Field; pick one Nanomantic Effect from your field and one from another field." */
export const NANOMANCY_FEAT_NAME = "Nanomancy";
export const NANOMANCY_FEAT_REQUIREMENT = { attribute: "ment", value: 2 } as const;

const effect = (
  id: string,
  name: string,
  field: NanomancyField,
  dc: NanomancyEffect["dc"],
  range: NanomancyRangeBand,
  [stressBase, stressPerAction]: [number, number],
  [actionMin, actionMax, actionLabel]: [number, number, string],
  summary: string
): NanomancyEffect => ({ id, name, field, dc, range, stressBase, stressPerAction, actionMin, actionMax, actionLabel, summary });

export const NANOMANCY_EFFECTS: NanomancyEffect[] = [
  effect("thermal-bloom", "Thermal Bloom", "burner", 8, "Near", [1, 0], [2, 2, "2"],
    "Burst of heat energy at target location; deal half ND (rounded up) damage to anything within Very Near range of target."),
  effect("absolute-zero", "Absolute Zero", "burner", 9, "Very Near", [2, 0], [2, 2, "2"],
    "Removal of all heat at target location; deal 2 * ND damage to anything within melee range of target."),
  effect("static-burst", "Static Burst", "burner", 7, "Very Near", [2, 1], [1, 3, "1 to 3"],
    "Electrical energy crackles through the air. Choose an initial target, then additional targets (number of actions spent equals total number of targets). Each target must be within Very Near range of at least one other chosen target and be capable of conducting electricity. Deal ND damage to the first and half ND (rounded up) damage to any other targets. In addition, apply EMP (0 + ND) to anything within melee range of any of the target."),
  effect("nullify", "Nullify", "burner", "counter", "Very Near", [1, 0], [1, 1, "1 reaction"],
    "Counter a Nanomantic Effect. DC = the effect’s Nanomancy roll. Extreme success: negate the effect. In addition, that effect cannot be attempted again for 1 * ND minute(s). Success: negate the effect."),
  effect("regenerative-cloud", "Regenerative Cloud", "physic", 11, "Melee", [3, 1], [1, 3, "1 to 3"],
    "Create a target location. For the duration, all living creatures within Very Near range of that location heal at a rate of half ND (rounded up) light wounds at the start of each of their turns. This effect lasts 1 round for each action used. Extreme success: this effect may heal (and will prioritize) moderate wounds."),
  effect("knit-together", "Knit Together", "physic", "9-nd", "Melee", [2, 0], [2, 2, "2"],
    "Heal up to 1 + half ND (rounded up) light or moderate wounds on target creature. Extreme success: you may heal heavy wounds with this effect as well. Failure: give target Bleeding (1). Extreme failure: give target Bleeding (2)."),
  effect("exsanguinate", "Exsanguinate", "physic", 7, "Melee", [1, 0], [1, 1, "1"],
    "Give target Bleeding (1 + ND)."),
  effect("horrifying-hallucinations", "Horrifying Hallucinations", "physic", 9, "Melee", [2, 0], [2, 2, "2"],
    "Impose Blinded on target creature for rounds equal to ND + 1. While affected, target gains +1 stress at the end of each of their turns. Extreme success: target gains +2 stress at the end of each of their turns instead. Target may attempt a Willpower or Composure (DC6 + ND) check at the end of each of their turns to end the effect early."),
  effect("macabre-puppeteering", "Macabre Puppeteering", "physic", 12, "Melee", [3, 0], [3, 3, "3"],
    "Take control of target creature’s motor functions for 1 + half ND rounds. On each of that creature’s turns, you may use 1 reaction to dictate their actions. Target may attempt a Willpower (DC4 + ND) check at the end of each of their turns to end the effect early."),
  effect("push-pull", "Push/Pull", "kinetic", 5, "Long", [1, 0], [2, 2, "2"],
    "Move an object no more than 10 bulk up to 10 * ND ft in any direction. For each range band closer than long, increase the bulk this effect can move by 5. If the object collides with something else, deal 1 * ND damage to it."),
  effect("crush", "Crush", "kinetic", 9, "Medium", [2, 0], [1, 1, "1"],
    "Deal 1 + ND damage. If target is Immobile, double the damage dealt."),
  effect("hold", "Hold", "kinetic", 7, "Medium", [3, 0], [3, 3, "3"],
    "Impose Immobile on target for ND number of rounds. Target may attempt an Endurance or Athletics (DC6 + ND) check at the end of each of their turns to end the effect early."),
  effect("shrapnel", "Shrapnel", "kinetic", 8, "Near", [0, 1], [1, 3, "1 to 3"],
    "Deal 1 + ND damage to anything within melee range of target. Increase the range of this effect by 1 range band for each action used beyond 1."),
];

export const findNanomancyEffect = (id: string) => NANOMANCY_EFFECTS.find((e) => e.id === id);

export function nanomancyDcLabel(dc: NanomancyEffect["dc"]): string {
  if (dc === "9-nd") return "9 - ND";
  if (dc === "counter") return "the incoming Nanomancy roll";
  return String(dc);
}

export function nanomancyStressLabel(e: Pick<NanomancyEffect, "stressBase" | "stressPerAction">): string {
  return e.stressPerAction ? `${e.stressBase} + ${e.stressPerAction} per action` : String(e.stressBase);
}

/** "1 action", "2 actions", "1 to 3 actions" or "1 reaction": wording NPC Special parsing understands. */
export function nanomancyCostLabel(e: Pick<NanomancyEffect, "actionMin" | "actionMax" | "actionLabel">): string {
  if (/reaction/i.test(e.actionLabel)) return "1 reaction";
  if (e.actionMin === e.actionMax) return `${e.actionMin} action${e.actionMin === 1 ? "" : "s"}`;
  return `${e.actionMin} to ${e.actionMax} actions`;
}

/** Prefix that marks an NPC Special as a Nanomantic Effect. */
export const NPC_NANOMANCY_SPECIAL_PREFIX = "Nanomancy: ";

/**
 * A Nanomantic Effect as an NPC Special. NPCs roll 1d12 + Mental + current Stress and their
 * abilities must still be listed under Specials (rules: Enemy NPCs, Step 2).
 */
export function nanomancyNpcSpecial(e: NanomancyEffect): NpcSpecial {
  return {
    name: `${NPC_NANOMANCY_SPECIAL_PREFIX}${e.name}`,
    effect:
      `${nanomancyFieldLabel(e.field)}. ${nanomancyCostLabel(e)}, range ${e.range}. ` +
      `Roll 1d12 + Mental + current Stress vs DC ${nanomancyDcLabel(e.dc)}; gain ${nanomancyStressLabel(e)} Stress. ` +
      e.summary,
  };
}

/**
 * The rules' effect text with ND worked out, e.g. at ND 3 "deal 1 + ND damage" reads
 * "deal 4 damage" and "half ND (rounded up)" reads "2".
 */
export function nanomancyTextForNd(text: string, nd: number): string {
  const n = Math.max(0, Math.trunc(nd));
  const half = Math.ceil(n / 2);
  return text
    .replace(/(\d+)\s*\+\s*half ND(?: \(rounded up\))?/g, (_, a) => String(Number(a) + half))
    .replace(/half ND(?: \(rounded up\))?/g, String(half))
    .replace(/(\d+)\s*\*\s*ND\b/g, (_, a) => String(Number(a) * n))
    .replace(/DC\s*(\d+)\s*\+\s*ND\b/g, (_, a) => `DC ${Number(a) + n}`)
    .replace(/(\d+)\s*\+\s*ND\b/g, (_, a) => String(Number(a) + n))
    .replace(/\bND\s*\+\s*(\d+)/g, (_, a) => String(n + Number(a)))
    .replace(/\bND number of\b/g, String(n))
    .replace(/\bND\b/g, String(n));
}

/** An effect's DC as a number (`counterDc`: the roll being countered). */
export function resolveNanomancyDC(dc: NanomancyEffect["dc"], nd: number, counterDc: number): number {
  if (dc === "9-nd") return Math.max(0, 9 - nd);
  if (dc === "counter") return Math.max(0, Math.trunc(counterDc));
  return Math.max(0, Math.trunc(dc));
}

export type NanomancyOutcome = "extreme_success" | "success" | "failure" | "extreme_failure" | "auto_fail_nd0";

/** `extremeBy`: how far over the DC an extreme success is (rules/stress.ts extremeSuccessBy). */
export function resolveNanomancyOutcome(total: number, dc: number, effectiveNd: number, extremeBy = 4): NanomancyOutcome {
  if (effectiveNd <= 0) return "auto_fail_nd0";
  const delta = total - dc;
  if (delta >= extremeBy) return "extreme_success";
  if (delta >= 0) return "success";
  if (delta <= -4) return "extreme_failure";
  return "failure";
}

/** Extra damage on a critical hit, by how far the roll beat the DC (rules, Critical Hits). */
const critExtra = (margin: number): number => (margin >= 9 ? 4 : margin >= 7 ? 3 : margin >= 4 ? 2 : 0);

/** An extreme success: "use the critical hit table; instead of extra damage, raise the ND for the effect by that much" (the area's ND stays). */
export const nanomancyNdBoost = (outcome: NanomancyOutcome, margin: number): number => (outcome === "extreme_success" ? critExtra(margin) : 0);

/** What a cast does to the caster: its stress cost; on an extreme failure +1 more, or 1 unmitigated damage if that "would raise your stress above 4". */
export function nanomancyBacklash(outcome: NanomancyOutcome, stress: number, cost: number): { stress: number; damage: number } {
  if (outcome !== "extreme_failure") return { stress: cost, damage: 0 };
  return stress + cost + 1 > 4 ? { stress: cost, damage: 1 } : { stress: cost + 1, damage: 0 };
}

/** NPC Special slots (rules: one for most enemies, two or three for dangerous ones). */
export const NPC_SPECIAL_SLOTS = 3;

/** True when an NPC Special is a Nanomantic Effect added by nanomancyNpcSpecial. */
export const isNanomancyNpcSpecial = (special: Pick<NpcSpecial, "name">) => special.name.startsWith(NPC_NANOMANCY_SPECIAL_PREFIX);

/**
 * Quick nanomancer: an NPC's field and Nanomantic Effects as Specials, like the PC feat (one
 * effect from its field, one from another; Tier 4+ get a second from their field), within the
 * free Special slots, and Mental raised to the tier's top Competency rating (NPCs roll
 * 1d12 + Mental + current Stress). Effects the NPC already has are not added twice.
 */
export function withNpcNanomancy(
  record: NpcRecordV1,
  field: NanomancyField,
  rng: () => number = Math.random
): Pick<NpcRecordV1, "competencies" | "specials"> {
  const specials = [...(record.specials ?? [])];
  const known = new Set(specials.filter(isNanomancyNpcSpecial).map((s) => s.name));
  const free = Math.max(0, NPC_SPECIAL_SLOTS - npcSpecialSlotsUsed(specials));
  const wanted = Math.min(free, record.tier >= 4 ? 3 : 2);
  const pick = (pool: NanomancyEffect[]) => {
    const fresh = pool.filter((e) => !known.has(nanomancyNpcSpecial(e).name));
    const chosen = fresh[Math.floor(rng() * fresh.length)];
    if (chosen) known.add(nanomancyNpcSpecial(chosen).name);
    return chosen;
  };
  const own = NANOMANCY_EFFECTS.filter((e) => e.field === field);
  const other = NANOMANCY_EFFECTS.filter((e) => e.field !== field);
  const order = [own, other, own].slice(0, wanted);
  for (const pool of order) {
    const chosen = pick(pool);
    if (chosen) specials.push(nanomancyNpcSpecial(chosen));
  }
  const top = NPC_TIER_RULES[record.tier].competencies[0]?.rating ?? 1;
  const mental = Math.max(record.competencies.mental ?? 0, top);
  return { competencies: { ...record.competencies, mental }, specials };
}

const asNumber = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : fallback);
const asText = (v: unknown, fallback = "") => (typeof v === "string" && v.trim() ? v.trim() : fallback);

/** "2", "1 to 3": how the rules write an action range. */
export const actionRangeLabel = (min: number, max: number) => (min === max ? String(min) : `${min} to ${max}`);

/**
 * A homebrew nanomantic effect (character API `kind: "nanomancy"`, dc as text) as a NanomancyEffect.
 * `id` should never clash with official ids (the builder and sheet use "hb-<homebrew id>").
 */
export function nanomancyEffectFromEntry(id: string, entry: Record<string, unknown>): NanomancyEffect {
  const rawDc = asText(entry.dc).toLowerCase();
  const dc: NanomancyEffect["dc"] = rawDc === "9-nd" || rawDc === "counter" ? rawDc : asNumber(rawDc, 8);
  const field = NANOMANCY_FIELDS.find((f) => f === entry.field) ?? "burner";
  const range = NANOMANCY_RANGE_BANDS.find((r) => r.toLowerCase() === asText(entry.range).toLowerCase()) ?? "Near";
  const actionMin = asNumber(entry.actionMin, 1);
  const actionMax = Math.max(actionMin, asNumber(entry.actionMax, actionMin));
  return {
    id,
    name: asText(entry.name, "Homebrew effect"),
    field,
    dc,
    range,
    stressBase: asNumber(entry.stressBase, 0),
    stressPerAction: asNumber(entry.stressPerAction, 0),
    actionMin,
    actionMax,
    actionLabel: asText(entry.actionLabel, actionRangeLabel(actionMin, actionMax)),
    summary: asText(entry.summary),
  };
}
