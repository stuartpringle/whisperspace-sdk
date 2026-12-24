import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  EMPATHIC_ABILITIES,
  EMPATH_PATHS,
  empathFeatName,
  empathPathForFeat,
  empathyNpcSpecial,
  isEmpathyNpcSpecial,
  withNpcEmpathy,
} from "../src/empathy";
import { resolveNpcSpecialUse } from "../src/npcSpecialUse";

const root = process.env.WS_ECOSYSTEM_ROOT ?? new URL("../..", import.meta.url).pathname;
const chapterPath = `${root}/rules-api/public/rules-api/latest/chapters/empaths.json`;

type Cell = { text?: string; blocks?: Array<{ type: string; text?: string; items?: Array<{ text?: string }> }> };
const cellText = (c: Cell) =>
  [
    String(c.text ?? "").trim(),
    ...(c.blocks ?? []).flatMap((b) =>
      b.type === "list" ? (b.items ?? []).map((i) => `• ${String(i.text ?? "").trim()}`) : b.type === "paragraph" ? [String(b.text ?? "").trim()] : []
    ),
  ]
    .filter(Boolean)
    .join("\n");

function chapterRows() {
  const rows: Array<{ path: string; cells: string[] }> = [];
  let path = "";
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const n = node as { type?: string; rows?: Cell[][] };
    if (n.type === "table" && n.rows) {
      for (const row of n.rows) {
        const first = String(row[0]?.text ?? "");
        const heading = /^(\w+) Empathic Abilities$/.exec(first);
        if (heading) path = heading[1].toLowerCase();
        else if (path && first && first !== "Name") rows.push({ path, cells: row.slice(0, 5).map(cellText) });
      }
    }
    Object.values(node).forEach(walk);
  };
  walk(JSON.parse(readFileSync(chapterPath, "utf8")));
  return rows;
}

test("the abilities table matches the published Empaths chapter", { skip: !existsSync(chapterPath) }, () => {
  const rows = chapterRows();
  assert.equal(rows.length, EMPATHIC_ABILITIES.length);
  for (const { path, cells } of rows) {
    const [name, dc, range, actions, text] = cells;
    const a = EMPATHIC_ABILITIES.find((x) => x.name === name);
    assert.ok(a, `missing ${name}`);
    assert.deepEqual([a.path, a.dc, a.range, a.actionLabel, a.text], [path, dc, range, actions, text], name);
  }
});

test("every path has abilities; feat names old and new map to paths", () => {
  for (const path of EMPATH_PATHS) assert.ok(EMPATHIC_ABILITIES.some((a) => a.path === path));
  assert.equal(empathFeatName("reader"), "Empath: Reader");
  assert.equal(empathPathForFeat("Empath: Pusher"), "pusher");
  assert.equal(empathPathForFeat("vessel"), "vessel");
  assert.equal(empathPathForFeat("Haggler"), undefined);
});

test("abilities as NPC Specials: cost read, passives have none, quick empath fills slots", () => {
  const read = resolveNpcSpecialUse(empathyNpcSpecial(EMPATHIC_ABILITIES.find((a) => a.id === "read-motive")!));
  assert.equal(read.cost, "1 action");
  assert.equal(read.npcRolls, true);
  const sense = empathyNpcSpecial(EMPATHIC_ABILITIES.find((a) => a.id === "sense-violence")!);
  assert.equal(resolveNpcSpecialUse(sense).cost, null);
  const base = { id: "x", version: 1 as const, name: "Whisperer", tier: 3 as const, type: "human" as const, competencies: {}, specials: [{ name: "Old trick", effect: "" }], createdAt: "", updatedAt: "" };
  const out = withNpcEmpathy(base, "pusher");
  assert.equal(out.specials!.filter(isEmpathyNpcSpecial).length, 2);
  assert.equal(out.specials!.length, 3);
  assert.equal(out.competencies.social, 3);
  assert.equal(withNpcEmpathy({ ...base, ...out }, "pusher").specials!.length, 3);
});

test("an ability's DC with the stress and Composure of the moment", async () => {
  const { empathyDc, EMPATHIC_ABILITIES } = await import("../src/empathy");
  const at = { stress: 2, targetStress: 3 };
  assert.deepEqual(["10", "8 + stress", "12 - target’s stress", "6 + target’s stress", "-"].map((dc) => empathyDc(dc, at)), [10, 10, 9, 9, null]);
  assert.equal(empathyDc("10", { ...at, composure: 2 }), 12);
  for (const a of EMPATHIC_ABILITIES) assert.equal(empathyDc(a.dc, at) === null, a.actionMax === 0, a.name);
});

test("check dice: bonus keeps the highest, penalty the lowest", async () => {
  const { rollCheckDice } = await import("../src/roll");
  const seq = (...n: number[]) => () => (n.shift()! - 1) / 12;
  assert.deepEqual(rollCheckDice(0, seq(7)), { dice: [7], kept: 7 });
  assert.deepEqual(rollCheckDice(2, seq(3, 11, 5)), { dice: [3, 11, 5], kept: 11 });
  assert.deepEqual(rollCheckDice(-3, seq(3, 11, 5)), { dice: [3, 11, 5], kept: 3 });
});
