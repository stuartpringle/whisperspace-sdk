// Empathy rules data shared by the builder and the bestiary: paths, the Empath feats and the
// Empathic Abilities table. test/empathy.test.ts compares the table against the published
// rules chapter so a rules edit cannot drift silently.
import { NPC_TIER_RULES, npcSpecialSlotsUsed, type NpcRecordV1, type NpcSpecial } from "./npc";
import { NPC_SPECIAL_SLOTS } from "./nanomancy";

export type EmpathPath = "reader" | "pusher" | "vessel";
export const EMPATH_PATHS: EmpathPath[] = ["reader", "pusher", "vessel"];
export const empathPathLabel = (path: EmpathPath) => `${path.charAt(0).toUpperCase()}${path.slice(1)}`;

/** "Using a Reader empathic ability requires the Empath: Reader feat." Each feat grants all of its path's abilities. */
export const empathFeatName = (path: EmpathPath) => `Empath: ${empathPathLabel(path)}`;

/** The path an Empath feat unlocks; accepts "Empath: Reader" and the feat table's older "Reader". */
export function empathPathForFeat(name?: string): EmpathPath | undefined {
  const key = String(name ?? "").trim().toLowerCase().replace(/^empath\s*:\s*/, "");
  return EMPATH_PATHS.find((path) => path === key);
}

/**
 * The path any Empath feat unlocks, by name, lowercased: "Empath: Reader" -> "reader", and a
 * homebrew path's feat "Empath: Shade" -> "shade". Homebrew paths are made as such feats.
 */
export function empathPathKeyForFeat(name?: string): string | undefined {
  const match = String(name ?? "").trim().match(/^empath\s*:\s*(.+)$/i);
  if (match) return match[1].trim().toLowerCase();
  return empathPathForFeat(name);
}

/** "Shade" from "shade" (official paths: "Reader"). */
export const empathPathKeyLabel = (key: string) => key.replace(/\b\w/g, (c) => c.toUpperCase());

/** "Roll 1d12 + SOC (DC determined by the Empathic Ability being used)." */
export const EMPATHY_CHECK = "1d12 + SOC";

export type EmpathicAbility = {
  id: string;
  name: string;
  path: EmpathPath;
  /** As the rules write it: "10", "8 + stress", "12 - target’s stress", or "-" (passive). */
  dc: string;
  range: string;
  /** 0 for passive abilities. */
  actionMin: number;
  actionMax: number;
  /** As the rules write it, e.g. "2", "1 to 3", "2-3", "-". */
  actionLabel: string;
  /** The rules text; list items start with "• ", one per line. */
  text: string;
};

const ability = (
  id: string,
  name: string,
  path: EmpathPath,
  dc: string,
  range: string,
  [actionMin, actionMax, actionLabel]: [number, number, string],
  text: string
): EmpathicAbility => ({ id, name, path, dc, range, actionMin, actionMax, actionLabel, text });

/** A homebrew empathic ability on a character: any path, official or homebrew (by path key). */
export type CustomEmpathicAbility = Omit<EmpathicAbility, "path"> & { path: string };

export const EMPATHIC_ABILITIES: EmpathicAbility[] = [
  ability("emotional-attunement", "Emotional Attunement", "reader", "8 + stress", "Very Near", [2, 2, "2"],
    "Form an Empathic Bond with target. When you have an Empathic Bond:\n• All your other Empathic Abilities targeting bonded creature are bumped up one level of success. So an extreme failure becomes a failure, a failure becomes a success, etc.\n• Once per round, you may use 1 reaction to reduce stress gained by bonded creature by 1 (minimum 1).\n• Whenever bonded creature suffers stress, you take half of that stress (rounded up) while it takes the remainder.\nYou may have no more than one Empathic Bond at a time. You may dismiss an Empathic Bond by using 1 action. This ability cannot be Heightened."),
  ability("sense-violence", "Sense Violence", "reader", "-", "Medium", [0, 0, "-"],
    "Violent emotions have a particular tang to them, reminiscent of a metallic taste. You are aware of these around you at all times, though you cannot determine the exact origin.\n• You cannot be Surprised by living creatures.\n• You gain +1 bonus die on Initiative rolls against living creatures.\n• Heightened: you know the exact origin of these emotions. Additionally, the first attack by a living creature against you each combat suffers +1 penalty die."),
  ability("read-motive", "Read Motive", "reader", "10", "Medium", [1, 1, "1"],
    "Discern what underlying emotions are influencing target creature’s current actions. What drives a merchant: greed or necessity?\n• Heightened: you gain knowledge of target’s greatest emotional lever: their greatest fear, desire, or hope."),
  ability("sow-chaos", "Sow Chaos", "pusher", "8", "Very Near", [1, 3, "1 to 3"],
    "Transfer stress (amount equal to number of actions spent) from yourself to target creature.\n• Heightened: transfer twice as much stress to target instead."),
  ability("reap-carnage", "Reap Carnage", "pusher", "12 - target’s stress", "Melee", [2, 2, "2"],
    "Impose the Frenzied condition on target. At the end of the target’s turns, they may roll a Composure or Willpower (DC8) check to end this condition.\n• Heightened: target creature ignores all penalty dice for the duration of Frenzied."),
  ability("lash-out", "Lash Out", "pusher", "9", "Near", [2, 3, "2-3"],
    "Release a violent surge of emotions to all creatures within Near range of you. Every living creature in range gains 1 stress for every 2 stress you currently have (minimum 1). You reduce your stress by half the total stress inflicted (rounded up). Creatures who receive stress this way must immediately roll Composure (DC8) or gain the Demoralized condition.\n• Heightened: you may exclude yourself and any bonded creature from the distribution."),
  ability("siphon-tumult", "Siphon Tumult", "vessel", "6 + target’s stress", "Very Near", [1, 1, "1"],
    "Remove up to 2 stress from target creature. Gain stress equal to the amount removed. If target is reduced to 0 stress in this way, they may ignore the next instance of stress gain before the end of the day.\n• Heightened: remove up to 4 stress instead."),
  ability("take-the-burden", "Take the Burden", "vessel", "10", "Melee", [2, 2, "2"],
    "Transfer one negative mental condition from target creature to yourself.\n• Heightened: while you are affected by this condition, the target cannot regain it again from the same source."),
  ability("emotional-grounding", "Emotional Grounding", "vessel", "8", "Near", [1, 2, "1-2"],
    "Until the start of your next turn, choose one per action spent:\n• Target reduces all stress gain by 1.\n• Target gains +1 bonus die on Composure checks\nYou immediately gain 1 stress per action spent when using this ability.\n• Heightened: you may apply this effect to yourself as well."),
];

