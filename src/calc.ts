import { CALC_API_BASE } from "./config";

// The calculator is only arithmetic: the same question always has the same answer, so it's asked once. A table
// playing in one room shares an address, and with it the calculator's limit (120 a minute).
const REMEMBERED = 300;
const answers = new Map<string, Promise<string>>();

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const asked = JSON.stringify(body ?? {});
  const key = `${path} ${asked}`;
  let answer = answers.get(key);
  if (!answer) {
    answer = ask(path, asked);
    answers.set(key, answer);
    // A failure isn't an answer: the next one asks again.
    answer.catch(() => answers.delete(key));
    if (answers.size > REMEMBERED) answers.delete(answers.keys().next().value!);
  }
  // Read afresh each time, so nobody changes someone else's copy.
  return JSON.parse(await answer) as T;
}

/** Asked again after these, when the calculator can't be reached, is busy or has had too many questions: a hit waits on the answer. */
const AGAIN_AFTER_MS = [500, 2000, 6000];

async function ask(path: string, body: string): Promise<string> {
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(`${CALC_API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    }).catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
    if (!(res instanceof Error) && res.ok) return res.text();
    const passing = res instanceof Error || res.status === 429 || res.status >= 500;
    if (passing && attempt < AGAIN_AFTER_MS.length) {
      await new Promise((resolve) => setTimeout(resolve, AGAIN_AFTER_MS[attempt]! * (1 + Math.random() / 2)));
      continue;
    }
    if (res instanceof Error) throw res;
    const text = await res.text().catch(() => "");
    throw new Error(`Calc API error ${res.status}: ${text || res.statusText}`);
  }
}

export type CalcAttackOutcome = {
  total: number;
  useDC: number;
  margin: number;
  hit: boolean;
  isCrit: boolean;
  critExtra: number;
  baseDamage: number;
  totalDamage: number;
  stressDelta: number;
  message: string;
};

export async function calcAttack(opts: {
  total: number;
  useDC: number;
  weaponDamage: number;
  label?: string;
  /** How far over the DC a critical hit is: 4 (default), or 6 for a character at stress 6-8. */
  extremeBy?: number;
  /** false: a critical hit adds no damage (an Automatic weapon's burst); its other effects stay. */
  critDamage?: boolean;
}): Promise<CalcAttackOutcome> {
  return postJson<CalcAttackOutcome>("/attack", opts);
}

export async function calcCritExtra(opts: { margin: number }): Promise<{ critExtra: number }> {
  return postJson("/crit-extra", opts);
}

export async function calcDamage(opts: {
  incomingDamage: number;
  stressDelta?: number;
  unmitigated?: boolean;
  armour?: any;
  wounds?: any;
  stress?: any;
  /** Wound track size; defaults to the PC track (4 light / 2 moderate / 1 heavy). NPCs pass their tier's track. */
  woundCaps?: { light: number; moderate: number; heavy: number };
  /** The armour's Protection against this hit, after Resist, Vulnerable, Frontal Shielding and Piercing; else its own. */
  protection?: number;
  /** Shredding (X). */
  shredding?: number;
  /** Causes light wounds only. */
  nonlethal?: boolean;
}): Promise<{ wounds: any; armour?: any; stress: any; stressDelta: number }> {
  return postJson("/damage", opts);
}

export async function calcDeriveAttributes(opts: {
  skills: Record<string, number>;
  inherentSkills: Array<{ id: string; attribute: "phys" | "ref" | "soc" | "ment" }>;
}): Promise<{ phys: number; ref: number; soc: number; ment: number }> {
  return postJson("/derive-attributes", opts);
}

export async function calcDeriveCuf(opts: { skills: Record<string, number> }): Promise<{ cuf: number }> {
  return postJson("/derive-cuf", opts);
}

export async function calcSkillNotation(opts: {
  netDice: number;
  modifier: number;
  label: string;
}): Promise<{ notation: string }> {
  return postJson("/skill-notation", opts);
}

export async function calcSkillMod(opts: {
  learnedByFocus: Record<string, Array<{ id: string }>>;
  skillId: string;
  ranks?: Record<string, number>;
  learningFocus?: string;
  skillMods?: Record<string, number>;
}): Promise<{ modifier: number }> {
  return postJson("/skill-mod", opts);
}

export async function calcStatusDeltas(opts: { statuses: string[] }): Promise<{ deltas: Record<string, number> }> {
  return postJson("/status-deltas", opts);
}

export async function calcStatusApply(opts: {
  derived: Record<string, any>;
  statuses: string[];
}): Promise<{ derived: Record<string, any>; deltas: Record<string, number> }> {
  return postJson("/status-apply", opts);
}

export async function calcAmmoMax(opts: { weapon: any }): Promise<{ ammoMax: number }> {
  return postJson("/ammo-max", opts);
}
