// Campaigns (rules-api campaigns.php): a GM's long-running game. The table is a list of seats:
// players who joined with the invite code, or ones the GM added who never sign in, each with a
// character (their own, or a pregen of the GM's) and, once linked, their VTT player. The campaign
// keeps long-term progress (modules being run, quests, the session log and milestones, faction
// standing, GM notes) and what was shown to players at the table. Live play state (clocks, the
// round) stays in the VTT room; the VTT records progress and what it shows here as it happens.

export type CampaignRole = "gm" | "player";
export type CampaignQuestStatus = "open" | "done" | "failed";

/** A module being run: progress through it. */
export type CampaignModule = { listId: string; sectionsDone: string[]; found: string[]; current?: string };
export type CampaignQuest = { id: string; title: string; notes?: string; status: CampaignQuestStatus; shown: boolean };
export type CampaignLogEntry = { id: string; kind: "session" | "milestone"; date: string; title: string; text?: string; shown: boolean };
/** Standing with a faction, -3 (hostile) to 3 (allied). */
export type CampaignFaction = { id: string; name: string; standing: number; notes?: string; shown: boolean };
/** What players may pick: their own characters, the campaign's pregens, or either. */
export type CampaignCharacterRule = "own" | "pregens" | "either";
/** A seat as stored (GM's state): `userId` once a player with an account sits in it. */
export type CampaignSeatRecord = { id: string; name: string; userId?: string; characterId?: string; pregenId?: string; obr?: { id: string; name: string } };
export type CampaignShownKind = "handout" | "portrait" | "clue";
/** Something shown to players at the table (by the VTT), for them to read again. `to`: only those VTT players. */
export type CampaignShown = { id: string; kind: CampaignShownKind; title: string; text?: string; imageUrl?: string; listId?: string; to?: string[]; at: string };
export type CampaignState = {
  modules: CampaignModule[];
  quests: CampaignQuest[];
  log: CampaignLogEntry[];
  factions: CampaignFaction[];
  /** GM's view only (changed through the seat routes, not whole-state saves). */
  seats?: CampaignSeatRecord[];
  characterRule: CampaignCharacterRule;
  /** GM's view only: the GM's characters players may pick from (each copied to the player). */
  pregens?: string[];
  /** Newest last; players get what was shown to all, or to their VTT player. */
  shown: CampaignShown[];
  /** The GM's own notes (never sent to players). */
  notes?: string;
};
/** What players get of a module: which ones are being run, without progress. */
export type CampaignPlayerModule = Pick<CampaignModule, "listId"> & Partial<CampaignModule>;

/** A seat as the campaign shows it. */
export type CampaignSeat = {
  id: string;
  /** What the table calls them (the GM can rename). */
  name: string;
  /** The account in this seat, or null: the GM runs it (the player doesn't sign in), or it's open. */
  userId: string | null;
  accountName: string | null;
  /** gmHeld: one of the GM's characters (a pregen the GM holds for them); shared: public, so anyone can open it. */
  character: { id: string; name: string; gmHeld: boolean; shared: boolean } | null;
  pregenId?: string;
  /** GM only: the VTT player in this seat. */
  obr?: { id: string; name: string };
};
export type CampaignPregen = { id: string; name: string; taken: boolean };
export type Campaign = {
  id: string;
  name: string;
  description: string | null;
  role: CampaignRole;
  /** Goes up with every save: send it back with a whole-state save (409 when someone saved meanwhile). */
  revision: number;
  state: CampaignState;
  gm: { userId: string; name: string | null };
  seats: CampaignSeat[];
  /** The pregens (GM; players when the rule allows them). */
  pregens: CampaignPregen[];
  limits: { seats: number };
  /** GM only: the invite code (null: invites off). */
  inviteCode?: string | null;
  /** Players: their seat. */
  mySeatId?: string | null;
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
export const CAMPAIGN_CHARACTER_RULE_LABEL: Record<CampaignCharacterRule, string> = { either: "Their own or a pregen", own: "Their own characters", pregens: "Pick from the pregens" };
/** Seats: 12, or 48 when the GM has paid for anything (the campaign's `limits.seats` says which). */
export const CAMPAIGN_LIMITS = { modules: 10, quests: 100, log: 200, factions: 40, text: 4000, notes: 20000, pregens: 30, seatsFree: 12, seatsPaid: 48 } as const;

export const emptyCampaignState = (): CampaignState => ({ modules: [], quests: [], log: [], factions: [], seats: [], characterRule: "either", pregens: [], shown: [] });

/** A join link's preview (GET /campaigns/join?code=): the campaign, and seats someone could take. */
export type CampaignJoinPreview = { campaign: { id: string; name: string; gm: string | null }; member: boolean; seats: Array<{ id: string; name: string }> };

/** The seat linked to a VTT player, if any. */
export function campaignSeatForVttPlayer(campaign: Pick<Campaign, "seats">, vttPlayerId: string): CampaignSeat | null {
  return campaign.seats.find((s) => s.obr?.id === vttPlayerId) ?? null;
}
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
