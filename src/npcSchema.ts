import {
  NPC_COMPETENCY_IDS,
  NPC_COMPETENCY_LABELS,
  NPC_SPECIAL_KINDS,
  NPC_TIER_RULES,
  NPC_TIERS,
  NPC_TYPE_LABELS,
  NPC_WHISPER_TOUCHED_TYPES,
  NPC_TYPES,
  isNpcTier,
  npcExpectedCompetencyRatings,
  npcSpecialSlotsUsed,
  type NpcRecordV1,
} from "./npc";

// Keep to the JSON-schema subset the character API's PHP validator understands
// (type, enum, required, properties, additionalProperties:false, items) so the
// browser and the server accept/reject the same records. The file copy in
// schema/npc-record.v1.json is generated from this by scripts/write-schemas.ts.

const stringArray = { type: "array", items: { type: "string" } } as const;

const gearOrNatural = { type: "string", enum: ["gear", "natural"] } as const;

export const NpcRecordV1Schema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Whisperspace NPC Record V1",
  type: "object",
  required: ["id", "version", "name", "tier", "type", "competencies", "createdAt", "updatedAt"],
  properties: {
    id: { type: "string" },
    version: { type: "number", enum: [1] },
    name: { type: "string" },
    tier: { type: "number", enum: [...NPC_TIERS] },
    type: { type: "string", enum: [...NPC_TYPES] },
    whisperTouched: { type: "boolean" },
    faction: { type: "string" },
    description: { type: "string" },
    movement: { type: "number" },
    wounds: {
      type: "object",
      required: ["light", "moderate", "heavy"],
      properties: {
        light: { type: "number" },
        moderate: { type: "number" },
        heavy: { type: "number" },
      },
      additionalProperties: false,
    },
    stressLimit: { type: "number" },
    competencies: {
      type: "object",
      properties: Object.fromEntries(NPC_COMPETENCY_IDS.map((id) => [id, { type: "number" }])),
      additionalProperties: false,
    },
    attacks: {
      type: "array",
      items: {
        type: "object",
        required: ["source", "name"],
        properties: {
          source: gearOrNatural,
          gearId: { type: "string" },
          name: { type: "string" },
          useDC: { type: "number" },
          damage: { type: "number" },
          range: { type: "string" },
          damageType: { type: "string" },
          keywords: stringArray,
          notes: { type: "string" },
        },
        additionalProperties: false,
      },
    },
    armour: {
      type: "array",
      items: {
        type: "object",
        required: ["source", "name"],
        properties: {
          source: gearOrNatural,
          gearId: { type: "string" },
          name: { type: "string" },
          protection: { type: "number" },
          durability: { type: "number" },
          keywords: stringArray,
          notes: { type: "string" },
        },
        additionalProperties: false,
      },
    },
    specials: {
      type: "array",
      items: {
        type: "object",
        required: ["name", "effect"],
        properties: {
          name: { type: "string" },
          effect: { type: "string" },
          kind: { type: "string", enum: [...NPC_SPECIAL_KINDS] },
          cost: { type: "number" },
        },
        additionalProperties: false,
      },
    },
    tactics: {
      type: "object",
      required: ["text"],
      properties: { name: { type: "string" }, text: { type: "string" } },
      additionalProperties: false,
    },
    images: {
      type: "object",
      properties: { portrait: { type: "string" }, token: { type: "string" } },
      additionalProperties: false,
    },
    tags: stringArray,
    notes: { type: "string" },
    createdAt: { type: "string" },
    updatedAt: { type: "string" },
  },
  additionalProperties: false,
} as const;

// ---- Structural validation (same subset as the PHP validator) ---------------

