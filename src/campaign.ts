// Campaigns (rules-api campaigns.php): a GM's long-running game. The table is a list of seats:
// players who joined with the invite code, or ones the GM added who never sign in, each with a
// character (their own, or a pregen of the GM's) and, once linked, their VTT player. The campaign
// keeps long-term progress (modules being run, quests, the session log and milestones, faction
// standing, GM notes) and what was shown to players at the table. Live play state (clocks, the
// round) stays in the VTT room; the VTT records progress and what it shows here as it happens.
//
// Phase 2: co-GMs (members with the GM role: everything the owner does but delete, transfer and
// change who's a GM); the party's stash, credits and ship, which every member changes through
// merged operations (POST /campaigns/:id/party); each member's journal (private or shared with the
// table); downtime (players write what their character does between sessions, the GM answers);
// merchants (named shops with a curated stock, for the VTT room's Shop); lore entries, linked from
// any campaign text with [[Lore name]] or [[Lore name|shown text]].
import { type LoreEntry } from "./lore";
import type { HomebrewEntry } from "./platformClient";
import type { ShopSettings } from "./shop";
import type { PlaceDetails } from "./places";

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
/** The VTTs a seat can link a player in, one player each: Owlbear (`obr`, its player id) and Foundry (`foundry`, its user id). */
export const CAMPAIGN_VTTS = ["obr", "foundry"] as const;
export type CampaignVtt = (typeof CAMPAIGN_VTTS)[number];
/** The VTT player a seat is linked to. */
export type CampaignVttLink = { id: string; name: string };
export type CampaignSeatRecord = { id: string; name: string; userId?: string; characterId?: string; pregenId?: string } & Partial<Record<CampaignVtt, CampaignVttLink>>;
export type CampaignShownKind = "handout" | "portrait" | "clue";
/** Something shown to players at the table (by the VTT), for them to read again. `to`: only those VTT players. */
export type CampaignShown = { id: string; kind: CampaignShownKind; title: string; text?: string; imageUrl?: string; listId?: string; to?: string[]; at: string };
/** A thing in the party's stash: the VTT's loot item shape (core LootItem), so it moves between them as is. */
export type CampaignPartyItem = {
  id: string;
  kind: "weapon" | "armour" | "gear";
  /** Catalogue weapon/armour id; gear: catalogue name (absent for custom gear). */
  ref?: string;
  gearType?: "item" | "cyberware" | "narcotics" | "hacker_gear";
  name: string;
  quantity?: number;
  ammo?: number;
  durability?: number;
  /** Custom gear: what it does. */
  effect?: string;
  homebrew?: { id: string; entry: HomebrewEntry };
};
/** Who changed the stash, newest last (the table's record: "Ben took Medkit ×2"). */
export type CampaignPartyEvent = { at: string; by: string; text: string };
export type CampaignShip = { name: string; notes?: string };
export type CampaignParty = { credits: number; items: CampaignPartyItem[]; ship?: CampaignShip; history: CampaignPartyEvent[] };
/** A change to the party, merged on the server (any member). */
export type CampaignPartyChange =
  | { op: "credits"; add: number }
  | { op: "add"; items: Array<Omit<CampaignPartyItem, "id">>; credits?: number; from?: string }
  | { op: "quantity"; itemId: string; quantity: number }
  /** Takes items out (all of each), e.g. into a loot pile in the VTT room; the answer has them. */
  | { op: "take"; itemIds: string[]; credits?: number; to?: string }
  | { op: "ship"; ship: CampaignShip | null };

/** resultShown: the GM showed this answer (and the action) to the whole table. */
export type CampaignDowntimeAction = { id: string; seatId: string; text: string; result?: string; done: boolean; resultShown?: boolean };
/**
 * Between sessions: the GM opens downtime (with a note: "Two weeks pass on Kepler Station"), players write what they do, the GM answers.
 * visibility: "private" (the default) shows players only their own seat's actions; "table" shows everyone's actions, while
 * answers stay with their player unless the GM shows one to everyone.
 */
export type CampaignDowntimeVisibility = "private" | "table";
export type CampaignDowntime = { open: boolean; visibility?: CampaignDowntimeVisibility; note?: string; actions: CampaignDowntimeAction[] };

/** A named shop the GM can open in the VTT room's Shop. Players see the name and notes of shown ones. */
export type CampaignMerchant = { id: string; name: string; notes?: string; shop: ShopSettings; shown: boolean };
/** A lore entry: a person, place, thing or rumour, linked from any campaign text as [[Name]]. */
export type CampaignLore = LoreEntry;

