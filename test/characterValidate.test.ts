import assert from "node:assert/strict";
import { test } from "node:test";
import { validateCharacterRecordV1 } from "../src/validate.ts";

const base = {
  id: "c1",
  name: "Test",
  attributes: { phys: 1, ref: 0, soc: 0, ment: 0 },
  skills: { athletics: 2 },
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  version: 1,
};

test("accepts the fields the builder saves (armour list, equipped id, nanomancy)", () => {
  const result = validateCharacterRecordV1({
    ...base,
    armours: [{ id: "a1", name: "Vest", protection: 2, durability: { current: 3, max: 3 } }],
    equippedArmourId: "a1",
    nanomancy: { primaryField: "burner", knownEffects: ["Ignite"], preferredND: 2 },
    inventory: [{ type: "item", name: "Medkit", quantity: 1 }],
    tags: ["crew"],
  });
  assert.deepEqual(result.errors, []);
});

test("rejects what the server rejects", () => {
  const result = validateCharacterRecordV1({
    ...base,
    surprise: true,
    skills: { athletics: "2" },
    inventory: [{ type: "gadget" }],
    nanomancy: { primaryField: "pyro" },
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("surprise is not allowed"));
  assert.ok(result.errors.includes("skills.athletics must be a number"));
  assert.ok(result.errors.some((e) => e.startsWith("inventory[0].type must be one of")));
  assert.ok(result.errors.some((e) => e.startsWith("nanomancy.primaryField must be one of")));
});

test("missing required fields are reported", () => {
  const { id: _id, ...rest } = base;
  assert.ok(validateCharacterRecordV1(rest).errors.includes("id is required"));
});

test("undefined fields count as absent, as they are when the record is sent as JSON", () => {
  assert.deepEqual(validateCharacterRecordV1({ ...base, armour: undefined, learningFocus: undefined }).errors, []);
  assert.ok(validateCharacterRecordV1({ ...base, id: undefined }).errors.includes("id is required"));
});