type SchemaNode = {
  type?: string;
  enum?: readonly unknown[];
  required?: readonly string[];
  properties?: Record<string, SchemaNode>;
  additionalProperties?: boolean;
  items?: SchemaNode;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateNode(value: unknown, schema: SchemaNode, path: string, errors: string[]): void {
  const at = path === "" ? "value" : path;
  const child = (key: string | number) =>
    typeof key === "number" ? `${path}[${key}]` : path === "" ? key : `${path}.${key}`;

  switch (schema.type) {
    case "object": {
      if (!isPlainObject(value)) {
        errors.push(`${at} must be an object`);
        return;
      }
      for (const key of schema.required ?? []) {
        if (!(key in value)) errors.push(`${child(key)} is required`);
      }
      for (const [key, val] of Object.entries(value)) {
        const sub = schema.properties?.[key];
        if (sub) validateNode(val, sub, child(key), errors);
        else if (schema.additionalProperties === false) errors.push(`${child(key)} is not allowed`);
      }
      return;
    }
    case "array": {
      if (!Array.isArray(value)) {
        errors.push(`${at} must be an array`);
        return;
      }
      if (schema.items) value.forEach((item, i) => validateNode(item, schema.items!, child(i), errors));
      return;
    }
    case "string":
      if (typeof value !== "string") {
        errors.push(`${at} must be a string`);
        return;
      }
      break;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        errors.push(`${at} must be a number`);
        return;
      }
      break;
    case "boolean":
      if (typeof value !== "boolean") {
        errors.push(`${at} must be a boolean`);
        return;
      }
      break;
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${at} must be one of: ${schema.enum.join(", ")}`);
  }
}

export type NpcValidationResult = {
  ok: boolean;
  /** Structural problems: the record must not be saved. */
  errors: string[];
  /**
   * Departures from the rules' guidelines. The rules encourage GMs to adjust
   * unusual creatures and villains, so these never block saving.
   */
  warnings: string[];
};

function sameRatings(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function inRange(value: number, range: { min: number; max: number | null }): boolean {
  return value >= range.min && (range.max === null || value <= range.max);
}

function describeRange(range: { min: number; max: number | null }): string {
  if (range.max === null) return `${range.min}+`;
  return range.min === range.max ? `${range.min}` : `${range.min}–${range.max}`;
}

export function validateNpcRecordV1(record: unknown): NpcValidationResult {
  const errors: string[] = [];
  validateNode(record, NpcRecordV1Schema as unknown as SchemaNode, "", errors);
  const warnings: string[] = [];

  if (!isPlainObject(record)) return { ok: false, errors, warnings };
  const npc = record as Partial<NpcRecordV1>;

  if (typeof npc.name === "string" && npc.name.trim() === "") errors.push("name must not be empty");
  if (typeof npc.id === "string" && npc.id.trim() === "") errors.push("id must not be empty");
  if (npc.tactics && typeof npc.tactics.text === "string" && npc.tactics.text.trim() === "") {
    errors.push("tactics.text must not be empty");
  }
  for (const [i, attack] of (Array.isArray(npc.attacks) ? npc.attacks : []).entries()) {
    if (attack?.source === "gear" && !attack.gearId) errors.push(`attacks[${i}].gearId is required for gear attacks`);
    if (attack?.source === "natural" && (attack.useDC == null || attack.damage == null)) {
      errors.push(`attacks[${i}] natural attacks need useDC and damage`);
    }
  }
  if (npc.whisperTouched === true && npc.type && !NPC_WHISPER_TOUCHED_TYPES.includes(npc.type)) {
    errors.push(`${NPC_TYPE_LABELS[npc.type] ?? npc.type} NPCs cannot be Whisper-Touched (only living creatures can)`);
  }
  for (const [i, special] of (Array.isArray(npc.specials) ? npc.specials : []).entries()) {
    const kind = special?.kind ?? "special";
    if (kind !== "special" && npc.whisperTouched !== true) {
      errors.push(`specials[${i}] (${kind} manifestation) needs whisperTouched: true`);
    }
    if (special?.cost != null && (kind !== "greater" || !Number.isInteger(special.cost) || special.cost < 1)) {
      errors.push(`specials[${i}].cost is only for Greater Manifestations and must be a whole number of at least 1`);
    }
  }
  for (const [i, armour] of (Array.isArray(npc.armour) ? npc.armour : []).entries()) {
    if (armour?.source === "gear" && !armour.gearId) errors.push(`armour[${i}].gearId is required for gear armour`);
    if (armour?.source === "natural" && armour.protection == null) {
      errors.push(`armour[${i}] natural armour needs protection`);
    }
  }

  if (errors.length > 0 || !isNpcTier(npc.tier)) return { ok: errors.length === 0, errors, warnings };

  // ---- Guideline warnings ----
  const rules = NPC_TIER_RULES[npc.tier];
  const comps = npc.competencies ?? {};

  for (const [id, value] of Object.entries(comps)) {
    if (typeof value === "number" && value < 0) {
      warnings.push(`${NPC_COMPETENCY_LABELS[id as keyof typeof NPC_COMPETENCY_LABELS]} is negative`);
    }
  }
  const actual = Object.values(comps)
    .filter((v): v is number => typeof v === "number" && v > 0)
    .sort((a, b) => b - a);
  const expected = npcExpectedCompetencyRatings(npc.tier);
  if (!sameRatings(actual, expected)) {
    const fmt = (list: number[]) => (list.length ? list.map((v) => `+${v}`).join(", ") : "none");
    warnings.push(`Tier ${npc.tier} usually has Competencies ${fmt(expected)}; this NPC has ${fmt(actual)}`);
  }

  for (const attack of npc.attacks ?? []) {
    if (attack.source === "natural" && typeof attack.damage === "number" && !inRange(attack.damage, rules.naturalDamage)) {
      warnings.push(
        `${attack.name}: damage ${attack.damage} is outside the Tier ${npc.tier} guideline of ${describeRange(rules.naturalDamage)}`,
      );
    }
  }
  for (const armour of npc.armour ?? []) {
    if (armour.source === "natural" && typeof armour.protection === "number" && !inRange(armour.protection, rules.protection)) {
      warnings.push(
        `${armour.name}: Protection ${armour.protection} is outside the Tier ${npc.tier} guideline of ${describeRange(rules.protection)}`,
      );
    }
  }

  const slots = npcSpecialSlotsUsed(npc.specials);
  if (slots > 3) warnings.push(`${slots} Special slots used; the rules suggest one for ordinary enemies and at most three`);
  const lesser = (npc.specials ?? []).filter((s) => s.kind === "lesser").length;
  if (lesser > 1) warnings.push(`${lesser} Lesser Manifestations; a Whisper-Touched NPC gets one for free`);
  if ((npc.attacks?.length ?? 0) > 0 && !npc.tactics) {
    warnings.push("Combat NPCs should have Tactics (one sentence on how it behaves)");
  }

  return { ok: true, errors, warnings };
}
