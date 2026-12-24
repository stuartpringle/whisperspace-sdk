// A module section's blocks (platformClient ModuleBlock) and the module's optional tools: the
// helpers the builder editor, the builder view and the Owlbear Module tab share.
import type { ModuleBlock, ModuleClue, ModuleDetails, ModuleMemberRef, ModuleSection, ModuleTool } from "./platformClient";

/** A new id for a section, block, hook or clock (the API keeps ids of letters, digits, _ and -). */
/** The most sections a module holds (the API's MODULE_SECTIONS_MAX). */
export const MODULE_SECTIONS_MAX = 50;

export const newModuleId = (): string => Math.random().toString(36).slice(2, 10);

/** "npc:<id>" / "homebrew:<id>": one key per member. */
export const moduleMemberKey = (m: { type: string; id: string }): string => `${m.type}:${m.id}`;

/** The members a section uses, in block order. */
export function sectionMembers(section: Pick<ModuleSection, "blocks">): ModuleMemberRef[] {
  return section.blocks.flatMap((b) => (b.type === "member" ? [b.member] : []));
}

/** The clues found in a section, in block order. */
export function sectionClues(section: Pick<ModuleSection, "blocks">): ModuleClue[] {
  return section.blocks.flatMap((b) => (b.type === "clue" ? [{ id: b.id, text: b.text, ...(b.to ? { to: b.to } : {}) }] : []));
}

/** The section with blocks for each of `refs` it doesn't use yet, at the end. */
export function withSectionMembers<S extends Pick<ModuleSection, "blocks">>(section: S, refs: ModuleMemberRef[]): S {
  const have = new Set(sectionMembers(section).map(moduleMemberKey));
  const added: ModuleBlock[] = [];
  for (const { type, id } of refs) {
    const key = moduleMemberKey({ type, id });
    if (have.has(key)) continue;
    have.add(key);
    added.push({ id: newModuleId(), type: "member", member: { type, id } });
  }
  return added.length ? { ...section, blocks: [...section.blocks, ...added] } : section;
}

/** The section without the member with this key. */
export function withoutSectionMember<S extends Pick<ModuleSection, "blocks">>(section: S, key: string): S {
  const blocks = section.blocks.filter((b) => b.type !== "member" || moduleMemberKey(b.member) !== key);
  return blocks.length === section.blocks.length ? section : { ...section, blocks };
}

/** Whether the module has an optional tool switched on. */
export function moduleHasTool(module: Pick<ModuleDetails, "tools">, tool: ModuleTool): boolean {
  return !!module.tools?.includes(tool);
}

/** A block's text when it has any (notes, read-aloud, clue). */
export function blockText(block: ModuleBlock): string | null {
  return block.type === "text" || block.type === "readAloud" || block.type === "clue" ? block.text : null;
}

/** Everything written in a module that can hold lore links ([[Name]]). */
export function moduleTexts(module: Pick<ModuleDetails, "synopsis" | "background" | "hooks" | "clocks" | "lore" | "place" | "sections">): string[] {
  return [
    module.place?.about,
    ...(module.place?.merchants ?? []).map((m) => m.notes),
    module.synopsis,
    module.background,
    ...(module.hooks ?? []).map((h) => h.text),
    ...(module.clocks ?? []).map((c) => c.whenFull),
    ...(module.lore ?? []).map((l) => l.text),
    ...module.sections.flatMap((s) => s.blocks.map((b) => blockText(b))),
  ].filter((t): t is string => !!t);
}
