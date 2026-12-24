// A module laid out as a document: the order and text roles of everything in it, which the
// builder's print view (Save as PDF, in the module's print style) and the Markdown export both
// render. Pure: the caller fetches the NPCs (with their stat-block text) and homebrew, and looks up
// official entries, first.
//
// Layout: title and facts; blurb; for the GM (synopsis, background); ways in (hooks); how it fits
// together (flowchart, when sections link up); clocks; each section in order (its blocks, map-key
// pins, where next); then appendices: lore, NPCs (stat blocks, where each appears), other gear and
// feats, maps no section shows.
import { CREATOR_KIT_LIVE, creatorNotice, srdCredit } from "./creatorKit";
import type { ModuleDetails, ModuleFile, ModulePictureDisplay, ModuleSection } from "./platformClient";
import type { NpcRecordV1 } from "./npc";
import { moduleFacts, MODULE_LENGTH_LABEL, HOMEBREW_KIND_LABEL, type HomebrewKind } from "./platformClient";
import { moduleHasTool, moduleMemberKey } from "./moduleBlocks";
import { moduleFlow } from "./moduleFlow";
import { findLore, loreLinksAsText, type LoreEntry } from "./lore";
import { blockFile, blockMerchant, type SettingPlace } from "./places";
import type { CampaignMerchant } from "./campaign";
import { shopSummary } from "./shop";
import { isModuleImage, mapPinText, moduleFileTitle, sectionMapPins } from "./moduleFiles";
import { handoutFromEntry } from "./handout";
import { rollTableDie, rollTableFromEntry, rollTableRanges } from "./rollTable";
import { lootTableChances, lootTableFromEntry, lootTableItemLabel, type LootTable, type LootTableRow } from "./lootTable";
import { encounterFromEntry, encounterSummary } from "./encounter";

export type ModuleDocBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: string; anchor?: string }
  /** Text in a role: Markdown subset (paragraphs, **bold**, *italic*, lists). label: a lead-in ("Clue", "Handout: Letter"). */
  | { kind: "text"; role: "body" | "readAloud" | "sidebar" | "caption"; text: string; label?: string }
  | { kind: "statBlock"; title: string; text: string; anchor: string }
  | { kind: "table"; title?: string; head: string[]; rows: string[][] }
  /** A module picture or map; pins: its map key, numbered. */
  | { kind: "image"; fileId: string; title: string; width?: number; height?: number; pins: Array<{ n: number; x: number; y: number; text: string }>; display?: ModulePictureDisplay; /** It's a file of this place, not the module's own. */ place?: string }
  | { kind: "flowchart"; chart: ModuleFlowchart };

/** cover: the module's cover picture (a link), for a style's cover page. */
export type ModuleDocument = { title: string; byline: string; version: string | null; cover?: string | null; blocks: ModuleDocBlock[] };

export type ModuleDocNpc = { record: NpcRecordV1; /** npcToStatBlockText (the caller has the gear data). */ statBlock: string };
export type ModuleDocHomebrew = { kind: HomebrewKind; name: string; entry: Record<string, unknown>; description?: string | null };

export type ModuleDocumentInput = {
  title: string;
  author?: string | null;
  version?: string | null;
  module: ModuleDetails;
  /** The places it uses and what they're inside (getSetting): what sections take from them, their descriptions and lore. */
  setting?: Array<Pick<SettingPlace, "id" | "name" | "used" | "module"> & { author?: string | null }>;
  /** Its NPCs, and those its sections use from its places. */
  npcs: Map<string, ModuleDocNpc>;
  homebrew: Map<string, ModuleDocHomebrew>;
  /** Official rules entries in it (gear, feats, loot tables) by key "<kind>:<id>", resolved by the caller from the rules data. */
  official?: Map<string, ModuleDocHomebrew>;
  /** Lore links ([[Name]]) as plain words (the default: print), or left in the text for the caller to link. */
  keepLoreLinks?: boolean;
  /** The creator licence notice and SRD credit at the end (style.page.notice); printed once CREATOR_KIT_LIVE. */
  notice?: boolean;
};

