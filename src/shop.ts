// A shop: how players get gear at this table, set by the GM. Pure rules (no VTT): a VTT room keeps
// one ShopSettings (the room's shop), a campaign keeps named ones (merchants), and both ask these
// helpers what a player may do and what things cost. (Was core loot/shop.ts; core re-exports it.)
//
//   mode "open"  players add gear freely: Acquire (free) or Buy (pay credits), their choice
//   mode "buy"   players pay for gear: Buy only
//   mode "loot"  players don't add gear themselves: it comes from loot and from the GM
//
// Prices: official and homebrew gear costs `pricePercent` of its listed price when bought; selling
// (the bin in Buy mode) gives back `sellPercent` of what the item cost. Hidden categories and items,
// and anything listed above `maxCost` (when set), aren't offered to players (the GM sees everything).
// A curated stock (`stock`, gear names) offers only those items (the other rules still apply);
// randomShopStock rolls one, cheaper gear more likely. Wealth presets (Poor ... Lavish) set prices,
// selling, hidden categories and the ceiling in one go; the GM's hand-picked items are kept.

export const SHOP_MODES = ["open", "buy", "loot"] as const;
export type ShopMode = (typeof SHOP_MODES)[number];

/** Gear categories as the sheet's pickers group them. */
export const SHOP_CATEGORIES = ["weapon", "armour", "item", "cyberware", "narcotics", "hacker_gear"] as const;
export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

export const SHOP_CATEGORY_LABEL: Record<ShopCategory, string> = {
  weapon: "Weapons",
  armour: "Armour",
  item: "Items",
  cyberware: "Cyberware",
  narcotics: "Narcotics",
  hacker_gear: "Hacking gear",
};

export const SHOP_MODE_LABEL: Record<ShopMode, string> = {
  open: "Players add gear freely (Acquire or Buy)",
  buy: "Players buy gear with credits",
  loot: "Gear comes from loot and the GM only",
};

export const SHOP_PRICE_MIN = 10;
export const SHOP_PRICE_MAX = 500;
export const SHOP_HIDDEN_ITEMS_MAX = 500;
export const SHOP_MAX_COST_LIMIT = 1_000_000;

export type ShopSettings = {
  mode: ShopMode;
  /** Percent of the listed price players pay (10–500). */
  pricePercent: number;
  /** Percent of an item's cost players get back selling it (0–100). */
  sellPercent: number;
  hiddenCategories: ShopCategory[];
  /** Gear names (as the pickers list them) players aren't offered, compared case-insensitively. */
  hiddenItems: string[];
  /** The dearest gear stocked here, by listed price in credits; 0 = no ceiling. */
  maxCost: number;
  /** Curated: players are offered only these gear names (case-insensitive). Absent or empty: everything else allowed. */
  stock?: string[];
};

export const DEFAULT_SHOP: ShopSettings = { mode: "open", pricePercent: 100, sellPercent: 100, hiddenCategories: [], hiddenItems: [], maxCost: 0 };

export const SHOP_PRESET_IDS = ["poor", "modest", "wealthy", "lavish"] as const;
export type ShopPresetId = (typeof SHOP_PRESET_IDS)[number];
type ShopPresetValues = Pick<ShopSettings, "pricePercent" | "sellPercent" | "hiddenCategories" | "maxCost">;

/**
 * How well-off a place is. Scarce goods cost more and buyers pay less where money is short; rich
 * markets stock everything. Ceilings against the catalogue (Dec 2026): most items and hacking gear
 * are under 1,500 cr, most weapons under 5,000, all but the top armour, cyberware and narcotics under 15,000.
 */
export const SHOP_PRESETS: Record<ShopPresetId, { label: string; hint: string; values: ShopPresetValues }> = {
  poor: { label: "Poor", hint: "Prices 125%, sells for 25%, gear up to 1,500 cr, no cyberware", values: { pricePercent: 125, sellPercent: 25, hiddenCategories: ["cyberware"], maxCost: 1500 } },
  modest: { label: "Modest", hint: "Prices 110%, sells for 40%, gear up to 5,000 cr", values: { pricePercent: 110, sellPercent: 40, hiddenCategories: [], maxCost: 5000 } },
  wealthy: { label: "Wealthy", hint: "List prices, sells for 50%, gear up to 15,000 cr", values: { pricePercent: 100, sellPercent: 50, hiddenCategories: [], maxCost: 15000 } },
  lavish: { label: "Lavish", hint: "List prices, sells for 60%, everything stocked", values: { pricePercent: 100, sellPercent: 60, hiddenCategories: [], maxCost: 0 } },
};

/** The shop with a wealth preset applied (mode, hand-picked hidden items and the stock stay). */
export function applyShopPreset(shop: ShopSettings, id: ShopPresetId): ShopSettings {
  const v = SHOP_PRESETS[id].values;
  return { ...shop, ...v, hiddenCategories: [...v.hiddenCategories] };
}

/** Which preset the shop matches (ignoring mode and hidden items), or null when it's been tuned by hand. */
export function shopPresetOf(shop: ShopSettings): ShopPresetId | null {
  return (
    SHOP_PRESET_IDS.find((id) => {
      const v = SHOP_PRESETS[id].values;
      return (
        v.pricePercent === shop.pricePercent &&
        v.sellPercent === shop.sellPercent &&
        v.maxCost === shop.maxCost &&
        v.hiddenCategories.length === shop.hiddenCategories.length &&
        v.hiddenCategories.every((c) => shop.hiddenCategories.includes(c))
      );
    }) ?? null
  );
}

