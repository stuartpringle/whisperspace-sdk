import assert from "node:assert/strict";
import test from "node:test";
import { findLore, loreLinkParts, loreLinksAsText, missingLore } from "../src/lore";
import { parseHandoutInline, parseHandoutText, redactHandoutText, renderHandoutText } from "../src/handoutText";
import { moduleDocument } from "../src/moduleDocument";
import { moduleTexts } from "../src/moduleBlocks";
import type { ModuleDetails } from "../src/platformClient";

const module: ModuleDetails = {
  synopsis: "[[Vex]] lies.",
  hooks: [{ id: "h", text: "A note from [[The Drift|the docks]]." }],
  clocks: [{ id: "c", name: "Alarm", size: 4, whenFull: "[[Patrol]] arrives" }],
  tools: ["clocks", "paths"],
  lore: [
    { id: "l1", name: "Vex", text: "Works for [[Marn]].", shown: false },
    { id: "l2", name: "The Drift", text: "Old docks.", shown: true },
  ],
  sections: [{ id: "s", title: "Bar", blocks: [{ id: "a", type: "readAloud", text: "**[[Vex|A stranger]]** waves." }, { id: "b", type: "clue", text: "[[ vex ]]'s key" }] }],
};

test("links are found, matched by name whatever the case and spacing, and listed when nothing's written", () => {
  assert.deepEqual(loreLinkParts("See [[Vex|her]] now"), ["See ", { name: "Vex", label: "her" }, " now"]);
  assert.equal(findLore(module.lore!, "the  drift")?.id, "l2");
  assert.deepEqual(missingLore(moduleTexts(module), module.lore!), ["Patrol", "Marn"]);
  assert.equal(loreLinksAsText("[[Vex|A stranger]] waves"), "A stranger waves");
});

test("formatted text: a link inside bold keeps both; plain words unless the app links it", () => {
  assert.deepEqual(parseHandoutInline("**[[Vex|A stranger]]** waves"), [{ text: "A stranger", lore: "Vex", bold: true }, { text: " waves" }]);
  const h = (tag: string, _p: unknown, ...c: string[]) => `<${tag}>${c.join("")}</${tag}>`;
  const text = parseHandoutText("**[[Vex|A stranger]]** waves");
  assert.deepEqual(renderHandoutText<string>(text, h), renderHandoutText<string>(parseHandoutText("**A stranger** waves"), h), "plain words by default");
  assert.match(renderHandoutText<string>(text, h, (name, words) => `<a>${name}:${words}</a>`).join(""), /<a>Vex:A stranger<\/a>/);
});

test("what players receive has no entry names, only the words shown", () => {
  assert.equal(redactHandoutText("[[Vex the traitor|A stranger]] hides ||the [[Key]]||."), "A stranger hides ||███████||.");
});

test("the module's document: a Lore appendix, links as words (or kept for the caller)", () => {
  const input = { title: "Job", module, npcs: new Map(), homebrew: new Map() };
  const doc = moduleDocument(input);
  assert.doesNotMatch(JSON.stringify(doc.blocks), /\[\[[A-Za-z ]/);
  const at = doc.blocks.findIndex((b) => b.kind === "heading" && b.text === "Lore");
  assert.deepEqual(doc.blocks.slice(at + 1, at + 6).map((b) => ("text" in b ? b.text : b.kind)), ["The Drift", "Players know this.", "Old docks.", "Vex", "Works for Marn."]);
  assert.ok(JSON.stringify(moduleDocument({ ...input, keepLoreLinks: true }).blocks).includes("[[Vex|A stranger]]"));
});
