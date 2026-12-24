// Places (rules-api places.php): stations, planets, cities, ruins. A place is a list whose module details have a
// `place` part, so it has NPCs, homebrew, files, lore and versions as a module does, and can be inside another.
import type { CampaignMerchant } from "./campaign";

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

type MaybePlace = { module?: { place?: unknown } | null; isPlace?: boolean; isModule?: boolean };
/** A list that is a place. */
export const isPlaceList = (list: MaybePlace): boolean => !!list.isPlace || !!list.module?.place;
/** A list that is a module (an adventure), not a place or a plain list. */
export const isModuleList = (list: MaybePlace): boolean => (!!list.isModule || !!list.module) && !isPlaceList(list);
