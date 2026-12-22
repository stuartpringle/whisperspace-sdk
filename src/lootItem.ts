// What a loot item (core LootItem: a VTT loot pile's contents, a campaign's party stash) is made of
// for homebrew gear: where each homebrew kind goes on a sheet, and the item carrying the entry itself
// (players' sheets only know the official catalogue). Shared by core (the VTT) and the builder.
import type { CampaignPartyItem } from "./campaign";
import type { HomebrewItem } from "./platformClient";

export type LootGearType = "item" | "cyberware" | "narcotics" | "hacker_gear";

/** Where each homebrew kind goes on a sheet (feats aren't gear). */
export const HOMEBREW_PLACEMENT: Partial<Record<HomebrewItem["kind"], { kind: "weapon" | "armour" | "gear"; gearType?: LootGearType }>> = {
  weapon: { kind: "weapon" },
  armour: { kind: "armour" },
  item: { kind: "gear", gearType: "item" },
  cyberware: { kind: "gear", gearType: "cyberware" },
  narcotic: { kind: "gear", gearType: "narcotics" },
  rig: { kind: "gear", gearType: "hacker_gear" },
  software: { kind: "gear", gearType: "hacker_gear" },
};

/** A homebrew entry's catalogue reference ("hb-<id>"). */
export const homebrewRef = (id: string) => `hb-${id}`;

/** A homebrew entry as a loot item (null for feats and other non-gear). */
export function lootItemFromHomebrew(item: Pick<HomebrewItem, "id" | "kind" | "name" | "entry">): Omit<CampaignPartyItem, "id"> | null {
  const where = HOMEBREW_PLACEMENT[item.kind];
  if (!where) return null;
  const name = item.entry.name || item.name;
  return { ...where, ref: homebrewRef(item.id), name, homebrew: { id: item.id, entry: { ...item.entry, name } } };
}
