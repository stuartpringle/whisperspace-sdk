import type { ContentAiMade, ContentAiUse } from "./contentAi";
import type { LoreEntry } from "./lore";
import { PLACE_KIND_LABEL, type PlaceCard, type PlaceDetails, type ModulePlaceRef, type PlaceKind, type PlaceSurroundings, type SettingPlace } from "./places";
import type { ModuleStyle } from "./moduleStyle";
import type { FollowFields } from "./updates";
import type { Campaign, CampaignDowntimeAction, CampaignJoinPreview, CampaignJournalEntry, CampaignRecaps, CampaignTranscribinator, CampaignModule, CampaignParty, CampaignPartyChange, CampaignPartyItem, CampaignProgressChange, CampaignShown, CampaignState, CampaignSummary, CampaignVtt, CampaignVttLink } from "./campaign";
import type { CharacterRecordV1 } from "./types";
import type { NpcRecordV1, NpcTier, NpcType } from "./npc";
import type { NpcGenerateInput, NpcGenerateQuestion } from "./npcGenerate";
import {
  CALC_API_BASE,
  CHARACTER_API_BASE,
  RULES_API_BASE,
} from "./config";

export type PlatformClientAuth = {
  apiKey?: string;
  bearerToken?: string;
};

export type PlatformClientOptions = {
  rulesApiBase?: string;
  calcApiBase?: string;
  characterApiBase?: string;
  auth?: PlatformClientAuth;
  fetchImpl?: typeof fetch;
  credentials?: RequestCredentials;
  requestCredentials?: {
    rules?: RequestCredentials;
    calc?: RequestCredentials;
    character?: RequestCredentials;
  };
  defaultHeaders?: Record<string, string>;
  /**
   * A session from the session link (startSessionLink/pollSessionLink), read on every request and
   * sent to the character API as the X-WS-Session header, for places the session cookie can't reach
   * (third-party iframes such as Owlbear Rodeo's). From an origin the API doesn't list (a Foundry
   * server's own address) set requestCredentials.character to "omit": the API answers there without
   * credentials, and ignores cookies.
   */
  sessionToken?: () => string | null | undefined;
};

/** The session link: a code to confirm at the builder, and the token to poll with. */
export type SessionLinkStart = { code: string; pollToken: string; expiresAt: string };
/** Which app started a session link: our Owlbear extension, a Foundry system (by its own say), or other. */
export type SessionLinkApp = "owlbear" | "foundry" | "other";
/** Where a session link was started, for the builder to show before the person confirms. */
export type SessionLinkCheck =
  | { ok: true; origin: string | null; app: SessionLinkApp }
  | { ok: false; status: number; error?: string; message?: string };

/**
 * How the extension hands its session link code to the builder's confirm page. The code never goes
 * in the page's address: there, anyone could send someone a link that connects the sender's
 * Owlbear to that person's account. The page, opened by the extension, posts `ready` to its
 * opener; the extension answers with `code`, and the page takes it only from `extensionOrigins`.
 * Opened any other way, the page asks for the code shown in Owlbear.
 */
export const SESSION_LINK_HANDOFF = {
  ready: "whisperspace-connect-ready",
  code: "whisperspace-connect-code",
  builderOrigin: "https://builder.whisperspace.com",
  extensionOrigins: ["https://obr.whisperspace.com"] as readonly string[],
} as const;
export type SessionLinkPoll =
  | { status: "pending" }
  | { status: "approved"; token: string; user: NonNullable<CharacterSession["user"]> }
  | { status: "expired" | "gone" };

export type CharacterSession = {
  /**
   * displayName: the public name shared content is credited to (null until chosen).
   * emailVerified: the address is proven (confirmation link, password reset or Google); absent from older APIs.
   * suspension: set while a moderator has suspended the account (it can't share); absent from older APIs.
   */
  /** hasPassword: false for accounts made with Google that haven't set one (Settings → Set a password). */
  user: { id: string; email: string; emailVerified?: boolean; isAdmin?: boolean; displayName?: string | null; suspension?: AccountSuspension | null; hasPassword?: boolean; preferences?: AccountPreferences; /** Characters the account can hold. */ characterLimit?: number } | null;
  csrfToken?: string;
};

export type CharacterCsrf = {
  csrfToken: string;
  authenticated: boolean;
};

export type CharacterAuthResult = {
  user?: { id: string; email: string; emailVerified?: boolean };
  /** e.g. "password_too_short" (with minLength in details), "user_exists", "invalid_credentials". */
  error?: string;
};

/** Settings an account's apps keep for it, on every device (8 KB at most as JSON). */
export type AccountPreferences = Record<string, unknown>;

export type CharacterPasswordActionResult = {
  ok?: boolean;
  error?: string;
  /** verifyEmail with an email-change link: the account's new address. */
  email?: string;
};

/**
 * Who has an NPC or homebrew entry. "module": not in the community, but part of its owner's shared modules and
 * places; people who have one of those see it there once they ask for GM content ({ gm: true }).
 */
export type ContentVisibility = "private" | "module" | "public" | "official";
export const CONTENT_VISIBILITY_LABEL: Record<ContentVisibility, string> = { private: "Private", module: "Modules only", public: "Public", official: "Official" };
export const CONTENT_VISIBILITY_HINT: Record<ContentVisibility, string> = {
  private: "Only you",
  module: "Only in your shared modules and places, for GMs who have them",
  public: "Anyone can find it in the community",
  official: "Shown to everyone",
};
/** Is it part of a module others get? (Everything but private.) */
export const inSharedModules = (item: { visibility: ContentVisibility }): boolean => item.visibility !== "private";
export type NpcVisibility = ContentVisibility;
export type NpcListScope = "default" | "official" | "public" | "mine" | "all";
export type NpcImageKind = "portrait" | "token";
export type NpcMeta = {
  visibility: NpcVisibility;
  owned: boolean;
  editable: boolean;
  sourceNpcId: string | null;
  /** Display name of a community (public) NPC's owner; null for others or an unnamed owner. */
  author?: string | null;
  /** Hidden from the community by a moderator (private until an admin restores it). */
  hidden?: boolean;
  /** What the API knows was made with AI (contentAi.ts); absent: nothing. */
  aiMade?: ContentAiMade;
};
export type NpcEnvelope = { record: NpcRecordV1; meta: NpcMeta };
export type NpcSummary = NpcMeta & {
  id: string;
  name: string;
  tier: NpcTier;
  type: NpcType;
  whisperTouched: boolean;
  faction: string | null;
  images: { portrait?: string; token?: string };
  /** The record's tags (e.g. "ai-draft", "family:<id>"); absent from older APIs. */
  tags?: string[];
  /** How many others copied it or put it in a list. */
  uses?: number;
  updatedAt: string;
  /** Absent from older APIs. */
  createdAt?: string;
  /** Set by withMyNpcVersions: your copy standing in for that NPC (see withMyVersions). */
  versionOf?: MyVersionOf;
  /** An AI portrait or token is still queued or being drawn (your NPCs, or any for an admin). */
  imagesPending?: boolean;
  /** The record's aiUse (its author says AI was used); see aiMade too. */
  aiUse?: ContentAiUse;
};
/** NPC calls return a result instead of throwing, so editors can show validation details and conflicts. */
export type NpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; message?: string; details?: unknown; current?: NpcRecordV1 };
export type NpcImageJobStatus = "queued" | "running" | "done" | "failed";
/** An AI image generation job (admin only). */
export type NpcImageJob = {
  id: string;
  npcId: string;
  kind: NpcImageKind;
  status: NpcImageJobStatus;
  attempts: number;
  /** Last error; also set on a queued job that is waiting out a plan limit. */
  error: string | null;
  notBefore: string;
  createdAt: string;
  updatedAt: string;
  finishedAt: string | null;
};
/** An AI stat-block request (admin only): its input, and the questions or saved drafts. */
/** One of your NPC lists (e.g. a campaign's NPCs). `contains` is set when listed for one NPC. */
export type NpcList = {
  id: string;
  name: string;
  description: string | null;
  count: number;
  /** Homebrew gear and feats in it (that you can see). */
  homebrewCount?: number;
  contains?: boolean;
  /** private, or public (anyone can read it and follow it; only its public/official NPCs show). */
  visibility?: NpcListVisibility;
  /** Your private NPCs and homebrew in it, which others can't see. */
  hiddenCount?: number;
  followers?: number;
  /** Hidden from the community by a moderator: it can't be made public again until restored. */
  hidden?: boolean;
  createdAt: string;
  updatedAt: string;
} & ModuleFields;
export type NpcListVisibility = "private" | "public";

/**
 * A module's section (act, scene): its blocks in reading order (GM notes, text to read out, clues
 * found here, the NPCs, encounters, handouts and tables it uses) and where play can go next.
 * The API serves every module in this shape (older modules' notes/readAloud/items/clues become blocks).
 */
export type ModuleSection = {
  id: string;
  title: string;
  blocks: ModuleBlock[];
  leads?: ModuleLead[];
};
/** What a module's file is for: the PDF, a map (placed in a scene at its grid size), a picture. */
export type ModuleFileKind = "pdf" | "map" | "image" | "font";
/**
 * A file in a module (module["files"]). name, mime, bytes, width and height come from the upload;
 * the author gives a title, the kind (pictures: map or image), and for maps the pixels a grid square
 * spans and perhaps a players' version (without the GM's secrets) to place instead.
 */
