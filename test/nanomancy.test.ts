import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  NANOMANCY_EFFECTS,
  NANOMANCY_FIELDS,
  nanomancyDcLabel,
  nanomancyNpcSpecial,
  type NanomancyEffect,
} from "../src/nanomancy";
import { resolveNpcSpecialUse } from "../src/npcSpecialUse";

const root = process.env.WS_ECOSYSTEM_ROOT ?? new URL("../..", import.meta.url).pathname;
const chapterPath = `${root}/rules-api/public/rules-api/latest/chapters/nanomancy.json`;

/** Effect rows of the published chapter: [name, DC, range, stress, actions, effect]. */
function chapterRows(): Array<{ field: string; cells: string[] }> {
  const rows: Array<{ field: string; cells: string[] }> = [];
  let field = "";
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const n = node as { type?: string; rows?: Array<Array<{ text?: string; blocks?: Array<{ text?: string; items?: Array<{ text: string }> }> }>> };
    if (n.type === "table" && n.rows) {
      for (const row of n.rows) {
        const cells = row.slice(0, 6).map((c) =>
          // The text, then its list of outcomes ("Extreme success: ...") as sentences.
          [String(c?.text ?? "").trim(), ...(c?.blocks ?? []).flatMap((b) => [b.text, ...(b.items ?? []).map((i) => i.text)]).filter((t): t is string => !!t?.trim()).map((t) => t.trim().replace(/([^.])$/, "$1."))].join(" ").trim()
        );
        const heading = /^(\w+) Effects$/.exec(cells[0]);
        if (heading && cells[1] === cells[0]) field = heading[1].toLowerCase();
        else if (field && cells.length === 6 && cells[0] && cells[0] !== "Name") rows.push({ field, cells });
      }
    }
    Object.values(node).forEach(walk);
  };
  walk(JSON.parse(readFileSync(chapterPath, "utf8")));
  return rows;
}

const stressText = (e: NanomancyEffect) =>
  e.stressPerAction ? `${e.stressBase} + ${e.stressPerAction} per action used` : String(e.stressBase);

test("the effects table matches the published Nanomancy chapter", { skip: !existsSync(chapterPath) }, () => {
  const rows = chapterRows();
  assert.equal(rows.length, NANOMANCY_EFFECTS.length, rows.map((r) => r.cells[0]).join(", "));
  for (const { field, cells } of rows) {
    const [name, dc, range, stress, actions, text] = cells;
    const e = NANOMANCY_EFFECTS.find((x) => x.name === name);
    assert.ok(e, `missing effect ${name}`);
    assert.equal(e.field, field, name);
    assert.equal(e.dc === "counter" ? "-" : e.dc === "9-nd" ? "9 - ND" : String(e.dc), dc, name);
    assert.equal(e.range, range, name);
    assert.equal(stressText(e), stress.replace(/^\+/, ""), name);
    assert.equal(e.actionLabel, actions, name);
    assert.equal(e.summary, text, name);
  }
});

test("every field has effects and ids are unique", () => {
  for (const field of NANOMANCY_FIELDS) assert.ok(NANOMANCY_EFFECTS.some((e) => e.field === field), field);
  assert.equal(new Set(NANOMANCY_EFFECTS.map((e) => e.id)).size, NANOMANCY_EFFECTS.length);
});

test("an effect as an NPC Special reads its cost and has the NPC roll", () => {
  const crush = NANOMANCY_EFFECTS.find((e) => e.id === "crush")!;
  const special = nanomancyNpcSpecial(crush);
  assert.equal(special.name, "Nanomancy: Crush");
  assert.match(special.effect, /1d12 \+ Mental \+ current Stress vs DC 9/);
  const use = resolveNpcSpecialUse(special);
  assert.equal(use.cost, "1 action");
  assert.equal(use.npcRolls, true);
  const nullify = resolveNpcSpecialUse(nanomancyNpcSpecial(NANOMANCY_EFFECTS.find((e) => e.id === "nullify")!));
  assert.equal(nullify.cost, "Reaction");
  assert.equal(nanomancyDcLabel("9-nd"), "9 - ND");
});

test("effect text with ND worked out", async () => {
  const { nanomancyTextForNd } = await import("../src/nanomancy");
  const text = (id: string, nd: number) => nanomancyTextForNd(NANOMANCY_EFFECTS.find((e) => e.id === id)!.summary, nd);
  assert.equal(text("crush", 3), "Deal 4 damage. If target is Immobile, double the damage dealt.");
  assert.equal(text("exsanguinate", 2), "Give target Bleeding (3).");
  assert.match(text("thermal-bloom", 3), /deal 2 damage/);
  assert.match(text("absolute-zero", 3), /deal 6 damage/);
  assert.match(text("horrifying-hallucinations", 2), /rounds equal to 3\./);
  assert.match(text("hold", 2), /for 2 rounds.*\(DC 8\)/);
  assert.match(text("macabre-puppeteering", 3), /for 3 rounds.*\(DC 7\)/);
  assert.match(text("knit-together", 3), /Heal up to 3 light/);
  assert.match(text("push-pull", 2), /up to 20 ft.*deal 2 damage/);
  assert.match(text("static-burst", 2), /Deal 2 damage to the first and 1 damage.*EMP \(2\)/);
  for (const e of NANOMANCY_EFFECTS) assert.doesNotMatch(nanomancyTextForNd(e.summary, 2), /\bND\b/, e.id);
});

test("quick nanomancer NPC: effects as Specials within free slots, Mental raised", async () => {
  const { withNpcNanomancy, isNanomancyNpcSpecial } = await import("../src/nanomancy");
  const base = { id: "x", version: 1 as const, name: "Adept", tier: 2 as const, type: "human" as const, competencies: { social: 1 }, createdAt: "", updatedAt: "" };
  const out = withNpcNanomancy(base, "physic", () => 0);
  const effects = out.specials!.filter(isNanomancyNpcSpecial);
  assert.equal(effects.length, 2);
  assert.match(effects[0].effect, /^Physic\./);
  assert.doesNotMatch(effects[1].effect, /^Physic\./);
  assert.equal(out.competencies.mental, 3);
  assert.equal(out.competencies.social, 1);
  // One slot left: one effect. Running again adds no duplicates.
  const busy = { ...base, specials: [{ name: "A", effect: "" }, { name: "B", effect: "" }] };
  assert.equal(withNpcNanomancy(busy, "burner").specials!.length, 3);
  const twice = withNpcNanomancy({ ...base, ...out, specials: out.specials!.slice(0, 1) }, "physic", () => 0);
  assert.equal(new Set(twice.specials!.map((s) => s.name)).size, twice.specials!.length);
  assert.equal(withNpcNanomancy({ ...base, tier: 5 }, "kinetic").specials!.length, 3);
});