export const sectionAnchor = (id: string) => `section-${id}`;
export const npcAnchor = (id: string) => `npc-${id}`;
export const loreAnchor = (id: string) => `lore-${id}`;

/** Kinds shown where a section uses them; other homebrew (gear, feats) goes in the appendix. */
const INLINE_KINDS = new Set<HomebrewKind>(["handout", "rolltable", "loottable", "encounter"]);

export function moduleDocument(input: ModuleDocumentInput): ModuleDocument {
  const { module, npcs, homebrew } = input;
  // Homebrew and official entries by member key ("homebrew:<id>", "official:<kind>:<id>"): shown alike.
  const entries = new Map<string, ModuleDocHomebrew>([
    ...[...homebrew].map(([id, h]) => [moduleMemberKey({ type: "homebrew", id }), h] as const),
    ...[...(input.official ?? new Map())].map(([id, h]) => [moduleMemberKey({ type: "official", id }), h] as const),
  ]);
  const usedInline = new Set<string>(module.sections.flatMap((s) => s.blocks.flatMap((b) => (b.type === "member" && b.member.type !== "npc" ? [moduleMemberKey(b.member)] : []))));
  for (const hook of module.hooks ?? []) if (hook.handoutId) usedInline.add(moduleMemberKey({ type: "homebrew", id: hook.handoutId }));
  const out: ModuleDocBlock[] = [];
  const paths = moduleHasTool(module, "paths");
  const mapKey = moduleHasTool(module, "mapkey");
  const sections = module.sections;
  const titleOf = new Map(sections.map((s) => [s.id, s.title]));
  const shownFiles = new Set<string>();
  const npcUses = new Map<string, string[]>();
  const otherHomebrew = new Map<string, string[]>();
  const body = (text: string | undefined) => (text?.trim() ? out.push({ kind: "text", role: "body", text: text.trim() }) : 0);

  out.push({ kind: "heading", level: 1, text: input.title });
  if (module.blurb?.trim()) out.push({ kind: "text", role: "body", text: module.blurb.trim() });
  body(module.place?.about);

  if (module.synopsis?.trim() || module.background?.trim()) {
    out.push({ kind: "heading", level: 2, text: "For the GM" });
    body(module.synopsis);
    if (module.background?.trim()) {
      out.push({ kind: "heading", level: 3, text: "Background" });
      body(module.background);
    }
  }

  if (module.hooks?.length) {
    out.push({ kind: "heading", level: 2, text: "Ways in" });
    for (const hook of module.hooks) {
      out.push({ kind: "text", role: "body", text: hook.text });
      const h = hook.handoutId ? homebrew.get(hook.handoutId) : undefined;
      if (h) out.push(...handoutBlocks(h));
    }
  }

  const chart = moduleFlowchart(module);
  if (paths && chart.edges.length) out.push({ kind: "heading", level: 2, text: "How it fits together" }, { kind: "flowchart", chart });

  if (moduleHasTool(module, "clocks") && module.clocks?.length) {
    out.push({ kind: "heading", level: 2, text: "Clocks" });
    out.push({
      kind: "table",
      head: ["Clock", "Segments", "Ticks", "When it fills"],
      rows: module.clocks.map((c) => [c.name, String(c.size), c.everyRounds ? `Every ${c.everyRounds} round${c.everyRounds === 1 ? "" : "s"}` : "When the GM says", c.whenFull ?? ""]),
    });
  }

  // A place's shops.
  const merchants = module.place?.merchants ?? [];
  if (merchants.length) {
    out.push({ kind: "heading", level: 2, text: "Merchants" });
    for (const m of merchants) out.push({ kind: "heading", level: 3, text: m.name }, ...merchantBlocks(m));
  }

  for (const section of sections) {
    out.push({ kind: "heading", level: 2, text: section.title, anchor: sectionAnchor(section.id) });
    if (mapKey) {
      const pins = sectionMapPins(module, section.id);
      if (pins.length) out.push({ kind: "text", role: "caption", text: `On the map: ${pins.map((p) => `${moduleFileTitle(p.map)} ${p.n}`).join(", ")}` });
    }
    for (const block of section.blocks) {
      if (block.type === "text") body(block.text);
      else if (block.type === "readAloud") out.push({ kind: "text", role: "readAloud", text: block.text });
      else if (block.type === "clue") {
        if (!paths) continue;
        const to = block.to ? titleOf.get(block.to) : undefined;
        out.push({ kind: "text", role: "sidebar", label: "Clue", text: to ? `${block.text} (points to ${to})` : block.text });
      } else if (block.type === "file") {
        const file = blockFile(input, block);
        if (!file) continue;
        if (isModuleImage(file.mime)) {
          out.push(...imageBlocks(file, block.place ? input.setting?.find((p) => p.id === block.place)?.module?.sections ?? [] : sections, mapKey, block.display, block.place));
          shownFiles.add(file.id);
        } else if (file.kind === "pdf") out.push({ kind: "text", role: "caption", text: `PDF: ${moduleFileTitle(file)}` });
      } else if (block.type === "merchant") {
        const m = blockMerchant(input, block);
        if (m) out.push({ kind: "text", role: "sidebar", label: `Shop: ${m.name}`, text: merchantBlocks(m).map((b) => (b.kind === "text" ? b.text : "")).join("\n\n") || "Open for business." });
      } else if (block.type === "member") {
        const key = moduleMemberKey(block.member);
        if (block.member.type === "npc") {
          const npc = npcs.get(block.member.id);
          if (!npc) continue;
          npcUses.set(block.member.id, [...(npcUses.get(block.member.id) ?? []), section.title]);
          out.push({ kind: "text", role: "sidebar", label: "NPC", text: `${npc.record.name} (tier ${npc.record.tier}; stat block under NPCs)` });
        } else {
          const h = entries.get(key);
          if (!h) continue;
          if (INLINE_KINDS.has(h.kind)) out.push(...homebrewBlocks(h));
          else {
            otherHomebrew.set(key, [...(otherHomebrew.get(key) ?? []), section.title]);
            out.push({ kind: "text", role: "caption", text: `${HOMEBREW_KIND_LABEL[h.kind] ?? h.kind}: ${h.name} (see Gear and feats)` });
          }
        }
      }
    }
    if (paths && section.leads?.length) {
      const leads = section.leads.filter((l) => titleOf.has(l.to)).map((l) => (l.if ? `${titleOf.get(l.to)}, if ${l.if}` : titleOf.get(l.to)!));
      if (leads.length) out.push({ kind: "text", role: "sidebar", label: "Where next", text: leads.map((l) => `- ${l}`).join("\n") });
    }
  }

  // Where it's set: each place it uses, as its author wrote it.
  const places = (input.setting ?? []).filter((p) => p.used && (p.module?.place?.about || p.module?.synopsis));
  if (places.length) {
    out.push({ kind: "heading", level: 2, text: "Places" });
    for (const p of places) {
      out.push({ kind: "heading", level: 3, text: p.name });
      // Someone else's place stays credited to them.
      if (p.author && p.author !== input.author) out.push({ kind: "text", role: "caption", text: `By ${p.author}` });
      body(p.module?.place?.about);
      if (p.module?.synopsis?.trim()) out.push({ kind: "text", role: "sidebar", label: "For the GM", text: p.module.synopsis.trim() });
    }
  }

  // Its own lore, and its places' under names it doesn't have.
  const lore: Array<LoreEntry & { from?: string }> = (module.lore ?? []).filter((l) => l.name.trim());
  for (const p of input.setting ?? []) for (const l of p.module?.lore ?? []) if (l.name.trim() && !findLore(lore, l.name)) lore.push({ ...l, from: p.name });
  if (lore.length) {
    out.push({ kind: "heading", level: 2, text: "Lore" });
    for (const l of [...lore].sort((a, b) => a.name.localeCompare(b.name))) {
      out.push({ kind: "heading", level: 3, text: l.name, anchor: loreAnchor(l.id) });
      const about = [l.from ? `From ${l.from}.` : "", l.shown ? (l.from ? "Players may read this." : "Players know this.") : ""].filter(Boolean).join(" ");
      if (about) out.push({ kind: "text", role: "caption", text: about });
      body(l.text);
    }
  }

  // NPCs: every NPC in the module, sections that use them first.
  if (npcs.size) {
    out.push({ kind: "heading", level: 2, text: "NPCs" });
    const ordered = [...npcs.entries()].sort((a, b) => a[1].record.name.localeCompare(b[1].record.name));
    for (const [id, npc] of ordered) {
      out.push({ kind: "statBlock", title: npc.record.name, text: npc.statBlock.replace(/^Name:.*\n/, ""), anchor: npcAnchor(id) });
      const uses = npcUses.get(id);
      if (uses?.length) out.push({ kind: "text", role: "caption", text: `Appears in: ${[...new Set(uses)].join(", ")}` });
    }
  }

  const gear = [...entries].filter(([key, h]) => !INLINE_KINDS.has(h.kind) || !usedInline.has(key));
  if (gear.length) {
    out.push({ kind: "heading", level: 2, text: "Gear and feats" });
    for (const [, h] of gear.sort((a, b) => a[1].name.localeCompare(b[1].name))) {
      if (INLINE_KINDS.has(h.kind)) out.push(...homebrewBlocks(h));
      else {
        out.push({ kind: "heading", level: 3, text: `${h.name} (${HOMEBREW_KIND_LABEL[h.kind] ?? h.kind})` });
        const text = homebrewText(h);
        if (text) out.push({ kind: "text", role: "body", text });
      }
    }
  }

  const maps = (module.files ?? []).filter((f) => isModuleImage(f.mime) && !shownFiles.has(f.id) && !isPlayerVersion(module, f.id));
  if (maps.length) {
    out.push({ kind: "heading", level: 2, text: "Maps and pictures" });
    for (const f of maps) out.push(...imageBlocks(f, sections, mapKey));
  }

  const facts = moduleFacts(module);
  const byline = [input.author ? `By ${input.author}` : null, input.version ? `Version ${input.version}` : null, facts || (module.length ? MODULE_LENGTH_LABEL[module.length] : null)].filter(Boolean).join(" · ");
  if (byline) out.splice(1, 0, { kind: "text", role: "caption", text: byline });
  if (input.notice && CREATOR_KIT_LIVE) {
    out.push({ kind: "heading", level: 2, text: "Credits" });
    out.push({ kind: "text", role: "caption", text: [creatorNotice(input.title, input.author), placeCredits(input), srdCredit()].filter(Boolean).join("\n\n") });
  }
  const blocks = input.keepLoreLinks ? out : out.map(withoutLoreLinks);
  return { title: input.title, byline, version: input.version ?? null, cover: module.cover ?? null, blocks };
}