export const SHOP_STOCK_MAX = 200;

/** Gear names, trimmed, without repeats (case-insensitive), up to `max`. */
function nameList(raw: unknown, max: number): string[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : [])
    .filter((n): n is string => typeof n === "string" && n.trim() !== "")
    .map((n) => n.trim().slice(0, 200))
    .filter((n) => !seen.has(n.toLowerCase()) && (seen.add(n.toLowerCase()), true))
    .slice(0, max);
}

const clampInt = (raw: unknown, min: number, max: number, fallback: number) => {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};

/** A shop from stored data (anything): unknown values fall back to the defaults. */
export function parseShop(raw: unknown): ShopSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const mode = SHOP_MODES.includes(r.mode as ShopMode) ? (r.mode as ShopMode) : DEFAULT_SHOP.mode;
  const hiddenCategories = Array.isArray(r.hiddenCategories) ? SHOP_CATEGORIES.filter((c) => (r.hiddenCategories as unknown[]).includes(c)) : [];
  const hiddenItems = nameList(r.hiddenItems, SHOP_HIDDEN_ITEMS_MAX);
  const stock = nameList(r.stock, SHOP_STOCK_MAX);
  return {
    mode,
    pricePercent: clampInt(r.pricePercent, SHOP_PRICE_MIN, SHOP_PRICE_MAX, DEFAULT_SHOP.pricePercent),
    sellPercent: clampInt(r.sellPercent, 0, 100, DEFAULT_SHOP.sellPercent),
    hiddenCategories,
    hiddenItems,
    maxCost: clampInt(r.maxCost, 0, SHOP_MAX_COST_LIMIT, DEFAULT_SHOP.maxCost),
    ...(stock.length ? { stock } : {}),
  };
}

/** What a player pays for gear listed at `cost` (whole credits, rounded). */
export function shopPrice(shop: ShopSettings, cost: unknown): number {
  const base = Math.max(0, Number(cost) || 0);
  return Math.round((base * shop.pricePercent) / 100);
}

/** What a player gets back selling gear that cost `cost` (rounded down). */
export function shopSellValue(shop: ShopSettings, cost: unknown): number {
  const base = Math.max(0, Number(cost) || 0);
  return Math.floor((base * shop.sellPercent) / 100);
}

/** Whether players are offered this gear, listed at `cost` (the GM is offered everything). */
export function shopOffers(shop: ShopSettings, category: ShopCategory, name: string, cost?: unknown): boolean {
  if (shop.hiddenCategories.includes(category)) return false;
  if (shop.maxCost > 0 && (Number(cost) || 0) > shop.maxCost) return false;
  const key = name.trim().toLowerCase();
  if (shop.stock?.length && !shop.stock.some((n) => n.toLowerCase() === key)) return false;
  return !shop.hiddenItems.some((n) => n.toLowerCase() === key);
}

/** Gear a shop might stock: its picker category, name and listed price. */
export type ShopCatalogEntry = { category: ShopCategory; name: string; cost?: unknown };

/**
 * A random stock of up to `count` gear names from what the shop offers (its stock aside): cheaper
 * gear turns up more often (weight 1 / (1 + cost / 1000)), each name once.
 */
export function randomShopStock(catalog: ShopCatalogEntry[], shop: ShopSettings, count: number, random: () => number = Math.random): string[] {
  const open = { ...shop, stock: undefined };
  const pool = catalog.filter((g) => shopOffers(open, g.category, g.name, g.cost)).map((g) => ({ name: g.name, weight: 1 / (1 + Math.max(0, Number(g.cost) || 0) / 1000) }));
  const picked: string[] = [];
  const seen = new Set<string>();
  while (picked.length < Math.min(count, SHOP_STOCK_MAX) && pool.length) {
    const total = pool.reduce((n, g) => n + g.weight, 0);
    let roll = random() * total;
    let i = 0;
    while (i < pool.length - 1 && roll >= pool[i].weight) roll -= pool[i++].weight;
    const [g] = pool.splice(i, 1);
    if (!seen.has(g.name.toLowerCase())) {
      seen.add(g.name.toLowerCase());
      picked.push(g.name);
    }
  }
  return picked;
}

/** What a player may do here: add gear for free (Acquire), buy it, or neither. */
export function shopAllows(shop: ShopSettings): { acquire: boolean; buy: boolean } {
  return { acquire: shop.mode === "open", buy: shop.mode !== "loot" };
}

/** "Prices 120% · sell for 50% · up to 5,000 cr · 2 categories and 3 items hidden" (empty for the defaults). */
export function shopSummary(shop: ShopSettings): string {
  const hidden = [
    shop.hiddenCategories.length ? `${shop.hiddenCategories.length} ${shop.hiddenCategories.length === 1 ? "category" : "categories"}` : null,
    shop.hiddenItems.length ? `${shop.hiddenItems.length} item${shop.hiddenItems.length === 1 ? "" : "s"}` : null,
  ].filter(Boolean);
  return [
    shop.stock?.length ? `${shop.stock.length} item${shop.stock.length === 1 ? "" : "s"} stocked` : null,
    shop.pricePercent !== 100 ? `Prices ${shop.pricePercent}%` : null,
    shop.sellPercent !== 100 ? `sell for ${shop.sellPercent}%` : null,
    shop.maxCost > 0 ? `gear up to ${shop.maxCost.toLocaleString("en-US")} cr` : null,
    hidden.length ? `${hidden.join(" and ")} hidden` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
