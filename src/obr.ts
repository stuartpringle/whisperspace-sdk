import type { CharacterRecordV1 } from "./types";
import type { NpcRecordV1, NpcWounds } from "./npc";

export const OBR_EXT_ID = "com.whisperspace.sheet";

export const OBR_META_KEY_SHEET = "whisperspace.sheet.v1";
export const OBR_INIT_TRACKER_KEY = "whisperspace.obr.sheet/initiativeTracker";
export const OBR_GLOBAL_COMBAT_LOG_KEY = "whisperspace.obr.sheet/globalCombatLog";

export const OBR_PLAYER_KEY_MY_TOKEN = `${OBR_EXT_ID}/myCharacterTokenId`;
export const OBR_PLAYER_KEY_MY_CHARACTER_INSTANCE = `${OBR_EXT_ID}/myCharacterInstanceId`;
export const OBR_PLAYER_KEY_OPEN_TOKEN = `${OBR_EXT_ID}/openTokenId`;
export const OBR_PLAYER_KEY_PENDING_GRENADE = `${OBR_EXT_ID}/pendingGrenadeThrow`;
export const OBR_PLAYER_KEY_PENDING_NANOMANCY = `${OBR_EXT_ID}/pendingNanomancyCast`;

export const OBR_TOKEN_KEY_OWNER_PLAYER = `${OBR_EXT_ID}/ownerPlayerId`;
export const OBR_TOKEN_KEY_CHARACTER_INSTANCE = `${OBR_EXT_ID}/characterInstanceId`;
export const OBR_TOKEN_KEY_TARGET_TOKEN = `${OBR_EXT_ID}/targetTokenId`;
export const OBR_TOKEN_KEY_BUILDER_PUBLIC_LINK = `${OBR_EXT_ID}/builderPublicLink`;
export const OBR_TOKEN_KEY_BUILDER_PUBLIC_EDITED_AT = `${OBR_EXT_ID}/builderPublicEditedAt`;
/** The builder character's picture a token last took (its link), so later syncs follow it unless someone gave the token another. */
export const OBR_TOKEN_KEY_BUILDER_PICTURE = `${OBR_EXT_ID}/builderPicture`;

export const OBR_ROOM_KEY_CHARACTER_OWNERS = `${OBR_EXT_ID}/characterOwners`;
export const OBR_ROOM_KEY_CHARACTER_LOCKS = `${OBR_EXT_ID}/characterLocks`;

export const OBR_ITEM_KEY_TARGET_RING_OWNER = `${OBR_EXT_ID}/targetRingOwnerPlayerId`;
export const OBR_ITEM_KEY_TARGET_RING_TARGET = `${OBR_EXT_ID}/targetRingTargetTokenId`;

export const OBR_OPEN_OWNER_DIALOG_CHANNEL = `${OBR_EXT_ID}/open-owner-dialog`;
export const OBR_NANOMANCY_ZONES_KEY = `${OBR_EXT_ID}/activeNanomancyZones`;

export function parseObrCharacterOwnerMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!key || typeof key !== "string") continue;
    if (!value || typeof value !== "string") continue;
    out[key] = value;
  }
  return out;
}

export function parseObrCharacterLockMap(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!key || typeof key !== "string") continue;
    out[key] = value === true;
  }
  return out;
}

export type ObrSheetRecordLike = {
  name?: string;
  attributes?: { phys?: number; ref?: number; soc?: number; ment?: number };
  skills?: Record<string, number>;
  learningFocus?: "combat" | "education" | "vehicles";
  skillPoints?: number;
  stress: { current?: number; cuf?: number; cufLoss?: number };
  wounds: { light?: number; moderate?: number; heavy?: number };
  weapons?: Array<Record<string, unknown>>;
  armor?: Record<string, unknown>;
  armours?: Array<Record<string, unknown>>;
  equippedArmourId?: string;
  nanomancy?: import("./types").NanomancyState;
  empathy?: import("./types").EmpathyState;
  inventory?: Array<Record<string, unknown>>;
  credits?: number;
  feats?: Array<Record<string, unknown>>;
  indomitable?: boolean;
  notes?: string;
};

export type ObrCharacterRecordAdapterOptions = {
  id?: string;
  createdAt?: string;
  updatedAt?: string;
  background?: string;
  motivation?: string;
};

function getUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `ws_${Math.random().toString(36).slice(2)}_${Date.now()}`;
}

export function toCharacterRecordV1FromObrSheet(
  sheet: ObrSheetRecordLike,
  opts: ObrCharacterRecordAdapterOptions = {}
): CharacterRecordV1 {
  const attrs = sheet.attributes ?? { phys: 0, ref: 0, soc: 0, ment: 0 };
  const createdAt = opts.createdAt ?? new Date().toISOString();
  const updatedAt = opts.updatedAt ?? createdAt;

  const activeArmor =
    (() => {
      const all = sheet.armours ?? [];
      if (sheet.equippedArmourId) {
        const match = all.find((a) => a.id === sheet.equippedArmourId);
        if (match) return match;
      }
      return sheet.armor ?? all[0];
    })() ?? sheet.armor;

  const sanitizeArmour = (armour: any) => {
    if (!armour || typeof armour !== "object") return undefined;
    const { gameplayEffects: _ignoredGameplayEffects, ...rest } = armour as any;
    return rest as any;
  };

  return {
    id: opts.id ?? getUuid(),
    name: sheet.name ?? "",
    background: opts.background ?? "",
    motivation: opts.motivation ?? "",
    attributes: {
      phys: Number(attrs.phys ?? 0),
      ref: Number(attrs.ref ?? 0),
      soc: Number(attrs.soc ?? 0),
      ment: Number(attrs.ment ?? 0),
    },
    skills: { ...(sheet.skills ?? {}) },
    learningFocus: sheet.learningFocus,
    skillPoints: sheet.skillPoints,
    stress: sheet.stress,
    wounds: sheet.wounds,
    weapons: (sheet.weapons ?? []).map((weapon) => {
      const { gameplayEffects: _ignoredGameplayEffects, ...rest } = weapon as any;
      return rest as any;
    }),
    armour: sanitizeArmour(activeArmor),
    armours: (sheet.armours ?? (activeArmor ? [activeArmor] : []))
      .map((armour) => sanitizeArmour(armour))
      .filter(Boolean) as any,
    equippedArmourId:
      typeof sheet.equippedArmourId === "string"
        ? sheet.equippedArmourId
        : typeof activeArmor?.id === "string"
          ? activeArmor.id
          : undefined,
    nanomancy: sheet.nanomancy
      ? {
          primaryField: sheet.nanomancy.primaryField,
          knownEffects: [...new Set(sheet.nanomancy.knownEffects ?? [])],
          preferredND: sheet.nanomancy.preferredND,
          ...(sheet.nanomancy.customEffects?.length ? { customEffects: sheet.nanomancy.customEffects } : {}),
        }
      : undefined,
    empathy: sheet.empathy?.abilities?.length ? { abilities: sheet.empathy.abilities } : undefined,
    inventory: (sheet.inventory ?? []).map((item) => {
      const { gameplayEffects: _ignoredGameplayEffects, ...rest } = item as any;
      return rest as any;
    }),
    credits: sheet.credits,
    feats: (sheet.feats ?? []).map((feat) => {
      const { gameplayEffects: _ignoredGameplayEffects, ...rest } = feat as any;
      return rest as any;
    }),
    indomitable: sheet.indomitable ?? false,
    notes: sheet.notes ?? "",
    createdAt,
    updatedAt,
    version: 1,
  };
}

/**
 * Push an Owlbear sheet onto the builder's current copy without losing what the sheet doesn't hold:
 * the sheet's fields win (name, attributes, skills, stress, wounds, gear, credits, feats, notes…),
 * everything else on the builder copy stays (background, motivation, tags, other fields), and gear or
 * feats keep the builder's gameplay effects when the sheet's copy has none (matched by id, else name).
 */
