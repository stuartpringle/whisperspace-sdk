// Places (rules-api places.php): stations, planets, cities, ruins. A place is a list whose module details have a
// `place` part, so it has NPCs, homebrew, files, lore and versions as a module does, and can be inside another.
import type { CampaignMerchant } from "./campaign";
import type { LoreEntry } from "./lore";
import type { CommunityNpcList, HomebrewItem, ModuleDetails, ModuleFile, NpcSummary, PlatformClient } from "./platformClient";

export const PLACE_KINDS = ["station", "planet", "city", "town", "whisperspace", "site"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];
export const PLACE_KIND_LABEL: Record<PlaceKind, string> = { station: "Station", planet: "Planet", city: "City", town: "Town", whisperspace: "The Whisperspace", site: "Site" };
export const PLACE_KIND_HINT: Record<PlaceKind, string> = {
  station: "A station, habitat or large ship",
  planet: "A planet, moon or star system",
  city: "A city, or a district of one",
  town: "A town, colony or outpost",
  whisperspace: "A region of the Whisperspace",
  site: "Wilderness, ruins, labs, derelicts: anywhere trouble is likelier",
};
/** How many places deep, itself included. */
export const PLACE_DEPTH_MAX = 6;

/** What makes a module's details a place's. */
export type PlaceDetails = {
  kind: PlaceKind;
  /** The id of the place it's inside: yours, or a public one. */
  parent?: string;
  /** That place's name, kept by the API for when it's gone or private. */
  parentName?: string;
  /** For players: what anyone may read. (The GM's text is the module's synopsis and background.) */
  about?: string;
  /** Shops there; players see the shown ones. */
  merchants?: CampaignMerchant[];
  /** false: other people's places set here aren't listed on its page. */
  listOthers?: boolean;
};
/** What browsing shows of a place, on its card. */
export type PlaceCard = Pick<PlaceDetails, "kind" | "parentName">;

/** Where a place is, outermost first (id null: gone or private, only its name is known), and the places directly inside it. */
export type PlaceSurroundings = {
  path: Array<{ id: string | null; name: string; kind?: PlaceKind }>;
  /** Its author's own first (byAuthor), then others'. */
  inside: Array<{ id: string; name: string; kind: PlaceKind; author: string | null; byAuthor: boolean; cover?: string; blurb?: string }>;
};

/** Places a module uses, at most. */
export const MODULE_PLACES_MAX = 10;
export type ModulePlaceRef = { id: string; name: string };
/** A place around a module (or another place), as the viewer has it: one it uses, or (not `used`) one of those is inside. */
export type SettingPlace = CommunityNpcList & { kind: PlaceKind; used: boolean };

/** The lore a link can reach past a module's own: its places', then what those are inside (the first of a name wins, findLore). */
export const settingLore = (setting: Array<{ module?: Pick<ModuleDetails, "lore"> | null }>): LoreEntry[] => setting.flatMap((p) => p.module?.lore ?? []);

/** What a place holds: its NPCs, homebrew and rules entries' keys. */
export type PlaceContents = { npcs: NpcSummary[]; homebrew: HomebrewItem[]; official: string[] };
/** The places around a module or place, GM content and all, and what each one it uses holds. */
export type LoadedSetting = { places: Array<Omit<SettingPlace, "module"> & { module: ModuleDetails }>; contents: Map<string, PlaceContents> };
export const NO_SETTING: LoadedSetting = { places: [], contents: new Map() };

/** Loads the places in `refs` (a module's; saved or not) and what they're inside, for whoever writes or runs it. Ones that can't be opened are left out. */
export async function loadSetting(client: Pick<PlatformClient, "getCommunityList" | "getSetting" | "listNpcs" | "listHomebrew">, refs: ModulePlaceRef[]): Promise<LoadedSetting> {
  const contents = new Map<string, PlaceContents>();
  const used: LoadedSetting["places"] = [];
  const outer: LoadedSetting["places"] = [];
  const got = await Promise.all(
    refs.map(({ id }) =>
      Promise.all([client.getCommunityList(id, { gm: true }), client.getSetting(id, { gm: true }), client.listNpcs("default", { list: id, gm: true }), client.listHomebrew({ list: id, gm: true })])
    )
  );
  for (const [list, around, npcs, homebrew] of got) {
    const place = list.ok ? list.data.list : null;
    if (!place?.module?.place) continue;
    used.push({ ...place, module: place.module, kind: place.module.place.kind, used: true });
    contents.set(place.id, { npcs: npcs.ok ? npcs.data.items : [], homebrew: homebrew.ok ? homebrew.data.items : [], official: place.official ?? [] });
    if (around.ok) for (const p of around.data.places) if (p.module) outer.push({ ...p, module: p.module, used: false });
  }
  const seen = new Set(used.map((p) => p.id));
  return { places: [...used, ...outer.filter((p) => !seen.has(p.id) && seen.add(p.id))], contents };
}

type Around = { module: Pick<ModuleDetails, "files" | "place">; setting?: Array<{ id: string; module?: Pick<ModuleDetails, "files" | "place"> | null }> };
const sourceOf = ({ module, setting }: Around, place: string | undefined) => (place ? setting?.find((p) => p.id === place)?.module : module);
/** The file a section's block shows: the module's own, or a place's. */
export const blockFile = (around: Around, block: { fileId: string; place?: string }): ModuleFile | undefined => sourceOf(around, block.place)?.files?.find((f) => f.id === block.fileId);
/** The shop a section's block shows. */
export const blockMerchant = (around: Around, block: { merchantId: string; place?: string }): CampaignMerchant | undefined => sourceOf(around, block.place)?.place?.merchants?.find((m) => m.id === block.merchantId);

type MaybePlace = { module?: { place?: unknown } | null; isPlace?: boolean; isModule?: boolean };
/** A list that is a place. */
export const isPlaceList = (list: MaybePlace): boolean => !!list.isPlace || !!list.module?.place;
/** A list that is a module (an adventure), not a place or a plain list. */
export const isModuleList = (list: MaybePlace): boolean => (!!list.isModule || !!list.module) && !isPlaceList(list);