/** "Set in Kepler Station by Ada.": the places by others whose text or people it includes. */
function placeCredits({ author, setting }: ModuleDocumentInput): string {
  const others = (setting ?? []).filter((p) => p.author && p.author !== author && (p.used || p.module?.lore?.length));
  return others.length ? `Includes ${others.map((p) => `${p.name} by ${p.author}`).join(", ")}.` : "";
}

const withoutLoreLinks = (block: ModuleDocBlock): ModuleDocBlock =>
  block.kind === "text" ? { ...block, text: loreLinksAsText(block.text) }
  : block.kind === "table" ? { ...block, rows: block.rows.map((row) => row.map(loreLinksAsText)) }
  : block;

const isPlayerVersion = (module: ModuleDetails, fileId: string) => (module.files ?? []).some((f) => f.playerFileId === fileId);

function merchantBlocks(m: CampaignMerchant): ModuleDocBlock[] {
  const text = (role: "caption" | "body", t: string | undefined | null): ModuleDocBlock[] => (t?.trim() ? [{ kind: "text", role, text: t.trim() }] : []);
  return [...text("caption", shopSummary(m.shop)), ...text("body", m.notes), ...text("body", m.shop.stock?.length ? `Sells: ${m.shop.stock.join(", ")}.` : "")];
}

