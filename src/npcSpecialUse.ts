// How an NPC Special is used at the table, read from its rules text:
// - its cost (actions / reaction), including per-rank costs for "(X)" manifestations;
// - whether targets must make a check to resist it (then the NPC rolls nothing:
//   the GM calls for the check and each target rolls), with its DC and per-outcome
//   effects (and Stress gained, which can be applied automatically);
// - otherwise whether the NPC rolls something itself.
import type { NpcSpecial } from "./npc";

export type CheckOutcome = "extreme_success" | "success" | "failure" | "extreme_failure";

/** Core rule: success if total >= DC; beating or missing the DC by 4+ is extreme (`extremeBy`: 6 for a character at stress 6-8, successes only). */
export function checkOutcome(total: number, dc: number, extremeBy = 4): CheckOutcome {
  const margin = Math.trunc(total) - Math.trunc(dc);
  if (margin >= extremeBy) return "extreme_success";
  if (margin >= 0) return "success";
  if (margin <= -4) return "extreme_failure";
  return "failure";
}

export const CHECK_OUTCOME_LABELS: Record<CheckOutcome, string> = {
  extreme_success: "Extreme Success",
  success: "Success",
  failure: "Failure",
  extreme_failure: "Extreme Failure",
};

export type SpecialCheck = {
  /** Check names as written, e.g. ["Athletics", "Evade"] or ["MENT"]. The target picks one. */
  options: string[];
  dc: number;
  /** What happens on each outcome (already resolved for the rank; "" = nothing stated). */
  effects: Record<CheckOutcome, string>;
  /** Stress the target gains on each outcome, when the text states it. */
  stress: Record<CheckOutcome, number>;
  /** Damage the target suffers on each outcome (armour still applies), when the text states it. */
  damage: Record<CheckOutcome, number>;
};

export type NpcSpecialUse = {
  /** "1 action", "2 actions", "Reaction", or null for passives. */
  cost: string | null;
  /** For "(X)" Specials: the rank used (from the NPC's slot cost) and the highest rank. */
  rank?: number;
  maxRank?: number;
  /** The Special's text without its rank table, with X filled in. */
  summary: string;
  /** Targets must resist with a check: call for it instead of rolling for the NPC. */
  check: SpecialCheck | null;
  /** The NPC itself rolls (e.g. "it may roll Toughness (DC 8)"). */
  npcRolls: boolean;
};

const COST_RE = /\b(\d+)\s+actions?\b|\breactions?\b/i;
const CHECK_RE =
  /\b(?:must make|makes|make)\s+an?\s+([A-Za-z]+(?:\s+or\s+[A-Za-z]+)*)\s*(?:\(\s*(DC[^)]*)\)\s*check|check\s*\(\s*(DC[^)]*)\))/i;
const RANK_ROW_RE = /^(.+?)\s*\((\d+)\)\s*\|\s*([^|]*)\|\s*(.+)$/;

function costLabel(text: string): string | null {
  const m = COST_RE.exec(text);
  if (!m) return null;
  return m[1] ? `${m[1]} action${m[1] === "1" ? "" : "s"}` : "Reaction";
}

/** "DC8", "DC 6 + X", "DC5 + [X * 2]" → number for the given rank. */
export function parseDc(raw: string, rank = 1): number | null {
  const m = /DC\s*(\d+)\s*(?:\+\s*\\?\[?\s*X\s*(?:\\?\*\s*(\d+))?\s*\\?\]?)?/i.exec(raw);
  if (!m) return null;
  const base = Number(m[1]);
  const hasX = /\bX\b/.test(raw.slice(m.index, m.index + m[0].length));
  return base + (hasX ? rank * (m[2] ? Number(m[2]) : 1) : 0);
}

function fillX(text: string, rank: number | undefined): string {
  if (rank == null) return text;
  return text.replace(/\(X\s*\+\s*1\)/g, `(${rank + 1})`).replace(/\bX\b/g, String(rank));
}

function stressIn(text: string): number {
  let total = 0;
  for (const m of text.matchAll(/\b(?:gains?|suffers?)\s+\+?(\d+)\s+(?:additional\s+)?stress\b/gi)) total += Number(m[1]);
  return total;
}

function damageIn(text: string): number {
  let total = 0;
  for (const m of text.matchAll(/\b(?:suffers?|takes?)\s+(\d+)\s+(?:[A-Za-z]+\s+)?damage\b/gi)) total += Number(m[1]);
  return total;
}

