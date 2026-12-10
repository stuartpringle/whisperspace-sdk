// Loot tables (homebrew kind "loottable"): weighted rows of gear or credits, rolled a set number
// of times. Made in the builder (Gear → Loot tables), rolled there and by the GM's Random loot in
// Owlbear. Rows name official gear the way the OBR loot model does (weapon/armour: catalogue id;
// gear: catalogue name) and carry homebrew entries whole, since a table is shared on its own.

export type LootTableGearType = "item" | "cyberware" | "narcotics" | "hacker_gear";

export type LootTableItem = {
  kind: "weapon" | "armour" | "gear";
  gearType?: LootTableGearType;
  /** Official weapon/armour id, or official gear name. Absent for homebrew. */
  ref?: string;
  name: string;
  /** Homebrew gear, carried whole (character API homebrew id, kind and entry). */
  homebrew?: { id: string; kind: string; entry: Record<string, unknown> & { name: string } };
};

export type LootTableRow =
  | { type: "item"; item: LootTableItem; weight: number; min: number; max: number }
  /** min..max credits. */
  | { type: "credits"; weight: number; min: number; max: number };

export type LootTable = {
  name: string;
  description?: string;
  /** How many times one use rolls the table (rows can come up more than once). */
  rolls: number;
  rows: LootTableRow[];
};

export const LOOT_TABLE_MAX_ROWS = 100;
export const LOOT_TABLE_MAX_ROLLS = 20;

const int = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : fallback);
const GEAR_TYPES: LootTableGearType[] = ["item", "cyberware", "narcotics", "hacker_gear"];

/** A loot table from a homebrew entry (unknown or broken rows left out). */
export function lootTableFromEntry(entry: Record<string, unknown>): LootTable {
  const rows: LootTableRow[] = [];
  for (const raw of Array.isArray(entry.rows) ? entry.rows : []) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const weight = Math.max(0, int(r.weight, 1));
    const min = Math.max(0, int(r.min, 1));
    const max = Math.max(min, int(r.max, min));
    if (r.type === "credits") {
      rows.push({ type: "credits", weight, min, max });
      continue;
    }
    const item = r.item as Record<string, unknown> | undefined;
    if (!item || typeof item.name !== "string" || !["weapon", "armour", "gear"].includes(String(item.kind))) continue;
    const homebrew = item.homebrew as LootTableItem["homebrew"] | undefined;
    rows.push({
      type: "item",
      weight,
      min: Math.max(1, min),
      max: Math.max(1, max),
      item: {
        kind: item.kind as LootTableItem["kind"],
        gearType: GEAR_TYPES.find((g) => g === item.gearType),
        ref: typeof item.ref === "string" ? item.ref : undefined,
        name: item.name,
        homebrew: homebrew && typeof homebrew === "object" && typeof homebrew.id === "string" && homebrew.entry ? homebrew : undefined,
      },
    });
  }
  return {
    name: typeof entry.name === "string" ? entry.name : "Loot table",
    description: typeof entry.description === "string" ? entry.description : undefined,
    rolls: Math.min(LOOT_TABLE_MAX_ROLLS, Math.max(1, int(entry.rolls, 1))),
    rows,
  };
}

/** Each row's chance per roll, 0..1 (weight / total weight). */
export function lootTableChances(table: Pick<LootTable, "rows">): number[] {
  const total = table.rows.reduce((sum, r) => sum + Math.max(0, r.weight), 0);
  return table.rows.map((r) => (total > 0 ? Math.max(0, r.weight) / total : 0));
}

export type LootTableRoll = {
  /** Items picked, merged by row (quantities added up), in the order first rolled. */
  items: Array<{ item: LootTableItem; quantity: number }>;
  credits: number;
};

/** Roll a table `rolls` times (default: the table's own count). `random` returns 0 ≤ x < 1. */
export function rollLootTable(table: LootTable, rolls = table.rolls, random: () => number = Math.random): LootTableRoll {
  const out: LootTableRoll = { items: [], credits: 0 };
  const total = table.rows.reduce((sum, r) => sum + Math.max(0, r.weight), 0);
  if (total <= 0) return out;
  const byRow = new Map<number, number>();
  for (let i = 0; i < Math.max(0, Math.trunc(rolls)); i++) {
    let pick = random() * total;
    let index = table.rows.findIndex((r) => (pick -= Math.max(0, r.weight)) < 0);
    if (index < 0) index = table.rows.length - 1;
    const row = table.rows[index];
    const amount = row.min + Math.floor(random() * (row.max - row.min + 1));
    if (row.type === "credits") out.credits += amount;
    else byRow.set(index, (byRow.get(index) ?? 0) + amount);
  }
  for (const [index, quantity] of byRow) {
    const row = table.rows[index];
    if (row.type === "item") out.items.push({ item: row.item, quantity });
  }
  return out;
}

/** "Pistol ×2", "Medkit", "120 cr" for one roll result. */
export const lootTableItemLabel = (item: LootTableItem, quantity: number) => (quantity > 1 ? `${item.name} ×${quantity}` : item.name);
