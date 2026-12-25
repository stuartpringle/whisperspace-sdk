import assert from "node:assert/strict";
import { test } from "node:test";
import { cyberwareLoad, implantDurability, isInstalledImplant, isRunningImplant } from "../src/cyberware.ts";
import { splitList } from "../src/splitList.ts";
import { npcFromStatBlockText } from "../src/npcStatBlock.ts";

test("cyberware counts while it runs: installed, booted, not broken", () => {
  const on = { type: "cyberware", tier: 2, cyber: { installed: true, booted: true } };
  const inventory = [on, { ...on, cyber: { installed: true } }, { ...on, cyber: { ...on.cyber, damage: 4 } }, { type: "cyberware", tier: 3 }, { type: "item", tier: 9 }];
  assert.deepEqual(inventory.map(isRunningImplant), [true, false, false, false, false]);
  assert.deepEqual(inventory.map(isInstalledImplant), [true, true, true, false, false]);
  assert.deepEqual(cyberwareLoad({ inventory, skills: { cybernetics: 1 } }), { total: 2, rank: 1 });
  assert.deepEqual(implantDurability({ tier: 3, cyber: { damage: 1 } }), { current: 5, max: 6 });
});

test("a list keeps what's in brackets together, in a pasted stat block too", () => {
  assert.deepEqual(splitList("Two-Handed, Resist (Ballistic 1, Blade 1),, Crit (Stun (1))"), ["Two-Handed", "Resist (Ballistic 1, Blade 1)", "Crit (Stun (1))"]);
  const { record } = npcFromStatBlockText("Brute\nTier 2 Human\nArmour\nPlate: Protection 2, Durability 4, Resist (Ballistic 1, Blade 1)");
  assert.deepEqual(record?.armour?.[0]?.keywords, ["Resist (Ballistic 1, Blade 1)"]);
});