function imageBlocks(file: ModuleFile, sections: ModuleSection[], mapKey: boolean, display?: ModulePictureDisplay, place?: string): ModuleDocBlock[] {
  const pins = mapKey ? (file.pins ?? []).map((pin, i) => ({ n: i + 1, x: pin.x, y: pin.y, text: mapPinText(file, pin, sections) })) : [];
  const blocks: ModuleDocBlock[] = [{ kind: "image", fileId: file.id, title: moduleFileTitle(file), width: file.width, height: file.height, pins, ...(display ? { display } : {}), ...(place ? { place } : {}) }];
  if (pins.length) blocks.push({ kind: "table", title: `${moduleFileTitle(file)}: key`, head: ["#", "Where"], rows: pins.map((p) => [String(p.n), p.text.replace(/^\d+ · /, "")]) });
  return blocks;
}

function handoutBlocks(h: ModuleDocHomebrew): ModuleDocBlock[] {
  const handout = handoutFromEntry(h.entry);
  return [{ kind: "text", role: "readAloud", label: `Handout: ${handout.name}`, text: handout.text ?? (handout.image ? "(a picture)" : "") }];
}

function homebrewBlocks(h: ModuleDocHomebrew): ModuleDocBlock[] {
  if (h.kind === "handout") return handoutBlocks(h);
  if (h.kind === "rolltable") {
    const table = rollTableFromEntry(h.entry);
    const ranges = rollTableRanges(table);
    return [{ kind: "table", title: table.name || h.name, head: [ranges[0]?.endsWith("%") ? "Chance" : `d${rollTableDie(table)}`, "Result"], rows: table.rows.map((r, i) => [ranges[i] ?? "", r.text]) }];
  }
  if (h.kind === "loottable") return lootBlocks(lootTableFromEntry(h.entry), h.name);
  if (h.kind === "encounter") {
    const e = encounterFromEntry(h.entry);
    const lines = [encounterSummary(e) || "No NPCs yet.", e.description ?? ""].filter(Boolean);
    if (e.ambush) lines.push(e.ambush.ambushers === "npc" ? "The NPCs ambush the players." : "The players ambush the NPCs.");
    const blocks: ModuleDocBlock[] = [{ kind: "text", role: "sidebar", label: `Encounter: ${e.name}`, text: lines.join("\n\n") }];
    if (e.loot?.rows.length) blocks.push(...lootBlocks(e.loot, "Loot"));
    return blocks;
  }
  const text = homebrewText(h);
  return text ? [{ kind: "text", role: "sidebar", label: `${HOMEBREW_KIND_LABEL[h.kind] ?? h.kind}: ${h.name}`, text }] : [];
}

