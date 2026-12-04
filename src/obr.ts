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
  nanomancy?: {
    primaryField?: "burner" | "physic" | "kinetic";
    knownEffects?: string[];
    preferredND?: number;
  };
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
        }
      : undefined,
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

// ---- GM extension: bestiary NPC tokens --------------------------------------

export const OBR_GM_EXT_ID = "com.whisperspace.gm";
/** Item metadata on a spawned NPC token: ObrNpcTokenData. */
export const OBR_TOKEN_KEY_NPC = `${OBR_GM_EXT_ID}/npc`;
/** Broadcast channel: show an NPC's portrait to everyone in the room (ObrNpcRevealMessage). */
export const OBR_NPC_REVEAL_CHANNEL = `${OBR_GM_EXT_ID}/reveal-npc`;

export type ObrNpcTokenData = {
  npcId: string;
  /** Snapshot taken at spawn time, so tokens keep working if the NPC is edited or deleted. */
  record: NpcRecordV1;
  /** Wounds marked so far, per severity. */
  woundsTaken: NpcWounds;
  stress: number;
};

export type ObrNpcRevealMessage = { name: string; imageUrl: string };
