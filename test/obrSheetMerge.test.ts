import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeObrSheetIntoCharacterRecord, toCharacterRecordV1FromObrSheet } from "../src/obr.ts";

const builder = {
  id: "c1", name: "Aster", background: "Dock kid", motivation: "Find her brother", tags: ["campaign-a"],
  attributes: { phys: 1, ref: 2, soc: 0, ment: 1 }, skills: { stealth: 2 },
  weapons: [{ id: "w1", name: "Pistol", gameplayEffects: ["quickdraw+1"] }],
  armours: [{ id: "a1", name: "Vest", gameplayEffects: ["cool_under_fire+1"] }], armour: { id: "a1", name: "Vest", gameplayEffects: ["cool_under_fire+1"] }, equippedArmourId: "a1",
  inventory: [{ name: "Medkit", gameplayEffects: ["heal+1"] }], feats: [{ name: "Military Discipline", gameplayEffects: ["cuf+1"] }],
  credits: 100, notes: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z", version: 1,
} as any;

test("the sheet's fields win; background, motivation, tags and gear effects stay", () => {
  const sheet = { name: "Aster", attributes: { phys: 1, ref: 3, soc: 0, ment: 1 }, skills: { stealth: 3 }, stress: {}, wounds: {},
    weapons: [{ id: "w1", name: "Pistol", ammo: 3 }], armours: [{ id: "a1", name: "Vest", durability: 2 }], equippedArmourId: "a1",
    inventory: [{ name: "Medkit" }, { name: "Rope" }], feats: [{ name: "Military Discipline" }], credits: 40, notes: "Owes Vex" } as any;
  const merged = mergeObrSheetIntoCharacterRecord(builder, toCharacterRecordV1FromObrSheet(sheet, { id: "c1" })) as any;
  assert.equal(merged.background, "Dock kid");
  assert.equal(merged.motivation, "Find her brother");
  assert.deepEqual(merged.tags, ["campaign-a"]);
  assert.equal(merged.createdAt, "2026-01-01T00:00:00Z");
  assert.equal(merged.attributes.ref, 3);
  assert.equal(merged.skills.stealth, 3);
  assert.equal(merged.credits, 40);
  assert.equal(merged.notes, "Owes Vex");
  assert.deepEqual(merged.weapons[0], { id: "w1", name: "Pistol", ammo: 3, gameplayEffects: ["quickdraw+1"] });
  assert.deepEqual(merged.armours[0].gameplayEffects, ["cool_under_fire+1"]);
  assert.deepEqual(merged.armour.gameplayEffects, ["cool_under_fire+1"]);
  assert.deepEqual(merged.inventory.map((i: any) => i.gameplayEffects), [["heal+1"], undefined]);
  assert.deepEqual(merged.feats[0].gameplayEffects, ["cuf+1"]);
});