function lootBlocks(table: LootTable, fallbackName: string): ModuleDocBlock[] {
  const chances = lootTableChances(table);
  return [{
    kind: "table",
    title: `${table.name || fallbackName}${table.rolls > 1 ? ` (roll ${table.rolls} times)` : ""}`,
    head: ["Chance", "Loot"],
    rows: table.rows.map((row, i) => [`${Math.round(chances[i] * 100)}%`, lootRowText(row)]),
  }];
}

function lootRowText(row: LootTableRow): string {
  const amount = row.min === row.max ? String(row.min) : `${row.min}–${row.max}`;
  if (row.type === "credits") return `${amount} cr`;
  return row.min === row.max ? lootTableItemLabel(row.item, row.min) : `${row.item.name} ×${amount}`;
}

/** A gear entry or feat in a few words: its description and the notes most entries carry. */
function homebrewText(h: ModuleDocHomebrew): string {
  const e = h.entry as Record<string, unknown>;
  const parts = [e.description, e.effect, e.notes, e.requirement ? `Requires: ${e.requirement}` : null, h.description].filter((p): p is string => typeof p === "string" && !!p.trim());
  return [...new Set(parts.map((p) => p.trim()))].join("\n\n");
}

// ---- flowchart ----------------------------------------------------------------------------------

export type ModuleFlowchart = {
  /** Columns left to right by how far into play a section is; rows within a column. */
  nodes: Array<{ id: string; title: string; col: number; row: number; unreached?: boolean }>;
  edges: Array<{ from: string; to: string; label?: string; kind: "lead" | "clue" | "next" }>;
  cols: number;
  rows: number;
};

/**
 * The sections as a flowchart: leads and clue targets as arrows (a section with neither runs on to
 * the next), each section in the column of its shortest path from the first; sections play can't
 * reach go in a last column.
 */