export type CampaignState = {
  modules: CampaignModule[];
  quests: CampaignQuest[];
  log: CampaignLogEntry[];
  factions: CampaignFaction[];
  /** Places the GMs added, and which places players see (GM's view only; Campaign.places has them in full). */
  places?: CampaignPlaceState[];
  /** GM's view only (changed through the seat routes, not whole-state saves). */
  seats?: CampaignSeatRecord[];
  characterRule: CampaignCharacterRule;
  /** GM's view only: the GM's characters players may pick from (each copied to the player). */
  pregens?: string[];
  /** Newest last; players get what was shown to all, or to their VTT player. */
  shown: CampaignShown[];
  /** The GM's own notes (never sent to players). */
  notes?: string;
  /** Everyone's (changed through POST /campaigns/:id/party, not whole-state saves). */
  party: CampaignParty;
  /** Players get their own seat's actions (changed through the downtime routes). */
  downtime: CampaignDowntime;
  /** Players get shown ones' names and notes. */
  merchants: CampaignMerchant[];
  /** Players get shown ones. */
  lore: CampaignLore[];
};
/** The lore of a module the campaign runs, in the version its owner has: all of it for GMs, what players know for players. */
export type CampaignModuleLore = { listId: string; name: string; lore: LoreEntry[] };
/** `added`: by a GM; otherwise a place one of its modules uses, or one of those is inside. `shown`: players see it. */
export type CampaignPlaceState = { listId: string; added?: boolean; shown?: boolean };
/**
 * A place of the campaign: GMs have it all; players have the shown ones, with what players may read (the
 * description, and shown lore and merchants). `from`: the module that uses it.
 */