function perOutcome(effects: Record<CheckOutcome, string>, read: (text: string) => number): Record<CheckOutcome, number> {
  return {
    extreme_success: read(effects.extreme_success),
    success: read(effects.success),
    failure: read(effects.failure),
    extreme_failure: read(effects.extreme_failure),
  };
}

function sentenceEffects(text: string): Partial<Record<CheckOutcome, string>> & { extremeIsAdditive?: boolean } {
  const out: Partial<Record<CheckOutcome, string>> & { extremeIsAdditive?: boolean } = {};
  // Bullet style: "• Failure: ..."
  for (const m of text.matchAll(/^[•\-*]\s*(Extreme Success|Success|Extreme Failure|Failure)\s*:\s*(.+)$/gim)) {
    const key = m[1].toLowerCase().replace(" ", "_") as CheckOutcome;
    out[key] = m[2].trim();
  }
  // Sentence style: "On failure, it gains 1 Stress. On Extreme Failure, they also become Frightened (2)."
  for (const m of text.matchAll(/\bOn (?:an? )?(extreme success|success|extreme failure|failure)\s*,\s*([^.]+\.)/gi)) {
    const key = m[1].toLowerCase().replace(" ", "_") as CheckOutcome;
    if (!out[key]) out[key] = m[2].trim();
    if (key === "extreme_failure" && /\balso\b/i.test(m[2])) out.extremeIsAdditive = true;
  }
  return out;
}

/** Read how to use a Special. `rank` defaults to the Special's slot cost for "(X)" Specials. */
export function resolveNpcSpecialUse(special: NpcSpecial, rankOverride?: number): NpcSpecialUse {
  const effect = String(special.effect ?? "");
  const lines = effect.split("\n");
  const rows = lines
    .map((line) => RANK_ROW_RE.exec(line.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ rank: Number(m[2]), cost: m[3].trim(), effect: m[4].trim() }));
  const variable = /\(X\)/.test(special.name) || rows.length > 0 || /\bDC[^)]*\bX\b/.test(effect);
  const maxRank = rows.length ? Math.max(...rows.map((r) => r.rank)) : undefined;
  let rank = variable ? Math.max(1, Math.trunc(rankOverride ?? special.cost ?? 1)) : undefined;
  if (rank != null && maxRank != null) rank = Math.min(rank, maxRank);

  const mainLines = lines.filter((line) => !RANK_ROW_RE.test(line.trim()) && !/^rank\s*\|/i.test(line.trim()));
  const extremeRankRule = mainLines.find((line) => /^effect on extreme failure\s*:/i.test(line.trim()));
  const main = mainLines.filter((line) => line !== extremeRankRule).join("\n");
  const row = rows.find((r) => r.rank === rank);
  const cost = row?.cost ? costLabel(row.cost) ?? row.cost : costLabel(main.slice(0, 120));
  const summary = fillX(main, rank).trim();

  const checkMatch = CHECK_RE.exec(main);
  let check: SpecialCheck | null = null;
  if (checkMatch) {
    const dc = parseDc(checkMatch[2] ?? checkMatch[3] ?? "", rank ?? 1);
    if (dc != null) {
      const parsed = sentenceEffects(fillX(main, rank));
      const effects: Record<CheckOutcome, string> = {
        extreme_success: parsed.extreme_success ?? parsed.success ?? "",
        success: parsed.success ?? "",
        failure: parsed.failure ?? "",
        extreme_failure: parsed.extreme_failure ?? "",
      };
      if (row) {
        // Rank table: the failure effect is the row for this rank; an extreme failure may use the next rank.
        effects.failure = row.effect;
        const nextRow = rows.find((r) => r.rank === Math.min((rank ?? 1) + 1, maxRank ?? 1));
        effects.extreme_failure = extremeRankRule && nextRow ? nextRow.effect : effects.extreme_failure || row.effect;
      } else if (!effects.extreme_failure || parsed.extremeIsAdditive) {
        effects.extreme_failure = [effects.failure, parsed.extremeIsAdditive ? effects.extreme_failure : ""].filter(Boolean).join(" ");
      }
      check = {
        options: checkMatch[1].split(/\s+or\s+/i).map((s) => s.trim()).filter(Boolean),
        dc,
        effects,
        stress: perOutcome(effects, stressIn),
        damage: perOutcome(effects, damageIn),
      };
    }
  }

  const npcRolls = !check && (cost != null || /\b(?:may |can )?roll\b/i.test(main));
  return { cost, rank, maxRank, summary, check, npcRolls };
}
