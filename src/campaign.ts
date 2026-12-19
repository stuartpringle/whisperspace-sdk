// Campaigns (rules-api campaigns.php): a GM's long-running game. Players join with an invite code
// and attach a character; the campaign keeps long-term progress (modules being run, quests, the
// session log and milestones, faction standing, GM notes). Live play state (clocks, the round)
// stays in the VTT room; the VTT records progress here as clues are found and sections finished.

export type CampaignRole = "gm" | "player";
export type CampaignQuestStatus = "open" | "done" | "failed";

/** A module being run: progress through it. */
export type CampaignModule = { listId: string; sectionsDone: string[]; found: string[]; current?: string };
export type CampaignQuest = { id: string; title: string; notes?: string; status: CampaignQuestStatus; shown: boolean };
export type CampaignLogEntry = { id: string; kind: "session" | "milestone"; date: string; title: string; text?: string; shown: boolean };
/** Standing with a faction, -3 (hostile) to 3 (allied). */
export type CampaignFaction = { id: string; name: string; standing: number; notes?: string; shown: boolean };
export type CampaignState = {
  modules: CampaignModule[];
  quests: CampaignQuest[];
  log: CampaignLogEntry[];
  factions: CampaignFaction[];
  /** The GM's own notes (never sent to players). */
  notes?: string;
};
/** What players get of a module: which ones are being run, without progress. */
export type CampaignPlayerModule = Pick<CampaignModule, "listId"> & Partial<CampaignModule>;

export type CampaignPlayer = { userId: string; name: string | null; joinedAt: string; character: { id: string; name: string; shared: boolean } | null };
export type Campaign = {
  id: string;
  name: string;
  description: string | null;
  role: CampaignRole;
  /** Goes up with every save: send it back with a whole-state save (409 when someone saved meanwhile). */
  revision: number;
  state: CampaignState;
  gm: { userId: string; name: string | null };
  players: CampaignPlayer[];
  /** GM only: the invite code (null: invites off). */
  inviteCode?: string | null;
  createdAt: string;
  updatedAt: string;
};
export type CampaignSummary = Pick<Campaign, "id" | "name" | "description" | "role" | "updatedAt"> & { players: number };

/** A change to a module's progress, merged on the server (POST /campaigns/:id/progress). */
export type CampaignProgressChange = {
  listId: string;
  found?: { add?: string[]; remove?: string[] };
  sectionsDone?: { add?: string[]; remove?: string[] };
  /** null clears it. */
  current?: string | null;
};

export const CAMPAIGN_STANDING_LABEL: Record<number, string> = { [-3]: "Hostile", [-2]: "Unfriendly", [-1]: "Wary", 0: "Neutral", 1: "Friendly", 2: "Trusted", 3: "Allied" };
export const CAMPAIGN_QUEST_STATUS_LABEL: Record<CampaignQuestStatus, string> = { open: "Open", done: "Done", failed: "Failed" };
export const CAMPAIGN_LIMITS = { modules: 10, quests: 100, log: 200, factions: 40, text: 4000, notes: 20000, players: 12 } as const;

export const emptyCampaignState = (): CampaignState => ({ modules: [], quests: [], log: [], factions: [] });
export const newCampaignItemId = (): string => Math.random().toString(36).slice(2, 12);
/** "ABCDE-FGHJK": an invite code as people read it out. */
export const formatInviteCode = (code: string): string => (code.length === 10 ? `${code.slice(0, 5)}-${code.slice(5)}` : code);
/** Today as YYYY-MM-DD in the viewer's time zone (log entries). */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The campaign's progress through a module (empty when it isn't being run yet). */
export function campaignModule(state: Pick<CampaignState, "modules">, listId: string): CampaignModule {
  return state.modules.find((m) => m.listId === listId) ?? { listId, sectionsDone: [], found: [] };
}

/** The state with one module's progress changed the way the server merges it (for showing a change before the answer). */
export function withCampaignProgress(state: CampaignState, change: CampaignProgressChange): CampaignState {
  const current = campaignModule(state, change.listId);
  const apply = (ids: string[], c?: { add?: string[]; remove?: string[] }) => {
    if (!c) return ids;
    const remove = new Set(c.remove ?? []);
    return [...new Set([...ids, ...(c.add ?? [])])].filter((id) => !remove.has(id));
  };
  const next: CampaignModule = { listId: change.listId, sectionsDone: apply(current.sectionsDone, change.sectionsDone), found: apply(current.found, change.found) };
  const pointer = change.current === undefined ? current.current : change.current ?? undefined;
  if (pointer) next.current = pointer;
  const exists = state.modules.some((m) => m.listId === change.listId);
  return { ...state, modules: exists ? state.modules.map((m) => (m.listId === change.listId ? next : m)) : [...state.modules, next] };
}

/** How far through a module: sections done out of those it has. */
export function campaignModuleProgress(progress: CampaignModule, sectionIds: string[]): { done: number; total: number } {
  const done = new Set(progress.sectionsDone);
  return { done: sectionIds.filter((id) => done.has(id)).length, total: sectionIds.length };
}
