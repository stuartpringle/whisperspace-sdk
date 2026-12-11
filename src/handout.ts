// Handouts (homebrew kind "handout"): text to read aloud or hand over, and/or a picture (a letter,
// a map, a photo) uploaded to Whisperspace. Text uses a Markdown subset and a font (handoutText.ts). The GM reveals them to players in Owlbear.

import { handoutFont, type HandoutFont } from "./handoutText";

export type Handout = { name: string; text?: string; image?: string; font?: HandoutFont };

export const HANDOUT_TEXT_MAX = 8000;

/** Read a handout from a homebrew entry (http(s) pictures; Owlbear shows https only). */
export function handoutFromEntry(entry: Record<string, unknown>): Handout {
  const text = typeof entry.text === "string" && entry.text.trim() ? entry.text : undefined;
  const image = typeof entry.image === "string" && /^https?:\/\//i.test(entry.image) ? entry.image : undefined;
  const font = handoutFont(entry.font).id;
  return { name: typeof entry.name === "string" && entry.name ? entry.name : "Handout", ...(text ? { text } : {}), ...(image ? { image } : {}), ...(font !== "plain" ? { font } : {}) };
}