export type ModuleFile = {
  id: string;
  kind: ModuleFileKind;
  name: string;
  mime: string;
  bytes: number;
  width?: number;
  height?: number;
  title?: string;
  gridSize?: number;
  playerFileId?: string;
  /** Drawn by our AI map tool (set by the API): the module can't then say it was made without AI. */
  ai?: boolean;
  /** Maps: the map key (the "mapkey" tool), numbered by order (moduleFiles.ts mapPinNumber). */
  pins?: MapPin[];
};
/** A numbered place on a map: a point of the picture (0–1 across, 0–1 down), with a label and/or the section it is. */
export type MapPin = { id: string; x: number; y: number; label?: string; sectionId?: string };
/** An uploaded file of a list (GET /npc-lists/:id/files), whether or not the module lists it. */
export type UploadedModuleFile = { id: string; name: string; mime: string; bytes: number; width?: number; height?: number; status: "uploading" | "ready"; createdAt: string; ai?: boolean };
/** An AI battle map being drawn for a module (admins); when done, file is the picture, a file of the module's list. */
export type ModuleMapJob = { id: string; status: "queued" | "running" | "done" | "failed"; title: string; squares: number; error: string | null; createdAt: string; file?: UploadedModuleFile };
export type ModuleMapAspect = "landscape" | "square" | "portrait";
/** A module member a section uses. */
export type ModuleMemberRef = { type: "npc" | "homebrew" | "official"; id: string };
/** Kinds of official rules entries a list or module can hold. */
export type OfficialEntryKind = "weapon" | "armour" | "item" | "cyberware" | "narcotic" | "rig" | "software" | "feat" | "nanomancy" | "empathy" | "loottable";
/** An official entry's key in a list: "<kind>:<id>" (the rules data's id). */
export const officialKey = (kind: OfficialEntryKind, id: string): string => `${kind}:${id}`;
/** The kind and id of an official entry's key, or null for anything else. */
export function parseOfficialKey(key: string): { kind: OfficialEntryKind; id: string } | null {
  const m = /^(weapon|armour|item|cyberware|narcotic|rig|software|feat|nanomancy|empathy|loottable):([A-Za-z0-9_.-]{1,80})$/.exec(key);
  return m ? { kind: m[1] as OfficialEntryKind, id: m[2] } : null;
}
/** A name for an official entry's key when its rules entry isn't to hand: "weapon:heavy_rifle" → "Heavy rifle". */
export function officialKeyName(key: string): string {
  const id = parseOfficialKey(key)?.id ?? key;
  const words = id.replace(/[_.-]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : key;
}
/**
 * One piece of a section, in order: GM notes (`text`), text to read out (`readAloud`, the handout
 * Markdown subset), a clue (needs the "paths" tool to show), a module member (`member`), or one of
 * the module's files (`file`: a map to place, a PDF to open). `place`: it's from a place the module uses
 * (its id, in module.places), not the module's own.
 */
export type ModuleBlock =
  | { id: string; type: "text"; text: string }
  | { id: string; type: "readAloud"; text: string }
  | ({ type: "clue" } & ModuleClue)
  | { id: string; type: "member"; member: ModuleMemberRef; place?: string }
  | { id: string; type: "file"; fileId: string; /** How a picture prints: in the column when absent. */ display?: ModulePictureDisplay; place?: string }
  /** A shop: a place's (places.ts), in the place's own section or one of a module set there. */
  | { id: string; type: "merchant"; merchantId: string; place?: string };
export type ModuleBlockType = ModuleBlock["type"];
/**
 * Optional parts of a module, switched on per module: "paths" (clues and leads between sections,
 * with the flow warnings) and "clocks". Switching one off hides it; nothing is deleted.
 * The API fills `tools` in for modules saved before it existed (from what they use).
 */
export const MODULE_TOOLS = ["paths", "clocks", "mapkey"] as const;
export type ModuleTool = (typeof MODULE_TOOLS)[number];
export const MODULE_TOOL_LABEL: Record<ModuleTool, { name: string; hint: string }> = {
  paths: { name: "Clues and branching paths", hint: "Clues the players find and where they lead; sections that lead on to others. Warns about sections nothing leads to and conclusions with fewer than three clues." },
  clocks: { name: "Clocks", hint: "Countdowns to trouble that the GM ticks (or the round counter does) and can show to players." },
  mapkey: { name: "Map keys", hint: "Numbered places on your maps, each a section of the module or a short note. Owlbear adds them to a placed map as markers only the GM sees." },
};
/** Something the players can find; `to`: the section it points them at. */
export type ModuleClue = { id: string; text: string; to?: string };
/** Play can go on to section `to`, perhaps only "if" something happens. */
export type ModuleLead = { to: string; if?: string };
/** A way into the adventure; `handoutId`: a handout in the module the players are shown with it. */
export type ModuleHook = { id: string; text: string; handoutId?: string };
/** A countdown the GM ticks (and, with everyRounds, the round counter in Owlbear does too). */
export type ModuleClock = { id: string; name: string; size: number; whenFull?: string; everyRounds?: number };
/** Clock sizes the editors offer (the API takes 2–12). */
export const MODULE_CLOCK_SIZES = [4, 6, 8, 10, 12] as const;
/** How long a module runs. */
export const MODULE_LENGTHS = ["oneshot", "short", "long", "campaign"] as const;
export type ModuleLength = (typeof MODULE_LENGTHS)[number];
export const MODULE_LENGTH_LABEL: Record<ModuleLength, string> = {
  oneshot: "One-shot", short: "Short (2–3 sessions)", long: "Long (4–8 sessions)", campaign: "Campaign (9+ sessions)",
};
/** The author's word on AI-made content in a module: made without AI, or with some. Left out: not said. */
export const MODULE_AI_USES = ["none", "some"] as const;
export type ModuleAiUse = (typeof MODULE_AI_USES)[number];
export const MODULE_AI_USE_LABEL: Record<ModuleAiUse, string> = { none: "Made without AI", some: "Contains AI-generated content" };
/**
 * Mature: the author's flag for content that would be rated 18A as a film or M as a video game
 * (Badge Licence 5). Shown first on the card and the export's first page; Find Modules can hide it.
 */
export const MODULE_MATURE_LABEL = "Mature";
export const MODULE_MATURE_HINT = "Would be rated 18A as a film or M as a video game: graphic violence, gore, strong horror, drug use or self-harm, for example.";
/** With "some": the author's short note on what AI was used for (AI use policy), shown beside the label. */
export const MODULE_AI_NOTE_MAX = 200;
/** How a picture block prints: across the page above the columns, or a page of its own. */
export type ModulePictureDisplay = "banner" | "page";
export const MODULE_PICTURE_DISPLAY_LABEL: Record<"inline" | ModulePictureDisplay, string> = { inline: "In the column", banner: "Banner across the page", page: "A page of its own" };
/** Module details on a list (modules.php). */
export type ModuleDetails = {
  cover?: string;
  blurb?: string;
  tierMin?: number;
  tierMax?: number;
  playersMin?: number;
  playersMax?: number;
  length?: ModuleLength;
  /** "none" is refused while the module has a picture our AI drew (ModuleFile.ai). */
  aiUse?: ModuleAiUse;
  /** What AI was used for (only with aiUse "some"; up to MODULE_AI_NOTE_MAX characters). */
  aiNote?: string;
  /** Mature content (MODULE_MATURE_HINT); left out: not mature. */
  mature?: boolean;
  /** The print style (moduleStyle.ts); left out: the house style. */
  style?: Partial<ModuleStyle>;
  /** For the GM: what's really going on. */
  synopsis?: string;
  background?: string;
  hooks?: ModuleHook[];
  clocks?: ModuleClock[];
  /** Its people, places, things and rumours, linked from its text as [[Name]] (lore.ts). shown: players know it from the start. */
  lore?: LoreEntry[];
  /** What makes it a place, not an adventure (places.ts). */
  place?: PlaceDetails;
  /** The places it uses (an adventure's; places.ts): its sections can hold what they have. */
  places?: ModulePlaceRef[];
  /** Optional parts switched on (MODULE_TOOLS). */
  tools?: ModuleTool[];
  /** Files the module carries (moduleFiles.ts): the PDF, maps, pictures. */
  files?: ModuleFile[];
  sections: ModuleSection[];
};
/** What browsing shows of a module: the details of its latest version (before the first, the live module). */
export type ModuleCard = Pick<ModuleDetails, "cover" | "blurb" | "tierMin" | "tierMax" | "playersMin" | "playersMax" | "length" | "aiUse" | "aiNote" | "mature"> & { place?: PlaceCard; /** Names of the shared places it uses. */ places?: string[] };
export type ModuleVersion = { id: string; number: number; label: string; changelog: string | null; createdAt: string };
/** What changed between two versions of a module. */
export type ModuleChanges = {
  added: ModuleChangeItem[];
  removed: ModuleChangeItem[];
  changed: ModuleChangeItem[];
  /** The module itself changed: details, story, clocks or sections. */
  sectionsChanged: boolean;
  /** How many "modules only" entries changed too, left out unless GM content was asked for. */
  gmHidden?: number;
};
export type ModuleChangeItem = { type: "npc" | "homebrew"; id: string; name: string; kind?: HomebrewKind };
/** Unpublished changes: since the latest version (null: none yet); skipped: private members a version leaves out; any: something to publish. */
export type UnpublishedModuleChanges = ModuleChanges & { since: ModuleVersion | null; skipped: number; any: boolean };
/**
 * Module fields of a list: the module as the viewer sees it (others than the owner: the version
 * they follow, else the latest), that version, and the latest. Browsing has only isModule.
 */
export type ModuleFields = {
  /** Official rules entries in it, by key "<kind>:<id>" (officialKey): gear, feats, loot tables. A followed module's are its version's. */
  official?: string[];
  module?: ModuleDetails | null;
  version?: ModuleVersion | null;
  latestVersion?: ModuleVersion | null;
  /** Browsing only: an adventure, or a place (isModuleList, isPlaceList read either shape). */
  isModule?: boolean;
  isPlace?: boolean;
  /** A place that isn't yours: `module` is what players may read; ask with { gm: true } for the rest. */
  gmHidden?: boolean;
  /** A locked module you don't have: `module` is its outside (card, section titles, the sample's writing); this is how much is in it. */
  locked?: LockedModule;
  /** A module only some may open: whether it's offered to others, and how you came by yours. */
  product?: { offered: boolean; /** When you can buy it now. */ price?: Price; have?: { how: EntitlementHow; since: string } };
} & FollowFields;
export type LockedModule = { counts: { npcs: number; homebrew: number; official: number; maps: number; pdfs: number; pictures: number }; /** Ids of the sections whose writing anyone may read. */ sample: string[] };
/** had: they already followed or ran it when it was locked. */
export type EntitlementHow = "gift" | "had" | "bought" | "code";
/** A locked module for its owner (null: everyone can open it), who has it, and what in it is public of itself. */
export type ModuleAccess = { product: { offered: boolean; sample: string[]; price: Price | null } | null; /** Sold and not refunded, as paid: tax and fees not taken off. */ sales: Array<{ currency: Currency; test: boolean; count: number; amount: number }>; holders: Array<{ userId: string; name: string | null; how: EntitlementHow; since: string; /** The code of their own they used, and a shop's order it was for. */ code?: string | null; reference?: string | null }>; codes: ModuleCodeBatch[]; public: Array<{ type: "npc" | "homebrew"; id: string; name: string }> };
export type Currency = "usd" | "cad";
/** In cents, sales tax included: two set prices, neither worked out from the other. */
export type Price = Record<Currency, number>;
/** 1500, "usd" -> "$15 USD"; 1550 -> "$15.50 USD". */
export const priceText = (cents: number, currency: Currency) => `$${cents % 100 ? (cents / 100).toFixed(2) : cents / 100} ${currency.toUpperCase()}`;
/** Where a module's price might start, by length, and the range it might move in (US dollars): a suggestion to its author. */
export const PRICE_SUGGESTIONS: Record<ModuleLength, { start: Price; from: number; to: number }> = {
  oneshot: { start: { usd: 500, cad: 700 }, from: 400, to: 700 },
  short: { start: { usd: 1000, cad: 1300 }, from: 800, to: 1200 },
  long: { start: { usd: 1500, cad: 2000 }, from: 1200, to: 1800 },
  campaign: { start: { usd: 2500, cad: 3300 }, from: 2000, to: 3000 },
};
/** About what's taken from a sale besides tax: Stripe's card fee, its 1.5% for cards from abroad (US dollars), its 3.5% for handling the tax, and 30 cents. (Dec 2026) */
const SALE_FEES: Record<Currency, number> = { usd: 0.079, cad: 0.064 };
const SALE_FEE_FIXED = 30;
/** The tax a price is worked out with: Ontario's for Canadian dollars; between the States (0 to 10%) and Europe (about 20%) for US. */
const USUAL_TAX: Record<Currency, number> = { usd: 0.1, cad: 0.13 };
/** What reaches the seller from a sale at this price (tax included in it), in cents; tax: 0.13 for 13%. */
export const receivedFromSale = (price: number, currency: Currency, tax: number) => Math.max(0, Math.round(price / (1 + tax) - price * SALE_FEES[currency] - SALE_FEE_FIXED));
/** Prices, in whole dollars, that bring in about this much a sale; the other currency's at the usual 3 to 4. */
export function priceToReceive(cents: number, currency: Currency): Price {
  const whole = (n: number) => Math.ceil(Math.round(n) / 100) * 100;
  const price = whole((cents + SALE_FEE_FIXED) / (1 / (1 + USUAL_TAX[currency]) - SALE_FEES[currency]));
  return currency === "usd" ? { usd: price, cad: whole((price * 4) / 3) } : { usd: whole((price * 3) / 4), cad: price };
}
/** Something you bought, or are buying (open). test: no money moved. refundUntil: the last day you can have your money back by asking here (null: write to support instead). */
export type Purchase = { id: string; item: "module" | "supporter"; listId: string | null; title: string; currency: Currency; amount: number; test: boolean; status: "open" | "paid" | "refunded" | "expired"; createdAt: string; paidAt: string | null; refundUntil?: string | null };
/** mode null: you can't buy anything now. adminsOnly: not open to everyone yet (test mode never is). currency: a guess from where you are. */
export type Shop = { mode: "live" | "test" | null; adminsOnly?: boolean; publishableKey: string | null; currency: Currency; supporter: { price: Price; have: boolean }; items: Purchase[] };
/** Codes made together for a locked module. single: each good once; shared: one for everyone (`code`, while it works). `key`: made by a shop's key. */
export type ModuleCodeBatch = { id: string; kind: "single" | "shared"; label: string | null; key: boolean; createdAt: string; total: number; used: number; cancelled: number; code?: string | null };
/** `code` is null when the server can't read it back; `reference`: a shop's order. */
export type ModuleCode = { code: string | null; reference: string | null; status: "unused" | "used" | "cancelled"; usedAt: string | null; usedBy: string | null };
/** What a code opens, and whether you have that already. */
export type ModuleCodeCheck = { module: { id: string; name: string; author: string | null; blurb: string | null; cover: string | null }; yours: "new" | "have" | "own" };
/** Where someone uses a code: after the #, so it's in no server's logs. */
export const redeemPath = (code = "") => `/redeem${code ? `#${code}` : ""}`;
/** "3 NPCs · 2 maps · a PDF": what's in a locked module. */
export function lockedContents({ counts }: LockedModule): string {
  const some = (n: number, one: string, many: string) => (n ? (n === 1 ? `1 ${one}` : `${n} ${many}`) : null);
  return [some(counts.npcs, "NPC", "NPCs"), some(counts.homebrew, "encounter, handout or piece of gear", "encounters, handouts and pieces of gear"), some(counts.official, "rules entry", "rules entries"), some(counts.maps, "map", "maps"), some(counts.pdfs, "PDF", "PDFs"), some(counts.pictures, "picture", "pictures")].filter(Boolean).join(" · ");
}
/** A public list as anyone sees it (count = its public and official NPCs). */
export type CommunityNpcList = {
  id: string;
  name: string;
  description: string | null;
  visibility: NpcListVisibility;
  /** A moderator hid it: only its owner and admins can open it. */
  hidden?: boolean;
  author: string | null;
  owned: boolean;
  count: number;
  /** Its public and official homebrew gear and feats. */
  homebrewCount?: number;
  followers: number;
  following: boolean;
  publishedAt: string | null;
  updatedAt: string;
  /** Browsing only (listCommunityLists): a module's card; module is left out there. */
  card?: ModuleCard | null;
} & ModuleFields;

/** Kinds of homebrew; each entry has the shape of the rules data for that kind (feats: category, requirement, description). */
export type HomebrewKind = "weapon" | "armour" | "item" | "cyberware" | "narcotic" | "rig" | "software" | "feat" | "nanomancy" | "empathy" | "pregen" | "loottable" | "encounter" | "handout" | "rolltable";

/** What each kind is called in the UI (builder and Owlbear). */
export const HOMEBREW_KIND_LABEL: Record<HomebrewKind, string> = {
  weapon: "Weapon", armour: "Armour", item: "Item", cyberware: "Cyberware", narcotic: "Narcotic", rig: "Hacking rig", software: "Software", feat: "Feat",
  nanomancy: "Nanomantic effect", empathy: "Empathic ability", pregen: "Pregen", loottable: "Loot table", encounter: "Encounter", handout: "Handout", rolltable: "Roll table",
};

/** "1–3", "2", or null. */
export function rangeText(min?: number, max?: number, unit = ""): string | null {
  if (min == null && max == null) return null;
  if (min != null && max != null && min !== max) return `${min}–${max}${unit}`;
  return `${min ?? max}${unit}`;
}

/** The AI label, with the author's note beside it: "Contains AI-generated content (two battle maps)". */
export function moduleAiText(module: Pick<ModuleCard, "aiUse" | "aiNote">): string | null {
  if (!module.aiUse) return null;
  const note = module.aiUse === "some" ? module.aiNote?.trim() : "";
  return note ? `${MODULE_AI_USE_LABEL[module.aiUse]} (${note})` : MODULE_AI_USE_LABEL[module.aiUse];
}

/** "Mature · One-shot · Enemy tier 1–3 · 3–5 players · Made without AI" (tiers are the NPCs', 0–5). */
const setIn = (places: ModuleCard["places"] | ModulePlaceRef[]) => (places?.length ? `Set in ${places.map((p) => (typeof p === "string" ? p : p.name)).join(", ")}` : null);
export function moduleFacts(module: Omit<ModuleCard, "places"> & { places?: ModuleCard["places"] | ModulePlaceRef[] }): string {
  const tier = rangeText(module.tierMin, module.tierMax);
  const players = rangeText(module.playersMin, module.playersMax);
  const { place } = module;
  return [place ? `${PLACE_KIND_LABEL[place.kind]}${place.parentName ? ` in ${place.parentName}` : ""}` : null, module.mature ? MODULE_MATURE_LABEL : null, setIn(module.places), module.length ? MODULE_LENGTH_LABEL[module.length] : null, tier ? `Enemy tier ${tier}` : null, players ? `${players} players` : null, moduleAiText(module)].filter(Boolean).join(" · ");
}

/** A homebrew gear entry: a template in the rules API's gear-data shape (weapons.json etc.). */
export type HomebrewEntry = {
  name: string;
  /** Rules-data fields; a pregen's `character` is a whole CharacterRecordV1 snapshot. */
  [field: string]: string | number | string[] | Record<string, unknown> | Array<Record<string, unknown>> | undefined;
};

export type HomebrewVisibility = ContentVisibility;

export type HomebrewItem = {
  id: string;
  kind: HomebrewKind;
  name: string;
  entry: HomebrewEntry;
  /** The maker's notes (design intent, where it comes from). */
  description: string | null;
  visibility: HomebrewVisibility;
  /** Display name of whoever shared it (public entries only). */
  author: string | null;
  owned: boolean;
  editable: boolean;
  /** The entry this was copied from. */
  sourceId: string | null;
  /** The author's word that AI was used (contentAi.ts), and what for. */
  aiUse?: ContentAiUse;
  aiNote?: string;
  /** How many others copied it or put it in a list. */
  uses?: number;
  /** scope "lists": your own and followed lists that hold it. */
  lists?: Array<{ id: string; name: string }>;
  /** Hidden from the community by a moderator (private until an admin restores it). */
  hidden?: boolean;
  /** Set by withMyVersions: this is your version of that entry (which it replaces); updated: the original changed after you made yours. */
  versionOf?: MyVersionOf;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

/** What "my version" replaces: the original's id, name and author; updated: it changed after yours was made. */
export type MyVersionOf = { id: string; name: string; author: string | null; updated: boolean };

type Versionable = { id: string; name: string; owned: boolean; author?: string | null; updatedAt: string };

/**
 * The "my version" rule for any kind of entry: your copy (sourceOf) of an entry that is also in
 * `items`, and isn't yours, replaces it and says what it's a version of. `merge` adds fields the
 * copy takes from the original (homebrew: its list memberships).
 */
function replaceWithMyVersions<T extends Versionable>(
  items: T[],
  sourceOf: (item: T) => string | null | undefined,
  madeAt: (item: T) => string | undefined,
  merge: (mine: T, original: T) => Partial<T> = () => ({})
): Array<T & { versionOf?: MyVersionOf }> {
  const byId = new Map(items.map((i) => [i.id, i] as const));
  const originalOf = (i: T) => {
    const source = i.owned ? sourceOf(i) : null;
    const original = source ? byId.get(source) : undefined;
    return original && !original.owned ? original : null;
  };
  const replaced = new Set(items.map((i) => originalOf(i)?.id).filter(Boolean));
  return items
    .filter((i) => !replaced.has(i.id))
    .map((i) => {
      const original = originalOf(i);
      if (!original) return i;
      const made = Date.parse(madeAt(i) ?? i.updatedAt);
      const versionOf: MyVersionOf = { id: original.id, name: original.name, author: original.author ?? null, updated: Date.parse(original.updatedAt) > made };
      return { ...i, ...merge(i, original), versionOf };
    });
}

/**
 * "My version": your copy of an entry you can also see (in a list you follow, later a module)
 * replaces it. The original drops out, and your version takes its place in those lists (it keeps
 * the original's list memberships) and says what it's a version of, and whether the original has
 * changed since yours was made. Discard (delete) yours and the live original is back, updates included.
 */
export function withMyVersions(items: HomebrewItem[]): HomebrewItem[] {
  // An entry can come twice (your lists, the community feed): keep the one that knows its lists.
  const byId = new Map<string, HomebrewItem>();
  for (const i of items) if (!byId.has(i.id) || (i.lists?.length && !byId.get(i.id)!.lists?.length)) byId.set(i.id, i);
  return replaceWithMyVersions(items, (i) => i.sourceId, (i) => i.createdAt, (mine, original) => {
    const from = byId.get(original.id) ?? original;
    const lists = [...(mine.lists ?? []), ...(from.lists ?? []).filter((l) => !(mine.lists ?? []).some((m) => m.id === l.id))];
    return lists.length ? { lists } : {};
  });
}

/**
 * The same for NPCs: `listed` (a list's NPCs) with your own copies of them (`mine`, your NPCs)
 * in their place. Your copies not standing in for anything listed are left out.
 */
export function withMyNpcVersions(listed: NpcSummary[], mine: NpcSummary[]): NpcSummary[] {
  const listedIds = new Set(listed.map((n) => n.id));
  const copies = mine.filter((m) => m.owned && m.sourceNpcId && listedIds.has(m.sourceNpcId) && !listedIds.has(m.id));
  const merged = replaceWithMyVersions([...listed, ...copies], (n) => n.sourceNpcId, (n) => n.createdAt);
  // Keep the list's order: each copy where its original was.
  const at = new Map(listed.map((n, i) => [n.id, i] as const));
  const pos = (n: NpcSummary) => at.get(n.versionOf?.id ?? n.id) ?? Number.MAX_SAFE_INTEGER;
  return merged.sort((a, b) => pos(a) - pos(b));
}

export type HomebrewInput = { kind: HomebrewKind; entry: HomebrewEntry; description?: string | null; visibility?: HomebrewVisibility; /** Left out or null: no AI use said. */ aiUse?: ContentAiUse | null; aiNote?: string | null };

/** What can be reported: a community NPC, a homebrew entry or a public NPC list. */
export type ReportType = "npc" | "homebrew" | "list";
export type ReportReason = "attack" | "spam" | "broken" | "stolen" | "ai" | "other";
/** hide: back to private (the owner can't share it again until restored); promote: official (not lists). */
export type ModerationAction = "hide" | "restore" | "promote" | "dismiss";
export type ReportResolution = "hidden" | "restored" | "promoted" | "dismissed";
/** A reported entry as the moderation queue shows it (null once deleted). */
export type ModerationTarget = {
  name: string;
  visibility: NpcVisibility;
  hidden: boolean;
  hiddenAt: string | null;
  author: string | null;
  updatedAt: string | null;
  /** The author's account id (admins only), for suspending it. */
  authorId?: string | null;
  /** homebrew */
  kind?: HomebrewKind;
  /** npc */
  tier?: number;
  npcType?: string;
  /** list */
  description?: string | null;
  /** list: true when it is a module, or a place (link to its page) */
  isModule?: boolean;
  isPlace?: boolean;
};
export type ContentReport = {
  id: string;
  reason: ReportReason;
  note: string | null;
  /** The reporter's display name (admins only see this). */
  reporter: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolution: ReportResolution | null;
};
/** What the AI first look wrote about a report (a person still decides; it changes nothing). */
export type ModerationReviewResult = {
  priority: "low" | "normal" | "high" | "critical";
  suggestion: "hide" | "dismiss" | "look_closer";
  summary: string;
  assessment: string;
  /** The guideline or policy headings it breaks; empty if none. */
  guidelines: string[];
  model?: string;
  /** The content was too long and the AI read only the start. */
  truncated?: boolean;
};
/** The newest AI review of an entry or emailed report: waiting, running, done (result) or failed (error). */
export type ModerationReview = {
  status: "queued" | "running" | "done" | "failed";
  error: string | null;
  result: ModerationReviewResult | null;
  createdAt: string;
  finishedAt: string | null;
};
/** absent from APIs before the AI first look. */
/** A reported entry: its reports and the emailed reports filed on it (emails' review is the entry's). */
export type ModerationEntry = { type: ReportType; id: string; target: ModerationTarget | null; reports: ContentReport[]; emails?: ReportEmail[]; review?: ModerationReview | null };
/** A report emailed to reports@whisperspace.com (admins see the sender; the AI never does). */
export type ReportEmail = {
  id: string;
  from: string;
  fromName: string | null;
  subject: string | null;
  text: string;
  createdAt: string;
  resolvedAt: string | null;
  resolution: "handled" | "dismissed" | null;
  review: ModerationReview | null;
  /** Emailed reports list only: the entries the email names (admins see private ones too), for links. */
  about?: Array<ModerationTarget & { type: ReportType; id: string }>;
};
/** A suspended account: no sharing until `until` (null: closed to sharing, no end date). */
export type AccountSuspension = { since: string; until: string | null; reason: string | null };
export type SuspendedUser = { id: string; displayName: string | null; suspension: AccountSuspension | null };

/** A connection another app (The Transcribinator) uses to reach your bestiary. */
export type IntegrationToken = {
  id: string;
  name: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
};

export type NpcGenerateJob = {
  id: string;
  status: NpcImageJobStatus;
  attempts: number;
  error: string | null;
  input: NpcGenerateInput;
  result:
    | { kind: "questions"; questions: NpcGenerateQuestion[] }
    | { kind: "npcs"; npcs: Array<{ id: string; name: string; tier: NpcTier; type: NpcType; notes: string[] }>; notes: string[] }
    | null;
  notBefore: string;
  createdAt: string;
  updatedAt: string;
  finishedAt: string | null;
};
/** Visual notes added to a generated image when an NPC's faction matches `name` or an alias. */
export type NpcImageFactionNote = { name: string; aliases?: string[]; notes: string };
/** The admin-editable text put in front of every generated image, with the built-in defaults. */
export type NpcImageStyle = {
  style: string;
  default: string;
  setting: string;
  defaultSetting: string;
  factions: NpcImageFactionNote[];
  defaultFactions: NpcImageFactionNote[];
};
/** Fields to change; an empty style/setting or `factions: null` restores the default. */
export type NpcImageStyleUpdate = { style?: string; setting?: string; factions?: NpcImageFactionNote[] | null };
export type NpcWriteOptions = { csrfToken?: string; visibility?: NpcVisibility; ifUnmodifiedSince?: string };

export type PlatformClientHttpError = Error & { status?: number };

export type AdminCharacterSummary = {
  id: string;
  name: string;
  visibility?: "public" | "private";
  created_at: string;
  updated_at: string;
  /** Who made it, by display name (never email); null for characters from before accounts. */
  owner?: { id: string; displayName: string | null } | null;
};

export type AdminCharacterListResponse = {
  count: number;
  items: AdminCharacterSummary[];
};

export type CharacterSummary = {
  id: string;
  name?: string;
  updatedAt?: string;
  visibility?: "public" | "private";
  tags?: string[];
};

export type CharacterUpsertOptions = {
  visibility?: "public" | "private";
  csrfToken?: string;
  ifUnmodifiedSince?: string;
};

export type CharacterSaveOptions = CharacterUpsertOptions & {
  create?: boolean;
  fallbackToCreate?: boolean;
  /** Overwrite even if the server copy changed since `ifUnmodifiedSince` (sends `?force=1`, no lock header). */
  force?: boolean;
};

export type CharacterSaveResult<TRecord = CharacterRecordV1> =
  | { ok: true; record: TRecord; created: boolean }
  /** `error` is the API's code (e.g. "conflict", "csrf_mismatch", "validation_failed", "unauthenticated"). */
  | { ok: false; error: string; status: number; details?: unknown; conflict?: TRecord };

export type ObrInstanceUpsertOptions = {
  writeKey?: string;
};

export type ObrRoomCapabilityResponse = {
  ok: boolean;
  roomId: string;
  expiresAt: string;
  capability: string;
};

export type ObrRoomBackupSource = "manual" | "auto";

export type ObrRoomBackupSheet = {
  tokenId: string;
  label: string;
  characterInstanceId: string | null;
  sheet: unknown;
};

export type ObrRoomBackupSnapshot = {
  createdAt: number;
  source: ObrRoomBackupSource;
  sheets: ObrRoomBackupSheet[];
};

export type ObrRoomBackupEntry = {
  id: string;
  roomId: string;
  createdAt: string;
  source: ObrRoomBackupSource;
  entryCount: number;
  totalBytes: number;
};

export type ObrRoomBackupLatestResponse =
  | { found: false; roomId: string; backup: null }
  | { found: true; roomId: string; backup: ObrRoomBackupEntry & { snapshot: ObrRoomBackupSnapshot } };

export type ObrRoomBackupSaveResponse = {
  ok: boolean;
  backup: ObrRoomBackupEntry;
};

export type PlatformClient = {
  getRulesMeta: () => Promise<any>;
  getRulesJson: () => Promise<any>;
  getRulesAsset: <T = any>(path: string) => Promise<T>;
  getCalcSchemasIndex: () => Promise<any>;
  calcPost: <T>(path: string, payload: unknown) => Promise<T>;
  getCharacterSchema: () => Promise<any>;
  getAuthSession: () => Promise<CharacterSession>;
  getAuthCsrf: () => Promise<CharacterCsrf>;
  login: (email: string, password: string) => Promise<CharacterAuthResult>;
  signup: (email: string, password: string) => Promise<CharacterAuthResult>;
  logout: (csrfToken?: string) => Promise<{ ok: boolean }>;
  /** Session link (sign in where the cookie can't reach): a code for the person to confirm at the builder. */
  startSessionLink: (opts?: { app?: "foundry" }) => Promise<SessionLinkStart>;
  /** Where a code's link was started (at the builder, signed in), before approving it. */
  checkSessionLink: (code: string, csrfToken?: string) => Promise<SessionLinkCheck>;
  /** Approve a session link code (at the builder, signed in). */
  approveSessionLink: (code: string, csrfToken?: string) => Promise<{ ok: boolean; status: number; error?: string; message?: string }>;
  /** Poll a session link; approved: the session token to send from now on (sessionToken option). */
  pollSessionLink: (pollToken: string) => Promise<SessionLinkPoll>;
  requestPasswordReset: (email: string) => Promise<CharacterPasswordActionResult>;
  resetPassword: (
    token: string,
    newPassword: string
  ) => Promise<CharacterPasswordActionResult>;
  /** Confirms the account's email with the token from the emailed link (signed in or not). */
  verifyEmail: (token: string) => Promise<CharacterPasswordActionResult>;
  /** Emails the signed-in account a new confirmation link. */
  resendEmailConfirmation: (csrfToken?: string) => Promise<CharacterPasswordActionResult>;
  /**
   * The signed-in account (a cookie session): a new password (currentPassword unless the account has
   * none); other sessions end. Errors: wrong_password, password_too_short, password_too_long.
   */
  changePassword: (input: { currentPassword?: string; newPassword: string }, csrfToken?: string) => Promise<NpcResult<{ ok: true }>>;
  /** Emails a link to the new address; the account moves when it's used (verifyEmail). Errors: wrong_password, invalid_email, same_email, user_exists. */
  changeEmail: (input: { newEmail: string; password?: string }, csrfToken?: string) => Promise<NpcResult<{ ok: true; pendingEmail: string }>>;
  /** Deletes the account and everything it made: password, or confirmEmail when it has none. Errors: wrong_password, confirm_email, admin_account. */
  deleteAccount: (input: { password?: string; confirmEmail?: string }, csrfToken?: string) => Promise<NpcResult<{ ok: true }>>;
  /** The account's preferences (also on the session user). */
  getAccountPreferences: () => Promise<NpcResult<{ preferences: AccountPreferences }>>;
  /** Sets the keys given (null removes one) and keeps the rest; returns them all. Errors: invalid_preferences, preferences_too_large. */
  updateAccountPreferences: (changes: Record<string, unknown | null>, csrfToken?: string) => Promise<NpcResult<{ preferences: AccountPreferences }>>;
  /** Admin: everyone's characters, newest first. q: a character's name, an owner's display name, or exactly their email. */
  listAdminCharacters: (options?: { q?: string; limit?: number; offset?: number }) => Promise<AdminCharacterListResponse>;
  listCharacters: () => Promise<CharacterSummary[]>;
  getCharacter: (id: string) => Promise<CharacterRecordV1>;
  createCharacter: (
    record: CharacterRecordV1,
    options?: CharacterUpsertOptions
  ) => Promise<CharacterRecordV1>;
  updateCharacter: (
    id: string,
    record: CharacterRecordV1,
    options?: CharacterUpsertOptions
  ) => Promise<CharacterRecordV1>;
  saveCharacter: (
    id: string,
    record: CharacterRecordV1,
    options?: CharacterSaveOptions
  ) => Promise<CharacterSaveResult>;
  deleteCharacter: (id: string, csrfToken?: string) => Promise<{ ok: boolean }>;
  authObrGuest: (roomId: string) => Promise<any>;
  issueObrRoomCapability: (
    roomId: string,
    csrfToken?: string
  ) => Promise<ObrRoomCapabilityResponse>;
  getObrInstance: (characterInstanceId: string, roomId: string) => Promise<any>;
  getObrInstanceWithCapability: (
    characterInstanceId: string,
    roomId: string,
    capability: string
  ) => Promise<any>;
  upsertObrInstance: (
    characterInstanceId: string,
    roomId: string,
    sheet: unknown,
    options?: ObrInstanceUpsertOptions
  ) => Promise<any>;
  upsertObrInstanceWithCapability: (
    characterInstanceId: string,
    roomId: string,
    sheet: unknown,
    capability: string
  ) => Promise<any>;
  listObrRoomBackups: (
    roomId: string,
    capability: string
  ) => Promise<ObrRoomBackupEntry[]>;
  getLatestObrRoomBackup: (
    roomId: string,
    capability: string
  ) => Promise<ObrRoomBackupLatestResponse>;
  saveObrRoomBackup: (
    roomId: string,
    snapshot: ObrRoomBackupSnapshot,
    source: ObrRoomBackupSource,
    capability: string,
    csrfToken?: string
  ) => Promise<ObrRoomBackupSaveResponse>;
  /** With `options.list`, the NPCs you can see in one of your lists or a public one (the scope is ignored). */
  /** `gm`: with its modules-only ones; without it, `gmHidden` says how many were left out. */
  listNpcs: (scope?: NpcListScope, options?: { list?: string; gm?: boolean }) => Promise<NpcResult<{ items: NpcSummary[]; gmHidden?: number }>>;
  /** options.list: read it through that list (a followed module's version of it, when it has one). */
  getNpc: (id: string, options?: { list?: string }) => Promise<NpcResult<NpcEnvelope>>;
  createNpc: (record: Omit<NpcRecordV1, "createdAt" | "updatedAt"> & Partial<NpcRecordV1>, options?: NpcWriteOptions) => Promise<NpcResult<NpcEnvelope>>;
  updateNpc: (id: string, record: NpcRecordV1, options?: NpcWriteOptions) => Promise<NpcResult<NpcEnvelope>>;
  deleteNpc: (id: string, csrfToken?: string) => Promise<NpcResult<{ ok: boolean }>>;
  /** options.list: copy the NPC as that module version has it (a list you follow). */
  copyNpc: (id: string, csrfToken?: string, options?: { list?: string }) => Promise<NpcResult<NpcEnvelope>>;
  /** Tokens are cropped round with a ring frame unless `options.frame` is false (an already-finished token). */
  uploadNpcImage: (id: string, kind: NpcImageKind, image: Blob, csrfToken?: string, options?: { frame?: boolean }) => Promise<NpcResult<NpcEnvelope>>;
  /** A character's portrait or token, sized as NPCs' are (tokens framed unless frame: false); returns its URL for the record's images. */
  uploadCharacterImage: (kind: NpcImageKind, image: Blob, csrfToken?: string, options?: { frame?: boolean }) => Promise<NpcResult<{ url: string }>>;
  deleteNpcImage: (id: string, kind: NpcImageKind, csrfToken?: string) => Promise<NpcResult<NpcEnvelope>>;
  /** Admin: queue an AI-generated image; `prompt` is the subject (see buildNpcImagePrompt). */
  generateNpcImage: (id: string, kind: NpcImageKind, prompt: string, csrfToken?: string) => Promise<NpcResult<{ job: NpcImageJob }>>;
  /**
   * Admin: queue the pictures an NPC is missing, drawn to match what it has (none: a portrait,
   * then a token from it; portrait only: a token from it; token only: a portrait from it).
   * `409 nothing_missing` when it has both. `prompt` is the subject (buildNpcImagePrompt).
   */
  generateMissingNpcImages: (id: string, prompt: string, csrfToken?: string) => Promise<NpcResult<{ jobs: NpcImageJob[] }>>;
  /** Admin: the latest generation job per image kind, and which faction notes the saved NPC gets. */
  getNpcImageJobs: (id: string) => Promise<NpcResult<{ jobs: Partial<Record<NpcImageKind, NpcImageJob>>; factionLook: string | null }>>;
  /** Admin: queue an AI stat-block request (drafts are saved private to you). */
  generateNpcs: (input: NpcGenerateInput, csrfToken?: string) => Promise<NpcResult<{ job: NpcGenerateJob }>>;
  /** A stat-block request you made: status, then the questions or the saved drafts. */
  getNpcGenerateJob: (id: string) => Promise<NpcResult<{ job: NpcGenerateJob }>>;
  /** Your lists by name (given an NPC id, { homebrew: id } or { official: key }, each says whether it holds it), and the public lists you follow. */
  /** `gm`: with the GM content of the places you follow. */
  listNpcLists: (contains?: string | { homebrew: string } | { official: string } | { gm: true }) => Promise<NpcResult<{ items: NpcList[]; following?: CommunityNpcList[] }>>;
  /** Public lists need a display name (`409 display_name_required`). */
  createNpcList: (fields: { name: string; description?: string | null; visibility?: NpcListVisibility }, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  updateNpcList: (id: string, fields: { name?: string; description?: string | null; visibility?: NpcListVisibility }, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  /** Deletes the list only; its NPCs stay. */
  deleteNpcList: (id: string, csrfToken?: string) => Promise<NpcResult<{ ok: boolean }>>;
  /** A private copy of your list or module (same members, the module now, copies of its files). Errors: quota_exceeded, hidden. */
  duplicateNpcList: (id: string, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  /** Adds any NPC you can see (yours, official, community). */
  addNpcToList: (listId: string, npcId: string, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  removeNpcFromList: (listId: string, npcId: string, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  /** Lists hold homebrew gear and feats too: any entry you can see. */
  addHomebrewToList: (listId: string, homebrewId: string, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  removeHomebrewFromList: (listId: string, homebrewId: string, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  /** And official rules entries, by key (officialKey). Errors: invalid_official_key, list_full. */
  addOfficialToList: (listId: string, key: string, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  removeOfficialFromList: (listId: string, key: string, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  /** Adds and removes many NPCs at once (up to 500 ids each); NPCs you can't see are skipped. */
  changeNpcListMembers: (
    listId: string,
    change: { add?: string[]; remove?: string[] },
    csrfToken?: string
  ) => Promise<NpcResult<{ list: NpcList; added: number; removed: number; skipped: string[] }>>;
  /** Sets your public display name (unique; `409 display_name_taken`). Sharing anything needs one. */
  setDisplayName: (displayName: string, csrfToken?: string) => Promise<NpcResult<{ displayName: string }>>;
  /** Public lists with at least one NPC others can see; `q` searches name, description and author. */
  /** Public lists; type: only modules, or only plain lists. */
  listCommunityLists: (options?: { q?: string; sort?: "popular" | "new"; type?: "module" | "place" | "list"; kind?: PlaceKind; length?: ModuleLength; ai?: "none"; mature?: "hide"; limit?: number; offset?: number }) => Promise<NpcResult<{ items: CommunityNpcList[] }>>;
  /** `gm`: a place with its GM content (places.ts); without it, `gmHidden` says some was left out. false: as players see it, for its author too. */
  getCommunityList: (id: string, options?: { gm?: boolean }) => Promise<NpcResult<{ list: CommunityNpcList }>>;
  /** Where a place is, and what's inside it. */
  getPlaceSurroundings: (id: string) => Promise<NpcResult<PlaceSurroundings>>;
  /** The places a module uses, then what those are inside; for a place, what it's inside. `gm`: with their GM content. */
  getSetting: (id: string, options?: { gm?: boolean }) => Promise<NpcResult<{ places: SettingPlace[]; /** Outer places left out, when there was too much for one answer. */ left?: number }>>;
  /** Follow a public list (not your own): its NPCs show in your bestiary as the author keeps them. */
  /** Follow (or switch the version of) a list; a module with versions: versionId, default the latest. stay: keep to it when a new one is out (default: for an older one). */
  followList: (id: string, csrfToken?: string, versionId?: string, stay?: boolean) => Promise<NpcResult<{ list: CommunityNpcList }>>;
  /** Who may open your module (admins only for now): locking it, or changing what's offered; opening it to everyone; letting someone in. */
  getModuleAccess: (id: string) => Promise<NpcResult<ModuleAccess>>;
  lockModule: (id: string, change: { offered?: boolean; sample?: string[]; price?: Price | null }, csrfToken?: string) => Promise<NpcResult<ModuleAccess>>;
  unlockModule: (id: string, csrfToken?: string) => Promise<NpcResult<ModuleAccess>>;
  giveModule: (id: string, to: { displayName: string } | { email: string }, csrfToken?: string) => Promise<NpcResult<ModuleAccess>>;
  takeModuleBack: (id: string, userId: string, csrfToken?: string) => Promise<NpcResult<ModuleAccess>>;
  /** Codes for your locked module; `made.codes` are the new ones. A new shared code replaces the last. */
  makeModuleCodes: (id: string, make: { kind: "single"; count: number; label?: string } | { kind: "shared"; label?: string }, csrfToken?: string) => Promise<NpcResult<ModuleAccess & { made: { batchId: string; codes: string[] } }>>;
  getModuleCodes: (id: string, batchId: string) => Promise<NpcResult<{ codes: ModuleCode[] }>>;
  /** The unused ones stop working. */
  cancelModuleCodes: (id: string, batchId: string, csrfToken?: string) => Promise<NpcResult<ModuleAccess>>;
  /** What you can buy, and what you have bought. */
  getShop: () => Promise<NpcResult<Shop>>;
  /** Start buying: `clientSecret` opens Stripe's form. An earlier try at the same thing is closed. */
  startPurchase: (what: ({ item: "module"; listId: string } | { item: "supporter" }) & { currency: Currency }, csrfToken?: string) => Promise<NpcResult<{ purchase: Purchase; clientSecret: string }>>;
  /** How one of yours stands (asked of Stripe while it's open). */
  getPurchase: (id: string) => Promise<NpcResult<{ purchase: Purchase }>>;
  /** All your money back for it, now (see refundUntil); it closes. note: what went wrong, if you want to say. */
  refundPurchase: (id: string, note: string, csrfToken?: string) => Promise<NpcResult<{ purchase: Purchase }>>;
  /** What a code opens; needs no account and spends nothing. */
  checkModuleCode: (code: string) => Promise<NpcResult<ModuleCodeCheck>>;
  redeemModuleCode: (code: string, csrfToken?: string) => Promise<NpcResult<ModuleCodeCheck>>;
  /** Module details on your list (null: a plain list again). */
  setListModule: (id: string, module: ModuleDetails | null, csrfToken?: string) => Promise<NpcResult<{ list: NpcList }>>;
  /** A module's uploaded files, your storage use and limits (owner; pdfMaxBytes: the largest PDF your
   * account may upload). Upload with uploadModuleFile (moduleFiles.ts). */
  listModuleFiles: (listId: string) => Promise<NpcResult<{ items: UploadedModuleFile[]; usedBytes: number; quotaBytes: number; pdfMaxBytes?: number }>>;
  startModuleFileUpload: (listId: string, file: { name: string; mime: string; bytes: number }, csrfToken?: string) => Promise<NpcResult<{ file: UploadedModuleFile; chunkSize: number }>>;
  putModuleFileChunk: (listId: string, fileId: string, offset: number, chunk: Blob, csrfToken?: string) => Promise<NpcResult<{ received: number }>>;
  completeModuleFileUpload: (listId: string, fileId: string, csrfToken?: string) => Promise<NpcResult<{ file: UploadedModuleFile }>>;
  /** Queue an AI battle map for a module (admins): squares across (5–60), the picture's shape. */
  startModuleMapJob: (listId: string, request: { description: string; title?: string; squares?: number; aspect?: ModuleMapAspect }, csrfToken?: string) => Promise<NpcResult<{ job: ModuleMapJob }>>;
  getModuleMapJob: (listId: string, jobId: string) => Promise<NpcResult<{ job: ModuleMapJob }>>;
  /** Your campaigns, as GM or player. */
  listCampaigns: () => Promise<NpcResult<{ items: CampaignSummary[] }>>;
  createCampaign: (fields: { name: string; description?: string | null }, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** A campaign you're in (players get the player's view). */
  getCampaign: (id: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** GM: rename, describe, or save the whole state; with revision, refused (409, error "campaign_changed") when someone saved meanwhile. */
  updateCampaign: (id: string, fields: { name?: string; description?: string | null; state?: CampaignState; revision?: number }, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** GM: a module's progress, merged on the server (safe from a VTT and the builder at once). */
  changeCampaignProgress: (id: string, change: CampaignProgressChange, csrfToken?: string) => Promise<NpcResult<{ module: CampaignModule; revision: number }>>;
  /** GM: a new invite code (the old one stops working), or null to turn invites off. */
  setCampaignInvite: (id: string, on: boolean, csrfToken?: string) => Promise<NpcResult<{ code: string | null }>>;
  /** What an invite code opens, and the seats someone could take (one the GM added for them). */
  previewCampaignJoin: (code: string) => Promise<NpcResult<CampaignJoinPreview>>;
  /** Join with the code, taking an open seat (seatId) or a new one. */
  joinCampaign: (code: string, csrfToken?: string, seatId?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** Player: play one of your own saved characters ({ characterId }, null: none), or a pregen ({ pregenId }: copied into your characters). */
  setCampaignCharacter: (id: string, pick: { characterId: string | null } | { pregenId: string }, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** GM: a seat for a player who doesn't sign in. */
  addCampaignSeat: (id: string, name: string, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** GM: rename a seat, link it to a VTT player (null unlinks), or give it a character (yours or the seat's player's; null: none). */
  updateCampaignSeat: (id: string, seatId: string, change: { name?: string; characterId?: string | null } & Partial<Record<CampaignVtt, CampaignVttLink | null>>, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** GM: remove a seat (a player with an account in it leaves the campaign). */
  removeCampaignSeat: (id: string, seatId: string, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** GM (the VTT): record something shown to players, for them to read again. */
  addCampaignShown: (id: string, item: Omit<CampaignShown, "id" | "at">, csrfToken?: string) => Promise<NpcResult<{ item: CampaignShown }>>;
  removeCampaignShown: (id: string, itemId: string, csrfToken?: string) => Promise<NpcResult<{ ok: true }>>;
  /** GM removes a player; a player passes their own id to leave. */
  removeCampaignMember: (id: string, userId: string, csrfToken?: string) => Promise<NpcResult<{ ok: true }>>;
  deleteCampaign: (id: string, csrfToken?: string) => Promise<NpcResult<{ ok: true }>>;
  /** Owner: make a member a co-GM ("gm"; their seat opens up) or a player again ("player"; they get a new seat). */
  setCampaignMemberRole: (id: string, userId: string, role: "gm" | "player", csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** Owner: hand the campaign to a co-GM (you stay on as a co-GM). */
  transferCampaign: (id: string, userId: string, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** Any member: change the party's stash, credits or ship (merged on the server). "take" answers with the items taken. */
  changeCampaignParty: (id: string, change: CampaignPartyChange, csrfToken?: string) => Promise<NpcResult<{ party: CampaignParty; taken?: CampaignPartyItem[] }>>;
  /** GM: open or close downtime, set its note, or clear the answered actions. */
  setCampaignDowntime: (id: string, change: { open?: boolean; visibility?: "private" | "table"; note?: string | null; clearDone?: boolean }, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** A player (while downtime is open) for their seat; the GM for any seat. */
  addCampaignDowntimeAction: (id: string, action: { text: string; seatId?: string }, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** A player: their own unanswered action's text; the GM: anything (result, done, resultShown). */
  updateCampaignDowntimeAction: (id: string, actionId: string, change: Partial<Pick<CampaignDowntimeAction, "text" | "result" | "done" | "resultShown">>, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  removeCampaignDowntimeAction: (id: string, actionId: string, csrfToken?: string) => Promise<NpcResult<{ campaign: Campaign }>>;
  /** Your journal entries, and the ones others shared with the table. */
  listCampaignJournal: (id: string) => Promise<NpcResult<{ items: CampaignJournalEntry[] }>>;
  addCampaignJournal: (id: string, entry: { title: string; text: string; shared: boolean }, csrfToken?: string) => Promise<NpcResult<{ entry: CampaignJournalEntry }>>;
  updateCampaignJournal: (id: string, entryId: string, change: Partial<{ title: string; text: string; shared: boolean }>, csrfToken?: string) => Promise<NpcResult<{ entry: CampaignJournalEntry }>>;
  /** Yours, or (a GM) one shared with the table. */
  removeCampaignJournal: (id: string, entryId: string, csrfToken?: string) => Promise<NpcResult<{ ok: true }>>;
  /** The Transcribinator's session recaps for the campaign (any member). */
  getCampaignRecaps: (id: string) => Promise<NpcResult<CampaignRecaps>>;
  /** GM: which Transcribinator campaign is linked, and the ones they could link. */
  getCampaignTranscribinator: (id: string) => Promise<NpcResult<CampaignTranscribinator>>;
  /** GM: link one of their Transcribinator campaigns (null unlinks). */
  setCampaignTranscribinator: (id: string, campaignId: string | null, csrfToken?: string) => Promise<NpcResult<{ linked: CampaignTranscribinator["linked"] }>>;
  /** A signed link to one of a module's files, for anyone who may have it; lasting (pictures only) never expires. */
  getModuleFileLink: (listId: string, fileId: string, options?: { lasting?: boolean }) => Promise<NpcResult<{ url: string; expiresAt: string | null }>>;
  /** Publish a version of your module. skipped: members left out (private). */
  publishModuleVersion: (id: string, fields: { label?: string; changelog?: string }, csrfToken?: string) => Promise<NpcResult<{ version: ModuleVersion; skipped: number }>>;
  /** Relabel or reword one of your module's versions; the versions after. */
  updateModuleVersion: (id: string, versionId: string, fields: { label?: string; changelog?: string | null }, csrfToken?: string) => Promise<NpcResult<{ items: ModuleVersion[] }>>;
  /** Withdraw one of your module's versions (not the only one): its followers move to the latest. */
  withdrawModuleVersion: (id: string, versionId: string, csrfToken?: string) => Promise<NpcResult<{ items: ModuleVersion[] }>>;
  /** A module's versions, and the one you see. */
  getModuleVersions: (id: string) => Promise<NpcResult<{ items: ModuleVersion[]; current: string | null }>>;
  /** What changed between two versions (to: default the latest). */
  getModuleChanges: (id: string, from: string, to?: string, options?: { gm?: boolean }) => Promise<NpcResult<ModuleChanges>>;
  /** Your module's unpublished changes: what a version published now would change since the latest (owner). */
  getUnpublishedModuleChanges: (id: string) => Promise<NpcResult<UnpublishedModuleChanges>>;
  /** You've read what's new in a list you follow (its `updated`), up to that version. */
  markListSeen: (id: string, csrfToken?: string, versionId?: string) => Promise<NpcResult<{ list: CommunityNpcList }>>;
  unfollowList: (id: string, csrfToken?: string) => Promise<NpcResult<{ list: CommunityNpcList }>>;
  /**
   * Homebrew gear. scope: "default" (official + mine), "mine", "public" (the community's), "official",
   * or "lists" (in your own and followed lists; items carry `lists`). `list`: one list's entries.
   * Sharing (visibility "public") needs a display name: error display_name_required.
   */
  listHomebrew: (options?: { scope?: "default" | "mine" | "public" | "official" | "lists"; list?: string; kind?: HomebrewKind; q?: string; sort?: "name" | "new" | "popular"; limit?: number; offset?: number; /** With modules-only entries of others' modules (scope lists, list); without it, gmHidden says how many were left out. */ gm?: boolean }) => Promise<NpcResult<{ items: HomebrewItem[]; gmHidden?: number }>>;
  getHomebrew: (id: string) => Promise<NpcResult<{ item: HomebrewItem }>>;
  createHomebrew: (input: HomebrewInput, csrfToken?: string) => Promise<NpcResult<{ item: HomebrewItem }>>;
  updateHomebrew: (id: string, input: HomebrewInput, csrfToken?: string) => Promise<NpcResult<{ item: HomebrewItem }>>;
  deleteHomebrew: (id: string, csrfToken?: string) => Promise<NpcResult<{ ok: boolean }>>;
  /** A private copy of a public (or official) entry, yours to change. */
  /** options.list: copy the entry as that module version has it (a list you follow). */
  copyHomebrew: (id: string, csrfToken?: string, options?: { list?: string }) => Promise<NpcResult<{ item: HomebrewItem }>>;
  /** Upload a picture for a homebrew entry (a handout): returns its URL for the entry's image field. */
  uploadHomebrewMedia: (image: Blob, csrfToken?: string) => Promise<NpcResult<{ url: string }>>;
  /** The same, for a picture the API downloads itself: only from Owlbear Rodeo's image CDN (a handout picked from the Owlbear library). */
  importHomebrewMedia: (url: string, csrfToken?: string) => Promise<NpcResult<{ url: string }>>;
  /** Report a shared entry to the moderators (again: updates your report). Needs a session. */
  reportContent: (input: { type: ReportType; id: string; reason: ReportReason; note?: string }, csrfToken?: string) => Promise<NpcResult<{ ok: boolean }>>;
  /** Admin: reported entries, newest first (open, or closed with their resolutions); openCount = entries waiting. */
  /** emails/emailOpenCount: reports emailed to reports@ (absent from older APIs). */
  listReports: (options?: { status?: "open" | "closed"; limit?: number; offset?: number }) => Promise<NpcResult<{ items: ModerationEntry[]; openCount: number; emails?: ReportEmail[]; emailOpenCount?: number }>>;
  /** Admin: ask the AI to look at an entry or emailed report again. */
  reviewReport: (input: { type: ReportType | "email"; id: string }, csrfToken?: string) => Promise<NpcResult<{ review: ModerationReview | null }>>;
  /** Admin: close an emailed report. */
  resolveReportEmail: (input: { id: string; action: "handled" | "dismissed" }, csrfToken?: string) => Promise<NpcResult<{ ok: boolean }>>;
  /** Admin: accounts suspended now. */
  listSuspendedUsers: () => Promise<NpcResult<{ users: SuspendedUser[] }>>;
  /** Admin: suspend an account for 1-365 days, or close it to sharing (days null); hideShared also hides what it shares now. */
  suspendUser: (input: { userId: string; days: number | null; reason?: string; hideShared?: boolean }, csrfToken?: string) => Promise<NpcResult<{ user: SuspendedUser; hidden: number }>>;
  /** Admin: lift a suspension. */
  unsuspendUser: (userId: string, csrfToken?: string) => Promise<NpcResult<{ user: SuspendedUser }>>;
  /** Admin: act on an entry (reported or not); closes its open reports. */
  resolveReport: (input: { type: ReportType; id: string; action: ModerationAction }, csrfToken?: string) => Promise<NpcResult<{ type: ReportType; id: string; target: ModerationTarget | null }>>;
  /** Your connections (integration tokens), newest first; the tokens themselves are never listed. */
  listIntegrationTokens: () => Promise<NpcResult<{ items: IntegrationToken[] }>>;
  /** Creates a connection; `token` is returned only this once. use "codes": a shop's, which can only make codes for your modules. */
  createIntegrationToken: (name: string, csrfToken?: string, use?: "codes") => Promise<NpcResult<{ token: string; item: IntegrationToken }>>;
  /** Revokes a connection at once. */
  revokeIntegrationToken: (id: string, csrfToken?: string) => Promise<NpcResult<{ ok: boolean }>>;
  /** Admin: the house art style, setting primer and faction notes put in front of every generated image. */
  getNpcImageStyle: () => Promise<NpcResult<NpcImageStyle>>;
  /** Admin: change any of them. */
  setNpcImageStyle: (update: NpcImageStyleUpdate, csrfToken?: string) => Promise<NpcResult<NpcImageStyle>>;
};

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function parseStatusFromError(err: unknown): number | null {
  const message = String((err as any)?.message ?? "");
  const match = message.match(/\)\s(\d{3})\s*:/);
  if (!match) return null;
  const status = Number.parseInt(match[1], 10);
  return Number.isFinite(status) ? status : null;
}

export function toPlatformClientHttpError(err: unknown): PlatformClientHttpError {
  const wrapped = new Error(
    String((err as any)?.message ?? "Platform client request failed")
  ) as PlatformClientHttpError;
  wrapped.status = parseStatusFromError(err) ?? undefined;
  return wrapped;
}

function toRulesApiBase(base: string): string {
  if (base.includes("/rules-api/latest")) return trimTrailingSlash(base);
  if (base.endsWith("/latest")) return `${trimTrailingSlash(base.slice(0, -"/latest".length))}/rules-api/latest`;
  return `${trimTrailingSlash(base)}/rules-api/latest`;
}

export function resolveRulesAssetUrl(path: string, rulesApiBase: string = RULES_API_BASE): string {
  return buildUrl(toRulesApiBase(rulesApiBase), path);
}

function toCalcApiBase(base: string): string {
  if (base.includes("/rules-api/calc")) return trimTrailingSlash(base);
  if (base.endsWith("/calc")) return `${trimTrailingSlash(base.slice(0, -"/calc".length))}/rules-api/calc`;
  return `${trimTrailingSlash(base)}/rules-api/calc`;
}

function toCharacterApiBase(base: string): string {
  if (base.includes("/character-api")) return trimTrailingSlash(base);
  return `${trimTrailingSlash(base)}/character-api`;
}

function buildUrl(base: string, path: string): string {
  if (!path) return base;
  return `${trimTrailingSlash(base)}/${path.replace(/^\/+/, "")}`;
}

async function readErrorText(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return "";
  }
}

/** What the API said went wrong in words, when it did (`message`, or in `details`). */
function apiMessage(payload: unknown): string | undefined {
  const { message, details } = (payload ?? {}) as { message?: unknown; details?: { message?: unknown } };
  return [message, details?.message].find((said): said is string => typeof said === "string");
}

/** What the API said in words about a call that threw (undefined: nothing, or it wasn't reached). */
export function platformErrorMessage(err: unknown): string | undefined {
  return (err as { apiMessage?: string } | null)?.apiMessage;
}

async function readJsonSafe<T>(res: Response): Promise<T | {}> {
  try {
    return (await res.json()) as T;
  } catch {
    return {};
  }
}

export function createPlatformClient(options: PlatformClientOptions = {}): PlatformClient {
  const rawFetch = options.fetchImpl ?? fetch;
  if (!rawFetch) {
    throw new Error("No fetch implementation available for platform client");
  }

  const rulesApiBase = toRulesApiBase(options.rulesApiBase ?? RULES_API_BASE);
  const calcApiBase = toCalcApiBase(options.calcApiBase ?? CALC_API_BASE);
  const characterApiBase = toCharacterApiBase(
    options.characterApiBase ?? CHARACTER_API_BASE
  );
  // The session link's token goes to the character API only.
  const sessionToken = options.sessionToken;
  const fetchImpl: typeof fetch = sessionToken
    ? (input, init = {}) => {
        const token = sessionToken();
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (!token || !url.startsWith(trimTrailingSlash(characterApiBase))) return rawFetch(input, init);
        const headers = new Headers(init.headers);
        headers.set("X-WS-Session", token);
        return rawFetch(input, { ...init, headers });
      }
    : rawFetch;

  const baseHeaders: Record<string, string> = {
    ...(options.defaultHeaders ?? {}),
  };

  if (options.auth?.bearerToken) {
    baseHeaders.Authorization = `Bearer ${options.auth.bearerToken}`;
  }
  if (options.auth?.apiKey) {
    baseHeaders["X-API-Key"] = options.auth.apiKey;
  }

  const defaultCredentials = options.credentials ?? "include";
  const requestCredentials = {
    rules: options.requestCredentials?.rules ?? "omit",
    calc: options.requestCredentials?.calc ?? "omit",
    character: options.requestCredentials?.character ?? defaultCredentials,
  };

  async function requestJson<T>(
    method: string,
    url: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
    credentials?: RequestCredentials
  ): Promise<T> {
    const headers: Record<string, string> = {
      ...baseHeaders,
      ...(extraHeaders ?? {}),
    };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetchImpl(url, {
      method,
      headers,
      credentials: credentials ?? defaultCredentials,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await readErrorText(res);
      let payload: unknown;
      try {
        payload = JSON.parse(text);
      } catch {
        // Not the API's own answer.
      }
      throw Object.assign(
        new Error(`Platform client request failed (${method} ${url}) ${res.status}: ${text || res.statusText}`),
        { apiMessage: apiMessage(payload) }
      );
    }

    if (res.status === 204) {
      return {} as T;
    }

    return (await res.json()) as T;
  }

  async function requestJsonAllowError<T>(
    method: string,
    url: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
    credentials?: RequestCredentials
  ): Promise<{ ok: boolean; status: number; payload: T | {} }> {
    const headers: Record<string, string> = {
      ...baseHeaders,
      ...(extraHeaders ?? {}),
    };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetchImpl(url, {
      method,
      headers,
      credentials: credentials ?? defaultCredentials,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    return {
      ok: res.ok,
      status: res.status,
      payload: await readJsonSafe<T>(res),
    };
  }

  async function npcRequest<T>(
    method: string,
    path: string,
    init: { json?: unknown; body?: Blob; csrfToken?: string; headers?: Record<string, string> } = {}
  ): Promise<NpcResult<T>> {
    const headers: Record<string, string> = { ...baseHeaders, ...(init.headers ?? {}) };
    if (init.csrfToken) headers["X-CSRF-Token"] = init.csrfToken;
    let body: BodyInit | undefined;
    if (init.json !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(init.json);
    } else if (init.body !== undefined) {
      headers["Content-Type"] = init.body.type || "application/octet-stream";
      body = init.body;
    }
    let res: Response;
    try {
      res = await fetchImpl(buildUrl(characterApiBase, path), {
        method,
        headers,
        credentials: requestCredentials.character,
        body,
      });
    } catch {
      // Offline, or the server couldn't be reached: a result like any other failure.
      return { ok: false, status: 0, error: "network", message: "Couldn't reach Whisperspace. Check your connection and try again." };
    }
    const payload = (await readJsonSafe<any>(res)) as any;
    if (res.ok) return { ok: true, data: payload as T };
    return {
      ok: false,
      status: res.status,
      error: typeof payload?.error === "string" ? payload.error : res.statusText || "request_failed",
      message: apiMessage(payload),
      details: payload?.details,
      current: payload?.details?.current ?? payload?.current,
    };
  }

  function npcPath(id: string, suffix = ""): string {
    return `npcs/${encodeURIComponent(id)}${suffix}`;
  }

  function npcWritePath(path: string, visibility?: NpcVisibility): string {
    return visibility ? `${path}?visibility=${visibility}` : path;
  }

  function withVisibility(path: string, visibility?: "public" | "private"): string {
    if (!visibility) return path;
    const sep = path.includes("?") ? "&" : "?";
    return `${path}${sep}visibility=${visibility}`;
  }

  function obrInstancePath(characterInstanceId: string, roomId: string): string {
    const encodedId = encodeURIComponent(characterInstanceId);
    const encodedRoomId = encodeURIComponent(roomId);
    return `obr-instance/${encodedId}?roomId=${encodedRoomId}`;
  }

  function obrRoomBackupsPath(roomId: string): string {
    return `obr-room-backups?roomId=${encodeURIComponent(roomId)}`;
  }

  function obrRoomBackupsLatestPath(roomId: string): string {
    return `obr-room-backups/latest?roomId=${encodeURIComponent(roomId)}`;
  }

  function withRoomCapability(capability: string): Record<string, string> | undefined {
    const normalized = String(capability ?? "").trim();
    if (!normalized) return undefined;
    return { "X-WS-OBR-Room-Capability": normalized };
  }

  return {
    getRulesMeta: () =>
      requestJson("GET", buildUrl(rulesApiBase, "meta.json"), undefined, undefined, requestCredentials.rules),
    getRulesJson: () =>
      requestJson("GET", buildUrl(rulesApiBase, "rules.json"), undefined, undefined, requestCredentials.rules),
    getRulesAsset: <T>(path: string) =>
      requestJson("GET", buildUrl(rulesApiBase, path), undefined, undefined, requestCredentials.rules),
    getCalcSchemasIndex: () =>
      requestJson("GET", buildUrl(calcApiBase, "schemas/index.json"), undefined, undefined, requestCredentials.calc),
    calcPost: <T>(path: string, payload: unknown) =>
      requestJson<T>("POST", buildUrl(calcApiBase, path), payload ?? {}, undefined, requestCredentials.calc),
    getCharacterSchema: () =>
      requestJson("GET", buildUrl(characterApiBase, "schema.json"), undefined, undefined, requestCredentials.character),
    getAuthSession: () =>
      requestJson("GET", buildUrl(characterApiBase, "auth/session"), undefined, undefined, requestCredentials.character),
    getAuthCsrf: () =>
      requestJson("GET", buildUrl(characterApiBase, "auth/csrf"), undefined, undefined, requestCredentials.character),
    login: async (email: string, password: string) => {
      const result = await requestJsonAllowError<CharacterAuthResult>(
        "POST",
        buildUrl(characterApiBase, "auth/login"),
        { email, password }
      );
      return result.payload as CharacterAuthResult;
    },
    signup: async (email: string, password: string) => {
      const result = await requestJsonAllowError<CharacterAuthResult>(
        "POST",
        buildUrl(characterApiBase, "auth/signup"),
        { email, password }
      );
      return result.payload as CharacterAuthResult;
    },
    startSessionLink: (opts) => requestJson("POST", buildUrl(characterApiBase, "auth/link/start"), opts?.app ? { app: opts.app } : {}, undefined, requestCredentials.character),
    checkSessionLink: async (code, csrfToken) => {
      const result = await requestJsonAllowError<{ origin?: string | null; app?: SessionLinkApp; error?: string; message?: string }>(
        "POST",
        buildUrl(characterApiBase, "auth/link/check"),
        { code },
        csrfToken ? { "X-CSRF-Token": csrfToken } : undefined
      );
      const payload = (result.payload ?? {}) as { origin?: string | null; app?: SessionLinkApp; error?: string; message?: string };
      if (result.ok) return { ok: true, origin: payload.origin ?? null, app: payload.app ?? "other" };
      return { ok: false, status: result.status, error: payload.error, message: payload.message };
    },
    approveSessionLink: async (code, csrfToken) => {
      const result = await requestJsonAllowError<{ error?: string; message?: string }>(
        "POST",
        buildUrl(characterApiBase, "auth/link/approve"),
        { code },
        csrfToken ? { "X-CSRF-Token": csrfToken } : undefined
      );
      const payload = result.payload as { error?: string; message?: string };
      return { ok: result.ok, status: result.status, error: payload.error, message: payload.message };
    },
    pollSessionLink: async (pollToken) => {
      const result = await requestJsonAllowError<SessionLinkPoll>("POST", buildUrl(characterApiBase, "auth/link/poll"), { pollToken });
      if (result.ok) return result.payload as SessionLinkPoll;
      return { status: result.status === 410 ? "expired" : "gone" };
    },
    logout: async (csrfToken?: string) => {
      const result = await requestJsonAllowError(
        "POST",
        buildUrl(characterApiBase, "auth/logout"),
        {},
        csrfToken ? { "X-CSRF-Token": csrfToken } : undefined
      );
      return { ok: result.ok };
    },
    requestPasswordReset: async (email: string) => {
      const result = await requestJsonAllowError<CharacterPasswordActionResult>(
        "POST",
        buildUrl(characterApiBase, "auth/password/request"),
        { email }
      );
      return result.payload as CharacterPasswordActionResult;
    },
    resetPassword: async (token: string, newPassword: string) => {
      const result = await requestJsonAllowError<CharacterPasswordActionResult>(
        "POST",
        buildUrl(characterApiBase, "auth/password/reset"),
        { token, newPassword }
      );
      return result.payload as CharacterPasswordActionResult;
    },
    verifyEmail: async (token: string) => {
      const result = await requestJsonAllowError<CharacterPasswordActionResult>("POST", buildUrl(characterApiBase, "auth/email/verify"), { token });
      return result.payload as CharacterPasswordActionResult;
    },
    resendEmailConfirmation: async (csrfToken?: string) => {
      const result = await requestJsonAllowError<CharacterPasswordActionResult>(
        "POST",
        buildUrl(characterApiBase, "auth/email/resend"),
        undefined,
        csrfToken ? { "X-CSRF-Token": csrfToken } : undefined
      );
      return result.payload as CharacterPasswordActionResult;
    },
    changePassword: (input, csrfToken) => npcRequest("POST", "auth/password/change", { json: input, csrfToken }),
    changeEmail: (input, csrfToken) => npcRequest("POST", "auth/email/change", { json: input, csrfToken }),
    deleteAccount: (input, csrfToken) => npcRequest("DELETE", "auth/account", { json: input, csrfToken }),
    getAccountPreferences: () => npcRequest("GET", "account/preferences"),
    updateAccountPreferences: (changes, csrfToken) => npcRequest("PATCH", "account/preferences", { json: { preferences: changes }, csrfToken }),
    listAdminCharacters: (options = {}) => {
      const query = new URLSearchParams();
      if (options.q) query.set("q", options.q);
      if (options.limit !== undefined) query.set("limit", String(options.limit));
      if (options.offset !== undefined) query.set("offset", String(options.offset));
      const qs = query.toString();
      return requestJson("GET", buildUrl(characterApiBase, `admin/characters${qs ? `?${qs}` : ""}`));
    },
    listCharacters: () => requestJson("GET", buildUrl(characterApiBase, "characters")),
    getCharacter: (id: string) =>
      requestJson("GET", buildUrl(characterApiBase, `characters/${encodeURIComponent(id)}`)),
    createCharacter: (
      record: CharacterRecordV1,
      options?: CharacterUpsertOptions
    ) => {
      const path = withVisibility("characters", options?.visibility);
      const headers = options?.csrfToken
        ? { "X-CSRF-Token": options.csrfToken }
        : undefined;
      return requestJson("POST", buildUrl(characterApiBase, path), record, headers);
    },
    updateCharacter: (
      id: string,
      record: CharacterRecordV1,
      options?: CharacterUpsertOptions
    ) => {
      const path = withVisibility(
        `characters/${encodeURIComponent(id)}`,
        options?.visibility
      );
      const headers: Record<string, string> = {};
      if (options?.csrfToken) headers["X-CSRF-Token"] = options.csrfToken;
      if (options?.ifUnmodifiedSince) {
        headers["If-Unmodified-Since"] = options.ifUnmodifiedSince;
      }
      return requestJson(
        "PUT",
        buildUrl(characterApiBase, path),
        record,
        Object.keys(headers).length ? headers : undefined
      );
    },
    saveCharacter: async (
      id: string,
      record: CharacterRecordV1,
      options?: CharacterSaveOptions
    ) => {
      const isCreate = options?.create === true;
      const createPath = withVisibility("characters", options?.visibility);
      const updateBase = withVisibility(`characters/${encodeURIComponent(id)}`, options?.visibility);
      const updatePath = options?.force ? `${updateBase}${updateBase.includes("?") ? "&" : "?"}force=1` : updateBase;
      const createHeaders = options?.csrfToken
        ? { "X-CSRF-Token": options.csrfToken }
        : undefined;
      const updateHeaders: Record<string, string> = {};
      if (options?.csrfToken) updateHeaders["X-CSRF-Token"] = options.csrfToken;
      if (options?.ifUnmodifiedSince && !options.force) {
        updateHeaders["If-Unmodified-Since"] = options.ifUnmodifiedSince;
      }

      let result = await requestJsonAllowError<{ error?: string; details?: unknown; current?: CharacterRecordV1 }>(
        isCreate ? "POST" : "PUT",
        buildUrl(characterApiBase, isCreate ? createPath : updatePath),
        record,
        isCreate || Object.keys(updateHeaders).length === 0 ? createHeaders : updateHeaders
      );

      if (result.status === 404 && !isCreate && options?.fallbackToCreate) {
        result = await requestJsonAllowError<{ error?: string; details?: unknown; current?: CharacterRecordV1 }>(
          "POST",
          buildUrl(characterApiBase, createPath),
          record,
          createHeaders
        );
      }

      if (!result.ok) {
        const payload = result.payload as { error?: string; details?: { current?: CharacterRecordV1 }; current?: CharacterRecordV1 };
        const error = typeof payload.error === "string" ? payload.error : result.status === 409 ? "conflict" : "save_failed";
        return {
          ok: false,
          error,
          status: result.status,
          details: payload.details,
          // The API sends the server copy in details.current; older builds sent it at the top level.
          conflict: result.status === 409 ? payload.details?.current ?? payload.current : undefined,
        };
      }

      return {
        ok: true,
        record: result.payload as CharacterRecordV1,
        created: isCreate || result.status === 201,
      };
    },
    deleteCharacter: (id: string, csrfToken?: string) =>
      requestJson(
        "DELETE",
        buildUrl(characterApiBase, `characters/${encodeURIComponent(id)}`),
        undefined,
        csrfToken ? { "X-CSRF-Token": csrfToken } : undefined
      ),
    authObrGuest: (roomId: string) =>
      requestJson("POST", buildUrl(characterApiBase, "auth/obr-guest"), {
        roomId,
      }),
    issueObrRoomCapability: (roomId: string, csrfToken?: string) =>
      requestJson(
        "POST",
        buildUrl(characterApiBase, "auth/obr-room-capability"),
        { roomId },
        csrfToken ? { "X-CSRF-Token": csrfToken } : undefined
      ),
    getObrInstance: (characterInstanceId: string, roomId: string) =>
      requestJson(
        "GET",
        buildUrl(characterApiBase, obrInstancePath(characterInstanceId, roomId))
      ),
    getObrInstanceWithCapability: (
      characterInstanceId: string,
      roomId: string,
      capability: string
    ) =>
      requestJson(
        "GET",
        buildUrl(characterApiBase, obrInstancePath(characterInstanceId, roomId)),
        undefined,
        withRoomCapability(capability)
      ),
    upsertObrInstance: (
      characterInstanceId: string,
      roomId: string,
      sheet: unknown,
      options?: ObrInstanceUpsertOptions
    ) =>
      requestJson(
        "PUT",
        buildUrl(characterApiBase, obrInstancePath(characterInstanceId, roomId)),
        { sheet },
        options?.writeKey ? { "X-WS-OBR-Write-Key": options.writeKey } : undefined
      ),
    upsertObrInstanceWithCapability: (
      characterInstanceId: string,
      roomId: string,
      sheet: unknown,
      capability: string
    ) =>
      requestJson(
        "PUT",
        buildUrl(characterApiBase, obrInstancePath(characterInstanceId, roomId)),
        { sheet },
        withRoomCapability(capability)
      ),
    listObrRoomBackups: (roomId: string, capability: string) =>
      requestJson(
        "GET",
        buildUrl(characterApiBase, obrRoomBackupsPath(roomId)),
        undefined,
        withRoomCapability(capability)
      ),
    getLatestObrRoomBackup: (roomId: string, capability: string) =>
      requestJson(
        "GET",
        buildUrl(characterApiBase, obrRoomBackupsLatestPath(roomId)),
        undefined,
        withRoomCapability(capability)
      ),
    saveObrRoomBackup: (
      roomId: string,
      snapshot: ObrRoomBackupSnapshot,
      source: ObrRoomBackupSource,
      capability: string,
      csrfToken?: string
    ) =>
      requestJson(
        "POST",
        buildUrl(characterApiBase, obrRoomBackupsPath(roomId)),
        { source, snapshot },
        {
          ...(withRoomCapability(capability) ?? {}),
          ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        }
      ),
    listNpcs: (scope = "default", options = {}) =>
      npcRequest("GET", options.list ? `npcs?list=${encodeURIComponent(options.list)}${options.gm ? "&gm=1" : ""}` : `npcs?scope=${scope}`),
    getNpc: (id, options = {}) => npcRequest("GET", npcPath(id, options.list ? `?list=${encodeURIComponent(options.list)}` : "")),
    createNpc: (record, options = {}) =>
      npcRequest("POST", npcWritePath("npcs", options.visibility), { json: record, csrfToken: options.csrfToken }),
    updateNpc: (id, record, options = {}) =>
      npcRequest("PUT", npcWritePath(npcPath(id), options.visibility), {
        json: record,
        csrfToken: options.csrfToken,
        headers: options.ifUnmodifiedSince ? { "If-Unmodified-Since": options.ifUnmodifiedSince } : undefined,
      }),
    deleteNpc: (id, csrfToken) => npcRequest("DELETE", npcPath(id), { csrfToken }),
    copyNpc: (id, csrfToken, options = {}) => npcRequest("POST", npcPath(id, `/copy${options.list ? `?list=${encodeURIComponent(options.list)}` : ""}`), { csrfToken }),
    uploadNpcImage: (id, kind, image, csrfToken, options = {}) =>
      npcRequest("POST", npcPath(id, `/images/${kind}${options.frame === false ? "?frame=0" : ""}`), { body: image, csrfToken }),
    deleteNpcImage: (id, kind, csrfToken) => npcRequest("DELETE", npcPath(id, `/images/${kind}`), { csrfToken }),
    uploadCharacterImage: (kind, image, csrfToken, options = {}) =>
      npcRequest("POST", `characters/media?kind=${kind}${options.frame === false ? "&frame=0" : ""}`, { body: image, csrfToken }),
    generateNpcImage: (id, kind, prompt, csrfToken) =>
      npcRequest("POST", npcPath(id, `/images/${kind}/generate`), { json: { prompt }, csrfToken }),
    getNpcImageJobs: (id) => npcRequest("GET", npcPath(id, "/image-jobs")),
    generateNpcs: (input, csrfToken) => npcRequest("POST", "npcs/generate", { json: { input }, csrfToken }),
    getNpcGenerateJob: (id) => npcRequest("GET", `npc-generate-jobs/${encodeURIComponent(id)}`),
    listNpcLists: (contains) =>
      npcRequest(
        "GET",
        typeof contains === "string"
          ? `npc-lists?npc=${encodeURIComponent(contains)}`
          : contains && "homebrew" in contains
            ? `npc-lists?homebrew=${encodeURIComponent(contains.homebrew)}`
            : contains && "official" in contains
              ? `npc-lists?official=${encodeURIComponent(contains.official)}`
              : contains
                ? "npc-lists?gm=1"
                : "npc-lists"
      ),
    createNpcList: (fields, csrfToken) => npcRequest("POST", "npc-lists", { json: fields, csrfToken }),
    updateNpcList: (id, fields, csrfToken) => npcRequest("PUT", `npc-lists/${encodeURIComponent(id)}`, { json: fields, csrfToken }),
    deleteNpcList: (id, csrfToken) => npcRequest("DELETE", `npc-lists/${encodeURIComponent(id)}`, { csrfToken }),
    duplicateNpcList: (id, csrfToken) => npcRequest("POST", `npc-lists/${encodeURIComponent(id)}/duplicate`, { csrfToken }),
    addNpcToList: (listId, npcId, csrfToken) =>
      npcRequest("PUT", `npc-lists/${encodeURIComponent(listId)}/npcs/${encodeURIComponent(npcId)}`, { csrfToken }),
    removeNpcFromList: (listId, npcId, csrfToken) =>
      npcRequest("DELETE", `npc-lists/${encodeURIComponent(listId)}/npcs/${encodeURIComponent(npcId)}`, { csrfToken }),
    addHomebrewToList: (listId, homebrewId, csrfToken) =>
      npcRequest("PUT", `npc-lists/${encodeURIComponent(listId)}/homebrew/${encodeURIComponent(homebrewId)}`, { csrfToken }),
    removeHomebrewFromList: (listId, homebrewId, csrfToken) =>
      npcRequest("DELETE", `npc-lists/${encodeURIComponent(listId)}/homebrew/${encodeURIComponent(homebrewId)}`, { csrfToken }),
    addOfficialToList: (listId, key, csrfToken) =>
      npcRequest("PUT", `npc-lists/${encodeURIComponent(listId)}/official/${encodeURIComponent(key)}`, { csrfToken }),
    removeOfficialFromList: (listId, key, csrfToken) =>
      npcRequest("DELETE", `npc-lists/${encodeURIComponent(listId)}/official/${encodeURIComponent(key)}`, { csrfToken }),
    changeNpcListMembers: (listId, change, csrfToken) =>
      npcRequest("POST", `npc-lists/${encodeURIComponent(listId)}/npcs`, { json: change, csrfToken }),
    setDisplayName: (displayName, csrfToken) => npcRequest("PUT", "account/display-name", { json: { displayName }, csrfToken }),
    listCommunityLists: (options = {}) => {
      const query = new URLSearchParams();
      if (options.q) query.set("q", options.q);
      if (options.sort) query.set("sort", options.sort);
      if (options.type) query.set("type", options.type);
      if (options.kind) query.set("kind", options.kind);
      if (options.length) query.set("length", options.length);
      if (options.ai) query.set("ai", options.ai);
      if (options.mature) query.set("mature", options.mature);
      if (options.limit != null) query.set("limit", String(options.limit));
      if (options.offset != null) query.set("offset", String(options.offset));
      const qs = query.toString();
      return npcRequest("GET", `community/lists${qs ? `?${qs}` : ""}`);
    },
    getCommunityList: (id, options) => npcRequest("GET", `community/lists/${encodeURIComponent(id)}${options?.gm === undefined ? "" : `?gm=${options.gm ? 1 : 0}`}`),
    getPlaceSurroundings: (id) => npcRequest("GET", `community/lists/${encodeURIComponent(id)}/place`),
    getSetting: (id, options) => npcRequest("GET", `community/lists/${encodeURIComponent(id)}/setting${options?.gm === undefined ? "" : `?gm=${options.gm ? 1 : 0}`}`),
    followList: (id, csrfToken, versionId, stay) => npcRequest("PUT", `community/lists/${encodeURIComponent(id)}/follow`, { json: { ...(versionId ? { versionId } : {}), ...(stay === undefined ? {} : { stay }) }, csrfToken }),
    markListSeen: (id, csrfToken, versionId) => npcRequest("PUT", `community/lists/${encodeURIComponent(id)}/seen`, { json: versionId ? { versionId } : {}, csrfToken }),
    getModuleAccess: (id) => npcRequest("GET", `npc-lists/${encodeURIComponent(id)}/product`),
    lockModule: (id, change, csrfToken) => npcRequest("PUT", `npc-lists/${encodeURIComponent(id)}/product`, { json: change, csrfToken }),
    unlockModule: (id, csrfToken) => npcRequest("DELETE", `npc-lists/${encodeURIComponent(id)}/product`, { csrfToken }),
    giveModule: (id, to, csrfToken) => npcRequest("POST", `npc-lists/${encodeURIComponent(id)}/holders`, { json: to, csrfToken }),
    takeModuleBack: (id, userId, csrfToken) => npcRequest("DELETE", `npc-lists/${encodeURIComponent(id)}/holders/${encodeURIComponent(userId)}`, { csrfToken }),
    makeModuleCodes: (id, make, csrfToken) => npcRequest("POST", `npc-lists/${encodeURIComponent(id)}/codes`, { json: make, csrfToken }),
    getModuleCodes: (id, batchId) => npcRequest("GET", `npc-lists/${encodeURIComponent(id)}/codes/${encodeURIComponent(batchId)}`),
    cancelModuleCodes: (id, batchId, csrfToken) => npcRequest("DELETE", `npc-lists/${encodeURIComponent(id)}/codes/${encodeURIComponent(batchId)}`, { csrfToken }),
    getShop: () => npcRequest("GET", "purchases"),
    startPurchase: (what, csrfToken) => npcRequest("POST", "purchases", { json: what, csrfToken }),
    getPurchase: (id) => npcRequest("GET", `purchases/${encodeURIComponent(id)}`),
    refundPurchase: (id, note, csrfToken) => npcRequest("POST", `purchases/${encodeURIComponent(id)}/refund`, { json: { note }, csrfToken }),
    checkModuleCode: (code) => npcRequest("POST", "codes/check", { json: { code } }),
    redeemModuleCode: (code, csrfToken) => npcRequest("POST", "codes/redeem", { json: { code }, csrfToken }),
    setListModule: (id, module, csrfToken) => npcRequest("PUT", `npc-lists/${encodeURIComponent(id)}/module`, { json: module ?? { module: null }, csrfToken }),
    listModuleFiles: (listId) => npcRequest("GET", `npc-lists/${encodeURIComponent(listId)}/files`),
    startModuleFileUpload: (listId, file, csrfToken) => npcRequest("POST", `npc-lists/${encodeURIComponent(listId)}/files`, { json: file, csrfToken }),
    putModuleFileChunk: (listId, fileId, offset, chunk, csrfToken) =>
      npcRequest("PUT", `npc-lists/${encodeURIComponent(listId)}/files/${encodeURIComponent(fileId)}?offset=${offset}`, { body: new Blob([chunk], { type: "application/octet-stream" }), csrfToken }),
    completeModuleFileUpload: (listId, fileId, csrfToken) => npcRequest("POST", `npc-lists/${encodeURIComponent(listId)}/files/${encodeURIComponent(fileId)}/complete`, { csrfToken }),
    startModuleMapJob: (listId, request, csrfToken) => npcRequest("POST", `npc-lists/${encodeURIComponent(listId)}/map-jobs`, { json: request, csrfToken }),
    getModuleMapJob: (listId, jobId) => npcRequest("GET", `npc-lists/${encodeURIComponent(listId)}/map-jobs/${encodeURIComponent(jobId)}`),
    listCampaigns: () => npcRequest("GET", "campaigns"),
    createCampaign: (fields, csrfToken) => npcRequest("POST", "campaigns", { json: fields, csrfToken }),
    getCampaign: (id) => npcRequest("GET", `campaigns/${encodeURIComponent(id)}`),
    updateCampaign: (id, fields, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}`, { json: fields, csrfToken }),
    changeCampaignProgress: (id, change, csrfToken) => npcRequest("POST", `campaigns/${encodeURIComponent(id)}/progress`, { json: change, csrfToken }),
    setCampaignInvite: (id, on, csrfToken) => npcRequest(on ? "POST" : "DELETE", `campaigns/${encodeURIComponent(id)}/invite`, { csrfToken }),
    previewCampaignJoin: (code) => npcRequest("GET", `campaigns/join?code=${encodeURIComponent(code)}`),
    joinCampaign: (code, csrfToken, seatId) => npcRequest("POST", "campaigns/join", { json: { code, ...(seatId ? { seatId } : {}) }, csrfToken }),
    setCampaignCharacter: (id, pick, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}/character`, { json: pick, csrfToken }),
    addCampaignSeat: (id, name, csrfToken) => npcRequest("POST", `campaigns/${encodeURIComponent(id)}/seats`, { json: { name }, csrfToken }),
    updateCampaignSeat: (id, seatId, change, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}/seats/${encodeURIComponent(seatId)}`, { json: change, csrfToken }),
    removeCampaignSeat: (id, seatId, csrfToken) => npcRequest("DELETE", `campaigns/${encodeURIComponent(id)}/seats/${encodeURIComponent(seatId)}`, { csrfToken }),
    addCampaignShown: (id, item, csrfToken) => npcRequest("POST", `campaigns/${encodeURIComponent(id)}/shown`, { json: item, csrfToken }),
    removeCampaignShown: (id, itemId, csrfToken) => npcRequest("DELETE", `campaigns/${encodeURIComponent(id)}/shown/${encodeURIComponent(itemId)}`, { csrfToken }),
    removeCampaignMember: (id, userId, csrfToken) => npcRequest("DELETE", `campaigns/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`, { csrfToken }),
    deleteCampaign: (id, csrfToken) => npcRequest("DELETE", `campaigns/${encodeURIComponent(id)}`, { csrfToken }),
    setCampaignMemberRole: (id, userId, role, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`, { json: { role }, csrfToken }),
    transferCampaign: (id, userId, csrfToken) => npcRequest("POST", `campaigns/${encodeURIComponent(id)}/transfer`, { json: { userId }, csrfToken }),
    changeCampaignParty: (id, change, csrfToken) => npcRequest("POST", `campaigns/${encodeURIComponent(id)}/party`, { json: change, csrfToken }),
    setCampaignDowntime: (id, change, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}/downtime`, { json: change, csrfToken }),
    addCampaignDowntimeAction: (id, action, csrfToken) => npcRequest("POST", `campaigns/${encodeURIComponent(id)}/downtime/actions`, { json: action, csrfToken }),
    updateCampaignDowntimeAction: (id, actionId, change, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}/downtime/actions/${encodeURIComponent(actionId)}`, { json: change, csrfToken }),
    removeCampaignDowntimeAction: (id, actionId, csrfToken) => npcRequest("DELETE", `campaigns/${encodeURIComponent(id)}/downtime/actions/${encodeURIComponent(actionId)}`, { csrfToken }),
    listCampaignJournal: (id) => npcRequest("GET", `campaigns/${encodeURIComponent(id)}/journal`),
    addCampaignJournal: (id, entry, csrfToken) => npcRequest("POST", `campaigns/${encodeURIComponent(id)}/journal`, { json: entry, csrfToken }),
    updateCampaignJournal: (id, entryId, change, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}/journal/${encodeURIComponent(entryId)}`, { json: change, csrfToken }),
    removeCampaignJournal: (id, entryId, csrfToken) => npcRequest("DELETE", `campaigns/${encodeURIComponent(id)}/journal/${encodeURIComponent(entryId)}`, { csrfToken }),
    getCampaignRecaps: (id) => npcRequest("GET", `campaigns/${encodeURIComponent(id)}/recaps`),
    getCampaignTranscribinator: (id) => npcRequest("GET", `campaigns/${encodeURIComponent(id)}/transcribinator`),
    setCampaignTranscribinator: (id, campaignId, csrfToken) => npcRequest("PUT", `campaigns/${encodeURIComponent(id)}/transcribinator`, { json: { campaignId }, csrfToken }),
    getModuleFileLink: (listId, fileId, options) =>
      npcRequest("GET", `community/lists/${encodeURIComponent(listId)}/files/${encodeURIComponent(fileId)}/link${options?.lasting ? "?lasting=1" : ""}`),
    publishModuleVersion: (id, fields, csrfToken) => npcRequest("POST", `npc-lists/${encodeURIComponent(id)}/versions`, { json: fields, csrfToken }),
    getUnpublishedModuleChanges: (id) => npcRequest("GET", `npc-lists/${encodeURIComponent(id)}/changes`),
    updateModuleVersion: (id, versionId, fields, csrfToken) =>
      npcRequest("PATCH", `npc-lists/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}`, { json: fields, csrfToken }),
    withdrawModuleVersion: (id, versionId, csrfToken) =>
      npcRequest("DELETE", `npc-lists/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}`, { csrfToken }),
    getModuleVersions: (id) => npcRequest("GET", `community/lists/${encodeURIComponent(id)}/versions`),
    getModuleChanges: (id, from, to, options) =>
      npcRequest("GET", `community/lists/${encodeURIComponent(id)}/changes?${new URLSearchParams({ from, ...(to ? { to } : {}) })}${options?.gm ? "&gm=1" : ""}`),
    unfollowList: (id, csrfToken) => npcRequest("DELETE", `community/lists/${encodeURIComponent(id)}/follow`, { csrfToken }),
    listHomebrew: (options = {}) => {
      const query = new URLSearchParams();
      for (const key of ["scope", "list", "kind", "q", "sort", "limit", "offset"] as const) {
        const value = options[key];
        if (value != null && value !== "") query.set(key, String(value));
      }
      if (options.gm) query.set("gm", "1");
      const qs = query.toString();
      return npcRequest("GET", `homebrew${qs ? `?${qs}` : ""}`);
    },
    getHomebrew: (id) => npcRequest("GET", `homebrew/${encodeURIComponent(id)}`),
    createHomebrew: (input, csrfToken) => npcRequest("POST", "homebrew", { json: input, csrfToken }),
    updateHomebrew: (id, input, csrfToken) => npcRequest("PUT", `homebrew/${encodeURIComponent(id)}`, { json: input, csrfToken }),
    deleteHomebrew: (id, csrfToken) => npcRequest("DELETE", `homebrew/${encodeURIComponent(id)}`, { csrfToken }),
    copyHomebrew: (id, csrfToken, options = {}) =>
      npcRequest("POST", `homebrew/${encodeURIComponent(id)}/copy${options.list ? `?list=${encodeURIComponent(options.list)}` : ""}`, { json: {}, csrfToken }),
    uploadHomebrewMedia: (image, csrfToken) => npcRequest("POST", "homebrew/media", { body: image, csrfToken }),
    importHomebrewMedia: (url, csrfToken) => npcRequest("POST", "homebrew/media/import", { json: { url }, csrfToken }),
    reportContent: (input, csrfToken) => npcRequest("POST", "reports", { json: input, csrfToken }),
    listReports: (options = {}) => {
      const query = new URLSearchParams();
      for (const key of ["status", "limit", "offset"] as const) {
        const value = options[key];
        if (value != null) query.set(key, String(value));
      }
      const qs = query.toString();
      return npcRequest("GET", `admin/reports${qs ? `?${qs}` : ""}`);
    },
    resolveReport: (input, csrfToken) => npcRequest("POST", "admin/reports/resolve", { json: input, csrfToken }),
    reviewReport: (input, csrfToken) => npcRequest("POST", "admin/reports/review", { json: input, csrfToken }),
    resolveReportEmail: (input, csrfToken) => npcRequest("POST", "admin/reports/email-resolve", { json: input, csrfToken }),
    listSuspendedUsers: () => npcRequest("GET", "admin/users/suspended"),
    suspendUser: (input, csrfToken) => npcRequest("POST", "admin/users/suspend", { json: input, csrfToken }),
    unsuspendUser: (userId, csrfToken) => npcRequest("POST", "admin/users/unsuspend", { json: { userId }, csrfToken }),
    generateMissingNpcImages: (id, prompt, csrfToken) =>
      npcRequest("POST", npcPath(id, "/images/missing/generate"), { json: { prompt }, csrfToken }),
    listIntegrationTokens: () => npcRequest("GET", "integration-tokens"),
    createIntegrationToken: (name, csrfToken, use) => npcRequest("POST", "integration-tokens", { json: { name, ...(use ? { use } : {}) }, csrfToken }),
    revokeIntegrationToken: (id, csrfToken) => npcRequest("DELETE", `integration-tokens/${encodeURIComponent(id)}`, { csrfToken }),
    getNpcImageStyle: () => npcRequest("GET", "npc-image-style"),
    setNpcImageStyle: (update, csrfToken) => npcRequest("PUT", "npc-image-style", { json: update, csrfToken }),
  };
}
export * from "./moduleFlow";
export * from "./moduleBlocks";
export * from "./moduleFiles";
export * from "./pdfText";
export * from "./moduleTemplates";
export * from "./contentAi";
export * from "./moduleStyle";
export * from "./moduleDocument";
export * from "./lore";
export * from "./places";
export * from "./updates";
export * from "./creatorKit";
export * from "./campaign";
export * from "./shop";
export * from "./lootItem";
