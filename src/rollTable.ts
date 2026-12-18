// Roll tables (homebrew kind "rolltable"): weighted rows of text: rumours, complications, random
// encounters, names. Made in the builder (Library → Roll tables), rolled there and in Owlbear's
// GM window. Weights that add up to a die's size read as that die's ranges ("1–3: …"), the way
// printed tables look; any other total shows each row's chance. The rules API checks the same
// limits (homebrew.php, homebrew_clean_roll_rows).

export type RollTableRow = { weight: number; text: string };

export type RollTable = {
  name: string;
  description?: string;
  rows: RollTableRow[];
};

export const ROLL_TABLE_MAX_ROWS = 100;
export const ROLL_TABLE_MAX_WEIGHT = 1000;
export const ROLL_TABLE_ROW_TEXT_MAX = 1000;

/** Dice a table can read as: its weights add up to one of these. */
export const ROLL_TABLE_DICE = [2, 3, 4, 6, 8, 10, 12, 20, 100] as const;

/** A roll table from a homebrew entry (broken rows left out). */
export function rollTableFromEntry(entry: Record<string, unknown>): RollTable {
  const rows: RollTableRow[] = [];
  for (const raw of Array.isArray(entry.rows) ? entry.rows : []) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const text = typeof r.text === "string" ? r.text.trim() : "";
    const weight = typeof r.weight === "number" && Number.isFinite(r.weight) ? Math.trunc(r.weight) : 1;
    if (!text || weight < 1) continue;
    rows.push({ weight: Math.min(ROLL_TABLE_MAX_WEIGHT, weight), text });
  }
  return {
    name: typeof entry.name === "string" ? entry.name : "Roll table",
    description: typeof entry.description === "string" && entry.description.trim() ? entry.description : undefined,
    rows: rows.slice(0, ROLL_TABLE_MAX_ROWS),
  };
}

/** The table as a homebrew entry. */
export function rollTableToEntry(table: RollTable): Record<string, unknown> & { name: string } {
  return { name: table.name, ...(table.description ? { description: table.description } : {}), rows: table.rows.map((r) => ({ weight: r.weight, text: r.text })) };
}

export const rollTableTotal = (table: Pick<RollTable, "rows">) => table.rows.reduce((sum, r) => sum + Math.max(0, r.weight), 0);

/** The die the table reads as (its weights' total), or null. */
export function rollTableDie(table: Pick<RollTable, "rows">): number | null {
  const total = rollTableTotal(table);
  return (ROLL_TABLE_DICE as readonly number[]).includes(total) ? total : null;
}

/**
 * How each row reads: "1–3" / "4" on a die (d100 as "01–15", "00" for 100), else its chance
 * ("25%").
 */
export function rollTableRanges(table: Pick<RollTable, "rows">): string[] {
  const die = rollTableDie(table);
  const total = rollTableTotal(table);
  if (!die) return table.rows.map((r) => (total > 0 ? `${Math.round((r.weight / total) * 1000) / 10}%` : "—"));
  const face = (n: number) => (die === 100 ? (n === 100 ? "00" : String(n).padStart(2, "0")) : String(n));
  let at = 1;
  return table.rows.map((r) => {
    const from = at;
    const to = at + r.weight - 1;
    at = to + 1;
    return from === to ? face(from) : `${face(from)}–${face(to)}`;
  });
}

/** Which of `weights` a roll lands on: `random` returns 0 ≤ x < 1; -1 when nothing can come up. */
export function weightedIndex(weights: number[], random: () => number = Math.random): number {
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) return -1;
  let pick = random() * total;
  const index = weights.findIndex((w) => (pick -= Math.max(0, w)) < 0);
  return index < 0 ? weights.length - 1 : index;
}

export type RollTableResult = {
  index: number;
  row: RollTableRow;
  /** The die's face rolled (1..die), when the table reads as a die. */
  face: number | null;
  die: number | null;
};

/** Roll once; null for a table with no rows. */
export function rollRollTable(table: Pick<RollTable, "rows">, random: () => number = Math.random): RollTableResult | null {
  const die = rollTableDie(table);
  if (die) {
    const face = 1 + Math.floor(random() * die);
    let at = 0;
    const index = table.rows.findIndex((r) => (at += r.weight) >= face);
    return { index, row: table.rows[index], face, die };
  }
  const index = weightedIndex(table.rows.map((r) => r.weight), random);
  return index < 0 ? null : { index, row: table.rows[index], face: null, die: null };
}

/**
 * Rows from pasted lines, one result per line. A line that starts with a die range ("1–3.", "4:",
 * "01-15", "00 ") takes its weight from the range; any other line weighs 1. Blank lines are skipped.
 */
export function rollRowsFromText(text: string): RollTableRow[] {
  const face = (s: string) => (s === "00" ? 100 : Number(s));
  const rows: RollTableRow[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?\s*[.:)\]|]?\s+(.+)$/.exec(line);
    if (m) {
      const from = face(m[1]);
      const to = m[2] !== undefined ? face(m[2]) : from;
      if (from >= 1 && to >= from) {
        rows.push({ weight: Math.min(ROLL_TABLE_MAX_WEIGHT, to - from + 1), text: m[3].trim().slice(0, ROLL_TABLE_ROW_TEXT_MAX) });
        continue;
      }
    }
    rows.push({ weight: 1, text: line.replace(/^[-*•]\s+/, "").slice(0, ROLL_TABLE_ROW_TEXT_MAX) });
  }
  return rows.slice(0, ROLL_TABLE_MAX_ROWS);
}
