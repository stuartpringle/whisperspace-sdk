// Encounters (homebrew kind "encounter"): groups of NPCs to put on the map together, with an
// optional loot table and ambush preset. Each group carries a snapshot of its NPC record, so a
// shared encounter works for people who can't see the NPC itself; the GM's live copy (same id) is
// preferred when they can.
import type { NpcRecordV1 } from "./npc";
import { lootTableFromEntry, type LootTable } from "./lootTable";

export type EncounterGroup = { npc: { id: string; record: NpcRecordV1 }; count: number; hidden?: boolean };
export type EncounterAmbush = { ambushers: "npc" | "pc"; severity?: number };
export type Encounter = {
  name: string;
  description?: string;
  groups: EncounterGroup[];
  loot?: EncounterLoot;
  ambush?: EncounterAmbush;
};

/** The loot table an encounter carries whole, and the homebrew table it was taken from (absent: older encounters). */
export type EncounterLoot = LootTable & { sourceId?: string };

export const ENCOUNTER_MAX_GROUPS = 12;
export const ENCOUNTER_MAX_COUNT = 16;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** A stored NPC snapshot, repaired where JSON storage loses shape (an empty object comes back as []). */
function snapshotRecord(raw: Record<string, unknown>): NpcRecordV1 {
  const competencies = isObject(raw.competencies) ? raw.competencies : {};
  return { ...(raw as unknown as NpcRecordV1), competencies: competencies as NpcRecordV1["competencies"] };
}

/** Read an encounter from a homebrew entry, dropping anything malformed. */
export function encounterFromEntry(entry: Record<string, unknown>): Encounter {
  const groups: EncounterGroup[] = [];
  for (const g of Array.isArray(entry.groups) ? entry.groups : []) {
    if (!isObject(g) || !isObject(g.npc) || typeof g.npc.id !== "string" || !isObject(g.npc.record)) continue;
    const count = Math.max(1, Math.min(ENCOUNTER_MAX_COUNT, Math.trunc(Number(g.count) || 1)));
    groups.push({ npc: { id: g.npc.id, record: snapshotRecord(g.npc.record) }, count, ...(g.hidden === true ? { hidden: true } : {}) });
  }
  const ambushers = isObject(entry.ambush) && (entry.ambush.ambushers === "npc" || entry.ambush.ambushers === "pc") ? entry.ambush.ambushers : null;
  const ambush: EncounterAmbush | undefined = ambushers && isObject(entry.ambush)
    ? {
        ambushers,
        ...(Number.isInteger(entry.ambush.severity) && Number(entry.ambush.severity) >= 1 && Number(entry.ambush.severity) <= 5 ? { severity: Number(entry.ambush.severity) } : {}),
      }
    : undefined;
  const parsedLoot = isObject(entry.loot) ? lootTableFromEntry(entry.loot) : undefined;
  const lootSourceId = isObject(entry.loot) && typeof entry.loot.sourceId === "string" ? entry.loot.sourceId : undefined;
  const loot: EncounterLoot | undefined = parsedLoot ? { ...parsedLoot, ...(lootSourceId ? { sourceId: lootSourceId } : {}) } : undefined;
  return {
    name: typeof entry.name === "string" ? entry.name : "Encounter",
    ...(typeof entry.description === "string" && entry.description ? { description: entry.description } : {}),
    groups: groups.slice(0, ENCOUNTER_MAX_GROUPS),
    ...(loot && loot.rows.length ? { loot } : {}),
    ...(ambush ? { ambush } : {}),
  };
}

/** The entry to store (the inverse of encounterFromEntry). */
export function encounterToEntry(e: Encounter): Record<string, unknown> {
  return {
    name: e.name,
    ...(e.description ? { description: e.description } : {}),
    groups: e.groups.map((g) => ({ npc: { id: g.npc.id, record: g.npc.record }, count: g.count, ...(g.hidden ? { hidden: true } : {}) })),
    ...(e.loot ? { loot: { name: e.loot.name, rolls: e.loot.rolls, rows: e.loot.rows, ...(e.loot.sourceId ? { sourceId: e.loot.sourceId } : {}) } } : {}),
    ...(e.ambush ? { ambush: e.ambush } : {}),
  };
}

/** "3 × Guard, Boss": who's in it. */
export function encounterSummary(e: Encounter): string {
  return e.groups.map((g) => (g.count > 1 ? `${g.count} × ${g.npc.record.name}` : g.npc.record.name)).join(", ");
}

/** Total NPCs, and the highest tier among them. */
export function encounterSize(e: Encounter): { npcs: number; maxTier: number } {
  return {
    npcs: e.groups.reduce((n, g) => n + g.count, 0),
    maxTier: e.groups.reduce((t, g) => Math.max(t, Number(g.npc.record.tier) || 0), 0),
  };
}