export function mergeObrSheetIntoCharacterRecord(existing: CharacterRecordV1, fromSheet: CharacterRecordV1): CharacterRecordV1 {
  const { background: _b, motivation: _m, createdAt: _c, id: _i, version: _v, ...sheetFields } = fromSheet;
  const keepEffects = <T extends { id?: string; name?: string; gameplayEffects?: string[] }>(next: T[] | undefined, prev: T[] | undefined): T[] | undefined => {
    if (!next || !prev?.length) return next;
    return next.map((item) => {
      if (item.gameplayEffects?.length) return item;
      const match = prev.find((p) => (item.id && p.id === item.id) || (!item.id && p.name === item.name)) ?? prev.find((p) => p.name === item.name);
      return match?.gameplayEffects?.length ? { ...item, gameplayEffects: match.gameplayEffects } : item;
    });
  };
  const merged = { ...existing, ...sheetFields } as CharacterRecordV1;
  merged.weapons = keepEffects(fromSheet.weapons as any, existing.weapons as any) as any;
  merged.armours = keepEffects(fromSheet.armours as any, existing.armours as any) as any;
  merged.inventory = keepEffects(fromSheet.inventory as any, existing.inventory as any) as any;
  merged.feats = keepEffects(fromSheet.feats as any, existing.feats as any) as any;
  if (merged.armour) {
    const worn = (merged.armours ?? []).find((a: any) => a.id && a.id === (merged.armour as any).id);
    if (worn) merged.armour = worn as any;
  }
  return merged;
}

// ---- GM extension: bestiary NPC tokens --------------------------------------

export const OBR_GM_EXT_ID = "com.whisperspace.gm";
/** Item metadata on a spawned NPC token: ObrNpcTokenData. */
export const OBR_TOKEN_KEY_NPC = `${OBR_GM_EXT_ID}/npc`;
/** Broadcast channel: show an NPC's portrait to everyone in the room (ObrNpcRevealMessage). */
export const OBR_NPC_REVEAL_CHANNEL = `${OBR_GM_EXT_ID}/reveal-npc`;

type ObrKeywordParams = Record<string, string | number | boolean>;

/** A weapon on an NPC token, in the character sheet's weapon shape (so it can be given to a PC). */
export type ObrNpcWeapon = {
  id: string;
  name: string;
  skillId: string;
  useDC: number;
  damage: number;
  range?: string;
  damageType?: string;
  ammo?: number;
  keywords: string[];
  /** `equipped: true` marks the weapon in hand; `ammoMax` as on character sheets. */
  keywordParams: ObrKeywordParams;
  /** Published weapon id (rules-api weapons.json) for gear; absent for natural attacks. */
  gearId?: string;
  notes?: string;
  [extra: string]: unknown;
};

/** Armour on an NPC token, in the character sheet's armour shape. */
export type ObrNpcArmour = {
  id: string;
  name: string;
  protection: number;
  durability: { current: number; max: number };
  keywords: string[];
  keywordParams: ObrKeywordParams;
  gearId?: string;
  /** Natural armour without Durability never breaks. */
  natural?: boolean;
  special?: string;
  [extra: string]: unknown;
};

export type ObrNpcLoadout = {
  weapons: ObrNpcWeapon[];
  armours: ObrNpcArmour[];
  equippedArmourId?: string;
};

export type ObrNpcTokenData = {
  /** The bestiary NPC this token is linked to; "" for an NPC made on the token from scratch. */
  npcId: string;
  /** The linked bestiary NPC's updatedAt when the token last took its stats (spawn, link, restore). */
  bestiaryUpdatedAt?: string;
  /**
   * True while the token's stats are an untouched copy of the linked bestiary NPC: newer bestiary
   * versions are taken automatically (wounds, Stress and conditions stay). Editing the token's stats
   * sets it false; Restore bestiary version sets it true again. Missing = not followed.
   */
  followsBestiary?: boolean;
  /** Snapshot taken at spawn time, so tokens keep working if the NPC is edited or deleted. */
  record: NpcRecordV1;
  /** Wounds marked so far, per severity. */
  woundsTaken: NpcWounds;
  stress: number;
  /** Conditions on this token, as labels the sheet parses ("Bleeding (2)", "Immobile"). */
  conditions?: string[];
  /** This token's own gear (ammo, durability, items given away); built from the record on first use. */
  loadout?: ObrNpcLoadout;
};

/** Shown to everyone: an NPC's portrait, or a handout (a picture and/or text). At least one of imageUrl and text. */
/** A portrait or handout the GM shows; to: the OBR player ids it's for (absent: everyone). */
/** id: which showing this is, so the GM can take it back. */
export type ObrNpcRevealMessage = { id?: string; name: string; imageUrl?: string; text?: string; font?: string; to?: string[] };
