import { test } from "node:test";
import assert from "node:assert/strict";
import { moduleFacts } from "../src/platformClient";

test("module facts read length, enemy tiers and players", () => {
  assert.equal(moduleFacts({ length: "oneshot", tierMin: 1, tierMax: 3, playersMin: 3, playersMax: 5 }), "One-shot · Enemy tier 1–3 · 3–5 players");
  assert.equal(moduleFacts({ playersMin: 4 }), "4 players");
  assert.equal(moduleFacts({}), "");
  assert.equal(moduleFacts({ length: "oneshot", mature: true, aiUse: "some" }), "Mature · One-shot · Contains AI-generated content");
  assert.equal(moduleFacts({ mature: false }), "");
  assert.equal(moduleFacts({ length: "oneshot", aiUse: "none", aiNote: "ignored" }), "One-shot · Made without AI");
  assert.equal(moduleFacts({ aiUse: "some", aiNote: " Two battle maps " }), "Contains AI-generated content (Two battle maps)");
  assert.equal(moduleFacts({ aiUse: "some" }), "Contains AI-generated content");
});
