// Lore: people, places, things and rumours a campaign or a module keeps, each linked from any of its text
// as [[Name]] or [[Name|other words]]. A module's `shown` entries are what players know from the start.

/** A lore entry. `shown`: players may read it. */
export type LoreEntry = { id: string; name: string; text?: string; shown: boolean };

export const LORE_MAX = 200;
export const LORE_NAME_MAX = 120;
export const LORE_TEXT_MAX = 4000;

/** A piece of text: plain, or a [[Lore name]] / [[Lore name|shown text]] link. */
export type LoreLinkPart = string | { name: string; label: string };
const LORE_LINK = /\[\[([^\[\]|\n]{1,120})(?:\|([^\[\]\n]{1,200}))?\]\]/g;

/** Text split at its lore links. */
export function loreLinkParts(text: string): LoreLinkPart[] {
  const out: LoreLinkPart[] = [];
  let last = 0;
  for (const m of text.matchAll(LORE_LINK)) {
    const name = m[1].trim();
    if (!name) continue;
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push({ name, label: (m[2] ?? "").trim() || name });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const loreKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/** The lore entry a link names (case and spacing ignored); the first of several with that name. */
export function findLore<T extends Pick<LoreEntry, "name">>(lore: T[], name: string): T | undefined {
  const key = loreKey(name);
  return lore.find((l) => loreKey(l.name) === key);
}

/** Text with its lore links as plain words (exports, previews, whatever players are sent). */
export const loreLinksAsText = (text: string): string => loreLinkParts(text).map((p) => (typeof p === "string" ? p : p.label)).join("");

/** Names linked from the texts that have no lore entry yet, each once, as first written. */
export function missingLore(texts: Array<string | undefined>, lore: Array<Pick<LoreEntry, "name">>): string[] {
  const out = new Map<string, string>();
  for (const text of texts) {
    for (const part of loreLinkParts(text ?? "")) {
      if (typeof part !== "string" && !findLore(lore, part.name) && !out.has(loreKey(part.name))) out.set(loreKey(part.name), part.name);
    }
  }
  return [...out.values()];
}