export const isPassiveEmpathicAbility = (a: Pick<EmpathicAbility, "actionMax">) => a.actionMax === 0;

/** "1 action", "2 actions", "1 to 3 actions", or "Passive". */
export function empathyCostLabel(a: Pick<EmpathicAbility, "actionMin" | "actionMax">): string {
  if (a.actionMax === 0) return "Passive";
  if (a.actionMin === a.actionMax) return `${a.actionMin} action${a.actionMin === 1 ? "" : "s"}`;
  return `${a.actionMin} to ${a.actionMax} actions`;
}

/**
 * An ability's DC as a number: "8 + stress" with your stress, "12 - target's stress" and "6 + target's stress" with
 * theirs; an unwilling target adds its Composure rank. Null for a passive ability (nothing to roll).
 */
export function empathyDc(dc: string, at: { stress: number; targetStress?: number; composure?: number }): number | null {
  const m = String(dc).trim().match(/^(\d+)(?:\s*([+-])\s*(target[’']s\s+)?stress)?$/i);
  if (!m) return null;
  const stress = !m[2] ? 0 : (m[3] ? at.targetStress ?? 0 : at.stress) * (m[2] === "-" ? -1 : 1);
  return Math.max(0, Number(m[1]) + stress + (at.composure ?? 0));
}

/** Prefix that marks an NPC Special as an Empathic Ability. */
export const NPC_EMPATHY_SPECIAL_PREFIX = "Empathy: ";
export const isEmpathyNpcSpecial = (special: Pick<NpcSpecial, "name">) => special.name.startsWith(NPC_EMPATHY_SPECIAL_PREFIX);

/**
 * An Empathic Ability as an NPC Special. NPCs roll Social for Empathic ability checks, and
 * checks to resist an Empath use Willpower (rules: Enemy NPCs).
 */
export function empathyNpcSpecial(a: EmpathicAbility): NpcSpecial {
  const roll = isPassiveEmpathicAbility(a)
    ? `Passive, range ${a.range}.`
    : `${empathyCostLabel(a)}, range ${a.range}. Roll 1d12 + Social vs DC ${a.dc} (unwilling targets add their Composure, or Willpower for NPCs). Extreme success: Heightened; extreme failure: +1 Stress.`;
  return { name: `${NPC_EMPATHY_SPECIAL_PREFIX}${a.name}`, effect: `${empathPathLabel(a.path)}. ${roll} ${a.text.replace(/\n• /g, " • ").replace(/\n/g, " ")}` };
}

/**
 * Quick empath: a path's abilities as Specials in the free slots (the feat grants all three),
 * and Social raised to the tier's top Competency rating. Abilities already listed aren't added twice.
 */
export function withNpcEmpathy(record: NpcRecordV1, path: EmpathPath): Pick<NpcRecordV1, "competencies" | "specials"> {
  const specials = [...(record.specials ?? [])];
  let free = Math.max(0, NPC_SPECIAL_SLOTS - npcSpecialSlotsUsed(specials));
  for (const a of EMPATHIC_ABILITIES.filter((x) => x.path === path)) {
    const special = empathyNpcSpecial(a);
    if (free <= 0) break;
    if (specials.some((s) => s.name === special.name)) continue;
    specials.push(special);
    free -= 1;
  }
  const top = NPC_TIER_RULES[record.tier].competencies[0]?.rating ?? 1;
  return { competencies: { ...record.competencies, social: Math.max(record.competencies.social ?? 0, top) }, specials };
}

/** A homebrew empathic ability (character API `kind: "empathy"`) as a CustomEmpathicAbility. */
export function empathicAbilityFromEntry(id: string, entry: Record<string, unknown>): CustomEmpathicAbility {
  const text = (v: unknown, fallback = "") => (typeof v === "string" && v.trim() ? v.trim() : fallback);
  const n = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
  const actionMin = n(entry.actionMin, 1);
  const actionMax = Math.max(actionMin, n(entry.actionMax, actionMin));
  return {
    id,
    name: text(entry.name, "Homebrew ability"),
    path: text(entry.path, "reader").toLowerCase(),
    dc: text(entry.dc, "-"),
    range: text(entry.range, "-"),
    actionMin,
    actionMax,
    actionLabel: text(entry.actionLabel, actionMax === 0 ? "-" : actionMin === actionMax ? String(actionMin) : `${actionMin} to ${actionMax}`),
    text: text(entry.text),
  };
}
