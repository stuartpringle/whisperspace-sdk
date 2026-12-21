import type { CharacterRecordV1 } from "./types";

function getNowIso(): string {
  return new Date().toISOString();
}

function getUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ws_${Math.random().toString(36).slice(2)}_${Date.now()}`;
}

export function sanitizeCharacterFilename(value: string): string {
  return String(value ?? "")
    .replace(/[^a-z0-9-_]+/gi, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_+|_+$/g, "") || "whisperspace-character";
}

export function unwrapCharacterJsonPayload(raw: unknown): unknown {
  if (raw && typeof raw === "object" && "sheet" in (raw as Record<string, unknown>)) {
    return (raw as Record<string, unknown>).sheet;
  }
  return raw;
}

export function normalizeImportedCharacterRecord(raw: unknown): CharacterRecordV1 {
  const obj = (unwrapCharacterJsonPayload(raw) ?? {}) as Record<string, any>;
  const nowIso = getNowIso();
  const armour = obj.armour ?? obj.armor;

  return {
    id: String(obj.id ?? "").trim() || getUuid(),
    name: String(obj.name ?? ""),
    background: String(obj.background ?? ""),
    motivation: String(obj.motivation ?? ""),
    attributes: {
      phys: Number(obj?.attributes?.phys ?? 0),
      ref: Number(obj?.attributes?.ref ?? 0),
      soc: Number(obj?.attributes?.soc ?? 0),
      ment: Number(obj?.attributes?.ment ?? 0),
    },
    skills: obj.skills && typeof obj.skills === "object" ? obj.skills : {},
    learningFocus:
      obj.learningFocus === "combat" || obj.learningFocus === "education" || obj.learningFocus === "vehicles"
        ? obj.learningFocus
        : undefined,
    skillPoints: Number.isFinite(obj.skillPoints) ? Number(obj.skillPoints) : undefined,
    stress: {
      current: Number(obj?.stress?.current ?? 0),
      cuf: Number(obj?.stress?.cuf ?? 0),
      cufLoss: Number(obj?.stress?.cufLoss ?? 0),
    },
    wounds: {
      light: Number(obj?.wounds?.light ?? 0),
      moderate: Number(obj?.wounds?.moderate ?? 0),
      heavy: Number(obj?.wounds?.heavy ?? 0),
    },
    weapons: Array.isArray(obj.weapons) ? obj.weapons : [],
    armour: armour && typeof armour === "object" ? armour : undefined,
    armours: Array.isArray(obj.armours) ? obj.armours : undefined,
    equippedArmourId: typeof obj.equippedArmourId === "string" ? obj.equippedArmourId : undefined,
    nanomancy:
      obj.nanomancy && typeof obj.nanomancy === "object"
        ? {
            primaryField:
              obj.nanomancy.primaryField === "burner" ||
              obj.nanomancy.primaryField === "physic" ||
              obj.nanomancy.primaryField === "kinetic"
                ? obj.nanomancy.primaryField
                : undefined,
            knownEffects: Array.isArray(obj.nanomancy.knownEffects)
              ? obj.nanomancy.knownEffects.filter((value: unknown) => typeof value === "string" && value.trim())
              : [],
            preferredND: Number.isFinite(obj.nanomancy.preferredND) ? Number(obj.nanomancy.preferredND) : undefined,
            customEffects: Array.isArray(obj.nanomancy.customEffects) && obj.nanomancy.customEffects.length
              ? obj.nanomancy.customEffects.filter((e: any) => e && typeof e === "object" && typeof e.id === "string" && typeof e.name === "string")
              : undefined,
          }
        : undefined,
    empathy:
      obj.empathy && typeof obj.empathy === "object" && Array.isArray(obj.empathy.abilities) && obj.empathy.abilities.length
        ? {
            abilities: obj.empathy.abilities.filter(
              (a: any) => a && typeof a === "object" && typeof a.id === "string" && typeof a.name === "string" && typeof a.path === "string"
            ),
          }
        : undefined,
    inventory: Array.isArray(obj.inventory) ? obj.inventory : [],
    credits: Number.isFinite(obj.credits) ? Number(obj.credits) : 0,
    feats: Array.isArray(obj.feats) ? obj.feats : [],
    indomitable: Boolean(obj.indomitable),
    notes: String(obj.notes ?? ""),
    tags: Array.isArray(obj.tags) ? obj.tags.filter((value: unknown) => typeof value === "string") : undefined,
    images: characterImages(obj.images),
    createdAt: String(obj.createdAt ?? "").trim() || nowIso,
    updatedAt: String(obj.updatedAt ?? "").trim() || nowIso,
    version: 1,
  };
}

/**
 * True for a picture the Whisperspace API stores ("https://<…>whisperspace.com/character-api/npc-media/<hash>.webp",
 * or http on a local test server): what character pictures may show.
 */
export function isWhisperspaceMediaUrl(url: unknown): url is string {
  return typeof url === "string" && /^(https:\/\/([a-z0-9-]+\.)*whisperspace\.com|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)\/character-api\/npc-media\/[a-f0-9]{32}\.webp$/.test(url);
}

/** A character's pictures from an imported file: the portrait and token links, when they're text. */
function characterImages(value: unknown): CharacterRecordV1["images"] {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Record<string, unknown>;
  const images = {
    ...(typeof v.portrait === "string" && v.portrait ? { portrait: v.portrait } : {}),
    ...(typeof v.token === "string" && v.token ? { token: v.token } : {}),
  };
  return Object.keys(images).length ? images : undefined;
}

/** A character as an export file: its name ("rook.json") and text, as Export and the account's download write it. */
export function characterJsonFile(record: CharacterRecordV1, filenameBase?: string): { name: string; text: string } {
  return { name: `${sanitizeCharacterFilename(filenameBase || record.name || "whisperspace-character")}.json`, text: JSON.stringify(record, null, 2) };
}

export function downloadCharacterJson(record: CharacterRecordV1, filenameBase?: string): void {
  const file = characterJsonFile(record, filenameBase);
  const blob = new Blob([file.text], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
