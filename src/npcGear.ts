// Effective attack/armour stats for NPC stat blocks: gear entries reference a
// published weapon or armour (rules-api weapons.json / armour.json) by gearId.

import type { NpcArmour, NpcAttack } from "./npc";

// The slices of the rules gear data NPC stat blocks need.
export type GearWeapon = {
  id?: string;
  name: string;
  useDC?: number;
  damage?: number;
  range?: string;
  damageType?: string;
  ammo?: number;
  keywords?: string[];
};

export type GearArmour = {
  id?: string;
  name: string;
  protection?: number;
  durability?: number;
  keywords?: string[];
  special?: string;
};

export type NpcGearData = { weapons: GearWeapon[]; armour: GearArmour[] };

export const NPC_RANGES: readonly string[] = ["Melee", "Very Near", "Near", "Medium", "Long", "Very Long", "Extreme"];

/** Effective stats of an attack: gear attacks use the published weapon (by gearId). */
export function resolveNpcAttack(attack: NpcAttack, gear: NpcGearData) {
  if (attack.source !== "gear") return { ...attack, missing: false };
  const weapon = gear.weapons.find((w) => w.id === attack.gearId);
  if (!weapon) return { ...attack, missing: true };
  return {
    ...attack,
    name: weapon.name,
    useDC: weapon.useDC,
    damage: weapon.damage,
    range: weapon.range,
    damageType: weapon.damageType,
    keywords: [...(weapon.ammo ? [`Ammo ${weapon.ammo}`] : []), ...(weapon.keywords ?? [])],
    missing: false,
  };
}

export function resolveNpcArmour(armour: NpcArmour, gear: NpcGearData) {
  if (armour.source !== "gear") return { ...armour, missing: false };
  const item = gear.armour.find((a) => a.id === armour.gearId);
  if (!item) return { ...armour, missing: true };
  return {
    ...armour,
    name: item.name,
    protection: item.protection,
    durability: item.durability,
    keywords: item.keywords ?? (item.special ? [item.special] : []),
    missing: false,
  };
}

export function formatNpcAttack(attack: ReturnType<typeof resolveNpcAttack>): string {
  const parts = [
    attack.useDC != null ? `DC${attack.useDC}` : null,
    attack.damage != null ? `Damage ${attack.damage}` : null,
    attack.range || null,
    attack.damageType || null,
    ...(attack.keywords ?? []),
  ].filter(Boolean);
  return parts.join(", ");
}

export function formatNpcArmour(armour: ReturnType<typeof resolveNpcArmour>): string {
  const parts = [
    armour.protection != null ? `Protection ${armour.protection}` : null,
    armour.durability != null ? `Durability ${armour.durability}` : null,
    ...(armour.keywords ?? []),
  ].filter(Boolean);
  return parts.join(", ");
}

/** Load the weapon/armour lists from rules-api (pass e.g. platformClient.getRulesAsset). */
export async function loadNpcGearData(getRulesAsset: (path: string) => Promise<any>): Promise<NpcGearData> {
  const [weapons, armour] = await Promise.all([getRulesAsset("weapons.json"), getRulesAsset("armour.json")]);
  return {
    weapons: Array.isArray(weapons?.weapons) ? weapons.weapons : [],
    armour: Array.isArray(armour?.armor) ? armour.armor : [],
  };
}