export function moduleFlowchart(module: Pick<ModuleDetails, "sections">): ModuleFlowchart {
  const sections = module.sections;
  const flow = moduleFlow(module);
  const edges: ModuleFlowchart["edges"] = [];
  const seenEdge = new Set<string>();
  const add = (from: string, to: string, kind: "lead" | "clue" | "next", label?: string) => {
    const key = `${from}>${to}`;
    if (from === to || seenEdge.has(key)) return;
    seenEdge.add(key);
    edges.push({ from, to, kind, ...(label ? { label } : {}) });
  };
  sections.forEach((s, i) => {
    const l = flow.links.get(s.id)!;
    for (const { to, lead } of l.leadsOut) add(s.id, to.id, "lead", lead.if);
    for (const { to } of l.cluesOut) add(s.id, to.id, "clue");
    if (!l.leadsOut.length && !l.cluesOut.length && i + 1 < sections.length) add(s.id, sections[i + 1].id, "next");
  });
  const depth = new Map<string, number>();
  if (sections.length) {
    depth.set(sections[0].id, 0);
    const queue = [sections[0].id];
    while (queue.length) {
      const id = queue.shift()!;
      for (const e of edges) if (e.from === id && !depth.has(e.to)) {
        depth.set(e.to, depth.get(id)! + 1);
        queue.push(e.to);
      }
    }
  }
  const maxDepth = Math.max(0, ...depth.values());
  const unreachedCol = maxDepth + 1;
  const perCol = new Map<number, number>();
  const nodes = sections.map((s) => {
    const col = depth.get(s.id) ?? unreachedCol;
    const row = perCol.get(col) ?? 0;
    perCol.set(col, row + 1);
    return { id: s.id, title: s.title, col, row, ...(depth.has(s.id) ? {} : { unreached: true }) };
  });
  return { nodes, edges, cols: Math.max(0, ...nodes.map((n) => n.col)) + 1, rows: Math.max(0, ...perCol.values()) };
}

// ---- Markdown -----------------------------------------------------------------------------------

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const quote = (s: string) => s.split(/\r?\n/).map((l) => (l ? `> ${l}` : ">")).join("\n");

/** The document as Markdown (GitHub flavour; the flowchart as a Mermaid block). Pictures link to fileName(id). */
export function moduleDocumentToMarkdown(doc: ModuleDocument, fileName: (fileId: string) => string = (id) => id): string {
  const parts: string[] = [];
  for (const b of doc.blocks) {
    switch (b.kind) {
      case "heading":
        parts.push(`${"#".repeat(b.level)} ${b.text}`);
        break;
      case "text":
        if (b.role === "readAloud") parts.push(quote(b.label ? `**${b.label}**\n\n${b.text}` : b.text));
        else if (b.role === "sidebar") parts.push(quote(`**${b.label ?? "Note"}:** ${b.text}`));
        else if (b.role === "caption") parts.push(`*${b.text}*`);
        else parts.push(b.label ? `**${b.label}:** ${b.text}` : b.text);
        break;
      case "statBlock":
        parts.push(`### ${b.title}\n\n` + "```text\n" + b.text.trim() + "\n```");
        break;
      case "table":
        parts.push([b.title ? `**${b.title}**\n` : "", `| ${b.head.map(cell).join(" | ")} |`, `| ${b.head.map(() => "---").join(" | ")} |`, ...b.rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].filter(Boolean).join("\n"));
        break;
      case "image":
        parts.push(`![${b.title}](${fileName(b.fileId)})`);
        break;
      case "flowchart": {
        const id = new Map(b.chart.nodes.map((n, i) => [n.id, `s${i + 1}`]));
        const label = (t: string) => `"${t.replace(/"/g, "'")}"`;
        const lines = ["```mermaid", "flowchart LR", ...b.chart.nodes.map((n) => `  ${id.get(n.id)}[${label(n.title)}]`)];
        for (const e of b.chart.edges) lines.push(`  ${id.get(e.from)} ${e.kind === "clue" ? "-.->" : "-->"}${e.label ? `|${label(e.label)}|` : ""} ${id.get(e.to)}`);
        lines.push("```");
        parts.push(lines.join("\n"));
        break;
      }
    }
  }
  return parts.join("\n\n") + "\n";
}
