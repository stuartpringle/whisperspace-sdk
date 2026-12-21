import assert from "node:assert/strict";
import { test } from "node:test";
import { contentAiLabel, contentHasAi } from "../src/contentAi.ts";
import { validateNpcRecordV1 } from "../src/npcSchema.ts";

test("the AI label says what was made with AI", () => {
  assert.equal(contentAiLabel({}), null);
  assert.equal(contentAiLabel({ aiUse: "some" }), "Made with AI");
  assert.equal(contentAiLabel({ aiUse: "some", aiNote: "names" }), "Made with AI (names)");
  assert.equal(contentAiLabel({ aiMade: { statBlock: true, pictures: true } }), "Made with AI (stat block drafted by AI; pictures drawn by AI)");
  assert.equal(contentHasAi({ aiMade: {} }), false);
});

test("NPC records take aiUse and a short aiNote", () => {
  const base = { id: "a", version: 1, name: "A", tier: 1, type: "human", competencies: {}, createdAt: "x", updatedAt: "x" };
  assert.ok(validateNpcRecordV1({ ...base, aiUse: "some", aiNote: "the description" }).ok);
  assert.ok(!validateNpcRecordV1({ ...base, aiUse: "lots" }).ok);
  assert.ok(!validateNpcRecordV1({ ...base, aiUse: "some", aiNote: "x".repeat(201) }).ok);
});
