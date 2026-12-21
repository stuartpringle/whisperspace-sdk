// AI use on an NPC or a homebrew entry (the AI use policy): the author's word (aiUse "some", with
// an optional note on what AI was used for, as modules have), and what the API knows for certain
// (meta.aiMade: a stat block our AI tool drafted, pictures our AI drew), which the author can't
// take away. Official content is made without AI, so the API won't make anything with either official,
// and a module can't say "Made without AI" while it holds any.

/** The author's word: AI was used. Left out: nothing said. */
export type ContentAiUse = "some";
/** The longest note on what AI was used for (as MODULE_AI_NOTE_MAX). */
export const CONTENT_AI_NOTE_MAX = 200;
/** What the API knows: our AI tool drafted the stat block, or drew the pictures shown now. */
export type ContentAiMade = { statBlock?: true; pictures?: true };

/** Anything AI-made about it, by the author's word or the API's. */
export function contentHasAi(item: { aiUse?: ContentAiUse | null; aiMade?: ContentAiMade | null } | null | undefined): boolean {
  return Boolean(item && (item.aiUse === "some" || item.aiMade?.statBlock || item.aiMade?.pictures));
}

/**
 * "Made with AI (stat block drafted by AI; pictures drawn by AI; <note>)", or null when nothing
 * says AI was used.
 */
export function contentAiLabel(item: { aiUse?: ContentAiUse | null; aiNote?: string | null; aiMade?: ContentAiMade | null } | null | undefined): string | null {
  if (!item || !contentHasAi(item)) return null;
  const parts = [
    item.aiMade?.statBlock ? "stat block drafted by AI" : null,
    item.aiMade?.pictures ? "pictures drawn by AI" : null,
    item.aiUse === "some" ? item.aiNote?.trim() || null : null,
  ].filter(Boolean);
  return parts.length ? `Made with AI (${parts.join("; ")})` : "Made with AI";
}
