import { test } from "node:test";
import assert from "node:assert/strict";
import { CREATOR_BADGE, CREATOR_KIT_LIVE, creatorBadgeSvg, creatorNotice, moduleFooterText, srdCredit } from "../src/creatorKit";
import { moduleDocument } from "../src/moduleDocument";

test("footer line", () => {
  assert.equal(moduleFooterText("The Dock Job", "1.2"), "The Dock Job · v1.2 · Made with Whisperspace · whisperspace.com");
  assert.equal(moduleFooterText("The Dock Job", "v2"), "The Dock Job · v2 · Made with Whisperspace · whisperspace.com");
  assert.equal(moduleFooterText("The Dock Job", null), "The Dock Job · Made with Whisperspace · whisperspace.com");
});

test("notice and credit name the product, its creator and the licensor", () => {
  assert.match(creatorNotice("The Dock Job", "Sela"), /^The Dock Job is an independent production by Sela and is not affiliated with Stuart Pringle\. It uses the Whisperspace Badge Licence 1\.0\./);
  assert.match(srdCredit(), /Whisperspace System Reference Document 1\.0 .*CC BY 4\.0/);
});

test("the badge: one SVG in one ink", () => {
  assert.ok(CREATOR_BADGE.width > 150 && CREATOR_BADGE.height > 50);
  const svg = creatorBadgeSvg("#fff");
  assert.match(svg, /^<svg [^>]*viewBox="0 0 [\d.]+ [\d.]+"/);
  assert.equal(svg.match(/fill="#fff"/g)?.length, CREATOR_BADGE.paths.length);
});

test("the notice waits for CREATOR_KIT_LIVE", () => {
  const doc = moduleDocument({ title: "T", author: "A", module: { sections: [] }, npcs: new Map(), homebrew: new Map(), notice: true });
  assert.equal(doc.blocks.some((b) => b.kind === "heading" && b.text === "Credits"), CREATOR_KIT_LIVE);
});
