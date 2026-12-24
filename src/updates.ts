// Followed modules and places keep themselves up to date (the API's follows.php): the setting, what's new
// since you last read about one, and whether a newer version is out than the one you're on.
import type { AccountPreferences, ModuleFields, ModuleVersion } from "./platformClient";

/** The account preference: false keeps each followed module and place on its version until you update it. */
export const PREF_AUTO_UPDATE = "autoUpdate";
export const updatesThemselves = (preferences: AccountPreferences | null | undefined): boolean => preferences?.[PREF_AUTO_UPDATE] !== false;

/** On a module or place you follow. */
export type FollowFields = {
  /** You chose to stay on this version. */
  stay?: boolean;
  /** Versions you've been given since you last read about it (markListSeen), newest first; absent when there are none. */
  updated?: ModuleVersion[];
  /** The version you'd read up to (null: you followed it before its first). */
  updatedFrom?: ModuleVersion | null;
};

type Versioned = Pick<ModuleFields, "version" | "latestVersion"> & FollowFields;

/** The version that's out, when it isn't the one you see. */
export const newerVersion = (list: Versioned): ModuleVersion | null =>
  list.version && list.latestVersion && list.latestVersion.number > list.version.number ? list.latestVersion : null;

/** What the author says changed, version by version. */
export const versionNotes = (versions: ModuleVersion[]): string[] => versions.map((v) => `${v.label}: ${v.changelog?.trim() || "no notes"}`);

/** One line for a card: "Updated: New map." (the newest version with notes, shortened); null when nothing's new. */
export function updatedLine(list: Versioned, max = 90): string | null {
  if (!list.updated?.length) return null;
  const text = list.updated.map((v) => v.changelog?.replace(/\s+/g, " ").trim()).find(Boolean);
  if (!text) return `Updated to ${list.updated[0]!.label}`;
  return `Updated: ${text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text}`;
}