export type CampaignPlace = { listId: string; name: string; shown: boolean; added: boolean; from?: string; place: PlaceDetails; lore: LoreEntry[]; cover?: string; blurb?: string; synopsis?: string };
export const CAMPAIGN_PLACES_MAX = 30;
/** The state's places with one changed; one neither added nor shown isn't kept. */
export function withCampaignPlace(places: CampaignPlaceState[], listId: string, patch: Partial<Omit<CampaignPlaceState, "listId">>): CampaignPlaceState[] {
  const next = { listId, added: false, shown: false, ...places.find((p) => p.listId === listId), ...patch };
  const others = places.some((p) => p.listId === listId) ? places.map((p) => (p.listId === listId ? next : p)) : [...places, next];
  return others.filter((p) => p.added || p.shown);
}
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
  /** GM only: the Owlbear player in this seat. */
  obr?: CampaignVttLink;
  /** GM only: the Foundry user in this seat. */
  foundry?: CampaignVttLink;
};
export type CampaignPregen = { id: string; name: string; taken: boolean };
/** A GM of the campaign: the owner, or a co-GM. */
export type CampaignGm = { userId: string; name: string | null; owner: boolean };
export type Campaign = {
  id: string;
  name: string;
  description: string | null;
  role: CampaignRole;
  /** Goes up with every save: send it back with a whole-state save (409 when someone saved meanwhile). */
  revision: number;
  state: CampaignState;
  /** The owner. */
  gm: { userId: string; name: string | null };
  /** The owner first, then co-GMs. */
  gms: CampaignGm[];
  /** Whether you own it (delete, transfer, choose co-GMs). */
  isOwner: boolean;
  seats: CampaignSeat[];
  /** The pregens (GM; players when the rule allows them). */
  pregens: CampaignPregen[];
  limits: { seats: number };
  /** Lore from the modules it runs (those that have any); linked like the campaign's own, which comes first. */
  moduleLore?: CampaignModuleLore[];
  /** Where it's set: its modules' places, ones the GMs added, and what those are inside. */
  places?: CampaignPlace[];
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
export const CAMPAIGN_LIMITS = {
  modules: 10, quests: 100, log: 200, factions: 40, text: 4000, notes: 20000, pregens: 30, seatsFree: 12, seatsPaid: 48,
  coGms: 5, partyItems: 150, partyHistory: 60, credits: 1_000_000_000, downtimeActions: 200, downtimePerSeat: 10, merchants: 30, lore: 200,
  journalEntries: 100, journalText: 8000,
} as const;

export const emptyCampaignParty = (): CampaignParty => ({ credits: 0, items: [], history: [] });
export const emptyCampaignState = (): CampaignState => ({
  modules: [], quests: [], log: [], factions: [], seats: [], characterRule: "either", pregens: [], shown: [],
  party: emptyCampaignParty(), downtime: { open: false, visibility: "private", actions: [] }, merchants: [], lore: [],
});

// ---- session recaps (The Transcribinator) ---------------------------------------------------------
// Recaps live on the Transcribinator; rules-api reads them live with a read key the Transcribinator
// gave for the linking GM's account (GET /campaigns/:id/recaps).

/** One of the GM's Transcribinator campaigns. */
export type TranscribinatorCampaign = { id: string; name: string; url?: string };

/** GET /campaigns/:id/transcribinator (GM). connected: the GM's account is linked to the Transcribinator. */
export type CampaignTranscribinator = {
  connected: boolean;
  linked: { campaignId: string; name: string; url?: string } | null;
  campaigns?: TranscribinatorCampaign[];
  error?: string;
};

/** A session recap, newest first. url: its page on the Transcribinator (Discord sign-in). */
export type CampaignRecap = { id: string; date: string | null; n?: number; title: string; summary: string; hasNotes: boolean; url?: string; thumb?: string };

/** GET /campaigns/:id/recaps (any member). relink: the linking GM's key is gone; unavailable: the Transcribinator didn't answer. */
export type CampaignRecaps = {
  linked: boolean;
  campaign?: { name: string; url?: string };
  sessions: CampaignRecap[];
  status: "ok" | "relink" | "unavailable";
};

/** A journal entry: a member's own notes, private (only they see it) or shared with the table. */
export type CampaignJournalEntry = {
  id: string;
  authorId: string;
  /** Their seat's name, or the account's name for a GM. */
  authorName: string | null;
  title: string;
  text: string;
  shared: boolean;
  mine: boolean;
  createdAt: string;
  updatedAt: string;
};

// ---- the party -------------------------------------------------------------------------------------

/** "Medkit ×2" */
export const partyItemText = (item: Pick<CampaignPartyItem, "name" | "quantity">): string => `${item.name}${(item.quantity ?? 1) > 1 ? ` ×${item.quantity}` : ""}`;

/** The party with a change applied the way the server applies it (for showing it at once); null when refused (too few credits). */
export function withCampaignPartyChange(party: CampaignParty, change: CampaignPartyChange, newId: () => string = newCampaignItemId): CampaignParty | null {
  switch (change.op) {
    case "credits": {
      const credits = party.credits + Math.trunc(change.add);
      return credits < 0 ? null : { ...party, credits: Math.min(CAMPAIGN_LIMITS.credits, credits) };
    }
    case "add":
      return {
        ...party,
        credits: Math.min(CAMPAIGN_LIMITS.credits, party.credits + Math.max(0, Math.trunc(change.credits ?? 0))),
        items: [...party.items, ...change.items.map((i) => ({ ...i, id: newId() }))].slice(0, CAMPAIGN_LIMITS.partyItems),
      };
    case "quantity": {
      const n = Math.trunc(change.quantity);
      return { ...party, items: n <= 0 ? party.items.filter((i) => i.id !== change.itemId) : party.items.map((i) => (i.id === change.itemId ? { ...i, quantity: Math.min(999, n) } : i)) };
    }
    case "take": {
      const credits = party.credits - Math.max(0, Math.trunc(change.credits ?? 0));
      if (credits < 0) return null;
      const ids = new Set(change.itemIds);
      return { ...party, credits, items: party.items.filter((i) => !ids.has(i.id)) };
    }
    case "ship":
      return change.ship ? { ...party, ship: change.ship } : (({ ship: _gone, ...rest }) => rest)(party);
  }
}

/** A join link's preview (GET /campaigns/join?code=): the campaign, and seats someone could take. */
export type CampaignJoinPreview = { campaign: { id: string; name: string; gm: string | null }; member: boolean; seats: Array<{ id: string; name: string }> };

/** The seat linked to a player in a VTT (Owlbear unless `vtt` says), if any. */
export function campaignSeatForVttPlayer(campaign: Pick<Campaign, "seats">, vttPlayerId: string, vtt: CampaignVtt = "obr"): CampaignSeat | null {
  return campaign.seats.find((s) => s[vtt]?.id === vttPlayerId) ?? null;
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

/** Every lore entry a campaign's text can link to: its own first, then its modules', then its places'. */
export const campaignLoreAll = (campaign: Pick<Campaign, "state" | "moduleLore" | "places">): LoreEntry[] => [...campaign.state.lore, ...(campaign.moduleLore ?? []).flatMap((m) => m.lore), ...(campaign.places ?? []).flatMap((p) => p.lore)];
