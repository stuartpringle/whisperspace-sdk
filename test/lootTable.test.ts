import { test } from "node:test";
import assert from "node:assert/strict";
import { lootTableChances, lootTableFromEntry, rollLootTable } from "../src/lootTable";

const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

const table = lootTableFromEntry({
  name: "Dock crate",
  rolls: 3,
  rows: [
    { type: "item", item: { kind: "weapon", ref: "pistol", name: "Pistol" }, weight: 1, min: 1, max: 1 },
    { type: "item", item: { kind: "gear", gearType: "item", ref: "Medkit", name: "Medkit" }, weight: 2, min: 1, max: 3 },
    { type: "credits", weight: 1, min: 50, max: 150 },
    { type: "item", item: { kind: "bogus", name: "Nope" }, weight: 5 },
  ],
});

test("lootTableFromEntry keeps valid rows and clamps numbers", () => {
  assert.equal(table.rows.length, 3);
  assert.equal(table.rolls, 3);
  assert.deepEqual(lootTableChances(table), [0.25, 0.5, 0.25]);
  assert.equal(lootTableFromEntry({ rolls: 99, rows: [] }).rolls, 20);
});

test("rollLootTable picks by weight, merges repeats and adds credits", () => {
  // Roll 1: 0.1*4=0.4 -> Pistol; qty roll. Roll 2: 0.5*4=2 -> Medkit, qty 0.99 -> 3. Roll 3: 0.9*4=3.6 -> credits, 0.5 -> 50+50.
  const result = rollLootTable(table, 3, seq(0.1, 0, 0.5, 0.99, 0.9, 0.5));
  assert.deepEqual(result.items.map((x) => [x.item.name, x.quantity]), [["Pistol", 1], ["Medkit", 3]]);
  assert.equal(result.credits, 100);
  const twice = rollLootTable(table, 2, seq(0.5, 0));
  assert.deepEqual(twice.items.map((x) => [x.item.name, x.quantity]), [["Medkit", 2]]);
  assert.deepEqual(rollLootTable({ ...table, rows: [] }), { items: [], credits: 0 });
});
