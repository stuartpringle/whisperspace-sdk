import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { encounterFromEntry, encounterSize, encounterSummary, encounterToEntry } from "../src/encounter";

const guard = JSON.parse(readFileSync(new URL("../fixtures/npc-record.station-guard.json", import.meta.url), "utf8"));

test("encounterFromEntry reads groups, loot and ambush, and repairs empty competencies", () => {
  const e = encounterFromEntry({
    name: "Dock ambush",
    groups: [
      { npc: { id: "g", record: { ...guard, competencies: [] } }, count: 3, hidden: true },
      { npc: { id: "b", record: { ...guard, name: "Boss", tier: 3 } }, count: 99 },
      { npc: { id: "bad" } },
    ],
    loot: { name: "Crate", rolls: 2, rows: [{ type: "credits", weight: 1, min: 10, max: 20 }] },
    ambush: { ambushers: "npc", severity: 9 },
  });
  assert.equal(e.groups.length, 2);
  assert.deepEqual(e.groups[0].npc.record.competencies, {});
  assert.equal(e.groups[0].hidden, true);
  assert.equal(e.groups[1].count, 16);
  assert.equal(e.loot?.rows.length, 1);
  assert.deepEqual(e.ambush, { ambushers: "npc" });
  assert.equal(encounterSummary(e), `3 × ${guard.name}, 16 × Boss`);
  assert.deepEqual(encounterSize(e), { npcs: 19, maxTier: 3 });
});

test("encounterToEntry round-trips", () => {
  const e = encounterFromEntry({ name: "X", groups: [{ npc: { id: "g", record: guard }, count: 2 }], ambush: { ambushers: "pc", severity: 2 } });
  assert.deepEqual(encounterFromEntry(encounterToEntry(e)), e);
});

import { withMyVersions, type HomebrewItem } from "../src/platformClient";

test("withMyVersions: your copy replaces the original and takes its lists", () => {
  const base = { kind: "item", entry: { name: "X" }, description: null, visibility: "public", editable: false, createdAt: "", updatedAt: "", publishedAt: null } as const;
  const original = { ...base, id: "o", name: "Crate", author: "Sela", owned: false, sourceId: null, lists: [{ id: "L", name: "Docks" }], updatedAt: "2026-12-01T00:00:00Z" } as HomebrewItem;
  const mine = { ...base, id: "m", name: "Crate", author: null, owned: true, editable: true, sourceId: "o", visibility: "private", createdAt: "2026-12-05T00:00:00Z" } as HomebrewItem;
  const other = { ...base, id: "x", name: "Other", author: null, owned: true, sourceId: "gone" } as HomebrewItem;
  const out = withMyVersions([original, mine, other]);
  assert.deepEqual(out.map((i) => i.id), ["m", "x"]);
  assert.deepEqual(out[0].lists, [{ id: "L", name: "Docks" }]);
  assert.deepEqual(out[0].versionOf, { id: "o", name: "Crate", author: "Sela", updated: false });
  const later = withMyVersions([{ ...original, updatedAt: "2026-12-09T00:00:00Z" }, mine]);
  assert.equal(later[0].versionOf?.updated, true, "the original changed after mine was made");
  assert.equal(out[1].versionOf, undefined, "a copy whose original you can't see is just yours");
});

import { handoutFromEntry } from "../src/handout";

test("handoutFromEntry keeps text and https pictures only", () => {
  assert.deepEqual(handoutFromEntry({ name: "Letter", text: "Hi", image: "https://x/npc-media/a.webp" }), { name: "Letter", text: "Hi", image: "https://x/npc-media/a.webp" });
  assert.deepEqual(handoutFromEntry({ name: "", text: "  ", image: "javascript:alert(1)" }), { name: "Handout" });
});

import { parseHandoutText, parseHandoutInline, redactHandoutText, renderHandoutText, handoutFont } from "../src/handoutText";

test("handout text: blocks and inline marks", () => {
  const blocks = parseHandoutText("# Notice\nBy order of **the Port** *Authority*.\nSecond line\n\n> said ||Vance||\n- one\n- two\n1. first\n---\n<b>x</b>");
  assert.deepEqual(blocks.map((b) => b.type), ["h1", "p", "quote", "list", "list", "rule", "p"]);
  assert.equal((blocks[1] as { lines: unknown[] }).lines.length, 2, "line breaks kept inside a paragraph");
  assert.deepEqual(parseHandoutInline("a **b _c_** d"), [{ text: "a " }, { text: "b ", bold: true }, { text: "c", bold: true, italic: true }, { text: " d" }]);
  assert.deepEqual(parseHandoutInline("snake_case_name stays"), [{ text: "snake_case_name stays" }]);
  assert.equal(redactHandoutText("ask ||Vance|| now"), "ask ||█████|| now");
  // Rendering never produces HTML from the text: tags come out as text.
  const h = (tag: string, _p: unknown, ...c: unknown[]) => ({ tag, c });
  const out = JSON.stringify(renderHandoutText(blocks, h));
  assert.ok(out.includes('"<b>x</b>"') && out.includes('"tag":"blockquote"') && !out.includes("Vance"));
  assert.equal(handoutFont("nope").id, "plain");
});
