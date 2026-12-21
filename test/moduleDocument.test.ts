import { test } from "node:test";
import assert from "node:assert/strict";
import { moduleDocument, moduleDocumentToMarkdown, moduleFlowchart, type ModuleDocHomebrew, type ModuleDocNpc } from "../src/moduleDocument";
import type { ModuleDetails } from "../src/platformClient";

const module: ModuleDetails = {
  blurb: "A job at the docks.",
  length: "oneshot",
  synopsis: "The cargo is alive.",
  hooks: [{ id: "h1", text: "A fixer calls.", handoutId: "ho" }],
  tools: ["paths", "clocks", "mapkey"],
  clocks: [{ id: "c1", name: "Alarm", size: 6, everyRounds: 2 }],
  files: [{ id: "m1", kind: "map", name: "dock.png", mime: "image/png", bytes: 10, width: 100, height: 50, pins: [{ id: "p1", x: 0.5, y: 0.5, sectionId: "s2" }, { id: "p2", x: 0.1, y: 0.1, label: "Crane" }] }],
  sections: [
    { id: "s1", title: "Briefing", blocks: [{ id: "b1", type: "readAloud", text: "Rain on the glass." }, { id: "b2", type: "member", member: { type: "npc", id: "n1" } }], leads: [{ to: "s2" }, { to: "s3", if: "they talk" }] },
    { id: "s2", title: "The Dock", blocks: [{ id: "b3", type: "clue", text: "A torn | manifest", to: "s3" }, { id: "b4", type: "file", fileId: "m1" }, { id: "b5", type: "member", member: { type: "homebrew", id: "rt" } }] },
    { id: "s3", title: "Way Out", blocks: [{ id: "b6", type: "text", text: "They leave." }, { id: "b7", type: "member", member: { type: "homebrew", id: "gun" } }] },
    { id: "s4", title: "Lost room", blocks: [] },
  ],
};
// s3 leads nowhere, so it runs on to s4: everything is reached.
const npcs = new Map<string, ModuleDocNpc>([["n1", { record: { name: "Vex", tier: 2 } as any, statBlock: "Name: Vex\nTier: 2\nWounds: 3" }]]);
const homebrew = new Map<string, ModuleDocHomebrew>([
  ["ho", { kind: "handout", name: "Note", entry: { name: "Note", text: "Meet me at 9." } }],
  ["rt", { kind: "rolltable", name: "Weather", entry: { name: "Weather", rows: [{ weight: 3, text: "Rain" }, { weight: 3, text: "Fog" }] } }],
  ["gun", { kind: "weapon", name: "Dock Gun", entry: { name: "Dock Gun", description: "Loud." } }],
]);

test("document: order, roles, map key, appendices", () => {
  const doc = moduleDocument({ title: "Dock Job", author: "Sam", module, npcs, homebrew });
  const headings = doc.blocks.filter((b) => b.kind === "heading" && b.level < 3).map((b) => (b as any).text);
  assert.deepEqual(headings, ["Dock Job", "For the GM", "Ways in", "How it fits together", "Clocks", "Briefing", "The Dock", "Way Out", "Lost room", "NPCs", "Gear and feats"]);
  assert.equal(doc.byline, "By Sam · One-shot");
  const texts = doc.blocks.filter((b) => b.kind === "text") as any[];
  assert.ok(texts.some((t) => t.role === "readAloud" && t.label === "Handout: Note" && t.text === "Meet me at 9."));
  assert.ok(texts.some((t) => t.role === "caption" && t.text === "On the map: dock.png 1"));
  assert.ok(texts.some((t) => t.role === "sidebar" && t.label === "Where next" && t.text.includes("Way Out, if they talk")));
  const image = doc.blocks.find((b) => b.kind === "image") as any;
  assert.deepEqual(image.pins.map((p: any) => p.text), ["1 · The Dock", "2 · Crane"]);
  const tables = doc.blocks.filter((b) => b.kind === "table") as any[];
  assert.deepEqual(tables.find((t) => t.title === "dock.png: key").rows, [["1", "The Dock"], ["2", "Crane"]]);
  assert.deepEqual(tables.find((t) => t.title === "Weather").rows, [["1–3", "Rain"], ["4–6", "Fog"]]);
  const stat = doc.blocks.find((b) => b.kind === "statBlock") as any;
  assert.equal(stat.text, "Tier: 2\nWounds: 3");
  assert.ok(texts.some((t) => t.text === "Appears in: Briefing"));
  assert.ok(!doc.blocks.some((b) => b.kind === "heading" && b.text === "Maps and pictures"), "a shown map isn't repeated");
});

