import { test } from "node:test";
import assert from "node:assert/strict";
import { rollRowsFromText, rollRollTable, rollTableDie, rollTableFromEntry, rollTableRanges, rollTableToEntry, weightedIndex } from "../src/rollTable";

const d6 = rollTableFromEntry({ name: "Rumours", rows: [{ weight: 3, text: "Bribes" }, { weight: 1, text: "Ghost ship" }, { weight: 2, text: "  Strike  " }, { weight: 0, text: "dropped" }, { text: "" }] });

test("entries keep good rows (trimmed) and read as a die when the weights add up to one", () => {
  assert.deepEqual(d6.rows.map((r) => r.text), ["Bribes", "Ghost ship", "Strike"]);
  assert.equal(rollTableDie(d6), 6);
  assert.deepEqual(rollTableRanges(d6), ["1–3", "4", "5–6"]);
  assert.deepEqual(rollTableFromEntry(rollTableToEntry(d6)), d6);
});

test("d100 ranges read 01–15 … 00; other totals show chances", () => {
  assert.deepEqual(rollTableRanges({ rows: [{ weight: 15, text: "a" }, { weight: 85, text: "b" }] }), ["01–15", "16–00"]);
  assert.deepEqual(rollTableRanges({ rows: [{ weight: 1, text: "a" }, { weight: 4, text: "b" }] }), ["20%", "80%"]);
});

test("a die roll lands on the row its face falls in", () => {
  const face = (n: number) => () => (n - 1) / 6;
  assert.equal(rollRollTable(d6, face(3))?.row.text, "Bribes");
  assert.equal(rollRollTable(d6, face(4))?.row.text, "Ghost ship");
  const r = rollRollTable(d6, face(6));
  assert.equal(r?.row.text, "Strike");
  assert.equal(r?.face, 6);
  assert.equal(r?.die, 6);
});

test("weighted rolls without a die, and empty tables", () => {
  const odd = { rows: [{ weight: 1, text: "a" }, { weight: 4, text: "b" }] };
  assert.equal(rollRollTable(odd, () => 0.1)?.row.text, "a");
  assert.equal(rollRollTable(odd, () => 0.5)?.face, null);
  assert.equal(rollRollTable({ rows: [] }), null);
  assert.equal(weightedIndex([0, 0]), -1);
  assert.equal(weightedIndex([1, 1], () => 0.999), 1);
});

test("pasted lines: die ranges become weights, other lines weigh 1", () => {
  assert.deepEqual(rollRowsFromText("1–3. Bribes\n4: Ghost ship\n\n5-6 Strike\n- A plain bullet\n96–00 Jackpot"), [
    { weight: 3, text: "Bribes" },
    { weight: 1, text: "Ghost ship" },
    { weight: 2, text: "Strike" },
    { weight: 1, text: "A plain bullet" },
    { weight: 5, text: "Jackpot" },
  ]);
});