test("document: tools off hide clues, leads, clocks, pins", () => {
  const doc = moduleDocument({ title: "T", module: { ...module, tools: [] }, npcs, homebrew });
  assert.ok(!doc.blocks.some((b) => b.kind === "flowchart" || (b.kind === "text" && (b.label === "Clue" || b.label === "Where next"))));
  assert.ok(!doc.blocks.some((b) => b.kind === "heading" && b.text === "Clocks"));
  assert.equal((doc.blocks.find((b) => b.kind === "image") as any).pins.length, 0);
});

test("flowchart columns by distance from the start", () => {
  const chart = moduleFlowchart(module);
  assert.deepEqual(chart.nodes.map((n) => [n.title, n.col, n.row]), [["Briefing", 0, 0], ["The Dock", 1, 0], ["Way Out", 1, 1], ["Lost room", 2, 0]]);
  assert.deepEqual(chart.edges.map((e) => `${e.from}>${e.to}:${e.kind}`), ["s1>s2:lead", "s1>s3:lead", "s2>s3:clue", "s3>s4:next"]);
  const skip = moduleFlowchart({ sections: [{ id: "a", title: "A", blocks: [], leads: [{ to: "c" }] }, { id: "b", title: "B", blocks: [], leads: [{ to: "c" }] }, { id: "c", title: "C", blocks: [] }] });
  assert.deepEqual(skip.nodes.map((n) => [n.col, !!n.unreached]), [[0, false], [2, true], [1, false]]);
});

test("markdown", () => {
  const md = moduleDocumentToMarkdown(moduleDocument({ title: "Dock Job", module, npcs, homebrew }), (id) => `files/${id}.png`);
  assert.match(md, /^# Dock Job\n/);
  assert.match(md, /> Rain on the glass\./);
  assert.match(md, /A torn \\\| manifest|A torn \| manifest/);
  assert.match(md, /!\[dock\.png\]\(files\/m1\.png\)/);
  assert.match(md, /```mermaid\nflowchart LR\n/);
  assert.match(md, /s1 -->\|"they talk"\| s3/);
  assert.match(md, /### Vex\n\n```text\nTier: 2/);
  assert.match(md, /\| 1–3 \| Rain \|/);
});

test("document: official entries show like homebrew (loot inline, gear in the appendix)", () => {
  const withOfficial: ModuleDetails = {
    sections: [{ id: "s1", title: "Stall", blocks: [
      { id: "a", type: "member", member: { type: "official", id: "weapon:assault-rifle" } },
      { id: "b", type: "member", member: { type: "official", id: "loottable:dock-crates" } },
      { id: "c", type: "member", member: { type: "official", id: "feat:missing" } },
    ] }],
  };
  const official = new Map<string, ModuleDocHomebrew>([
    ["weapon:assault-rifle", { kind: "weapon", name: "Assault Rifle", entry: { name: "Assault Rifle", description: "Standard issue." } }],
    ["loottable:dock-crates", { kind: "loottable", name: "Dock crates", entry: { name: "Dock crates", rolls: 1, rows: [{ type: "credits", weight: 1, min: 10, max: 10 }] } }],
    ["feat:quick-draw", { kind: "feat", name: "Quick Draw", entry: { name: "Quick Draw", effect: "Draw fast." } }],
  ]);
  const doc = moduleDocument({ title: "Shop", module: withOfficial, npcs: new Map(), homebrew: new Map(), official });
  const texts = doc.blocks.map((b) => ("text" in b ? b.text : "title" in b ? b.title : ""));
  assert.ok(texts.includes("Weapon: Assault Rifle (see Gear and feats)"));
  assert.ok(doc.blocks.some((b) => b.kind === "table" && b.title === "Dock crates"), "loot printed where it's used");
  const appendix = doc.blocks.slice(doc.blocks.findIndex((b) => b.kind === "heading" && b.text === "Gear and feats"));
  assert.deepEqual(appendix.filter((b) => b.kind === "heading").map((b) => (b as { text: string }).text), ["Gear and feats", "Assault Rifle (Weapon)", "Quick Draw (Feat)"]);
});

test("official keys", async () => {
  const { officialKey, parseOfficialKey, officialKeyName } = await import("../src/platformClient");
  assert.equal(officialKey("weapon", "heavy_rifle"), "weapon:heavy_rifle");
  assert.deepEqual(parseOfficialKey("feat:quick-draw"), { kind: "feat", id: "quick-draw" });
  assert.equal(parseOfficialKey("pregen:x"), null);
  assert.equal(parseOfficialKey("weapon:a b"), null);
  assert.equal(officialKeyName("weapon:heavy_rifle"), "Heavy rifle");
});
