import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import {
  NPC_COMPETENCY_IDS,
  NPC_COMPETENCY_LABELS,
  NPC_NATURAL_ATTACK_OPTIONS,
  NPC_SKILL_COMPETENCY,
  NPC_TIER_RULES,
  NPC_TIERS,
  buildNpcNaturalAttack,
  formatNpcWounds,
  listNpcCompetencies,
  npcModifierForSkill,
  npcNaturalAttackOptionForRoll,
  npcSpecialSlotsUsed,
  resolveNpcStats,
  type NpcRecordV1,
  type NpcTier,
} from "../src/npc";
import { validateNpcRecordV1 } from "../src/npcSchema";

const root = process.env.WS_ECOSYSTEM_ROOT ?? new URL("../..", import.meta.url).pathname;
const chapterPath = `${root}/rules-api/public/rules-api/latest/chapters/enemy-npcs-villains-and-monsters.json`;
const skillsPath = `${root}/rules-api/public/rules-api/latest/skills.json`;

async function guard(): Promise<NpcRecordV1> {
  const raw = await readFile(new URL("../fixtures/npc-record.station-guard.json", import.meta.url), "utf-8");
  return JSON.parse(raw);
}

// ---- record validation ------------------------------------------------------

test("the rules' Station Security Guard example is valid with no warnings", async () => {
  const result = validateNpcRecordV1(await guard());
  assert.deepEqual(result, { ok: true, errors: [], warnings: [] });
});

test("structural errors block the record", async () => {
  const bad = { ...(await guard()), tier: 6, type: "dragon", competencies: { hacking: 2 }, extra: true };
  const result = validateNpcRecordV1(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.startsWith("tier must be one of")));
  assert.ok(result.errors.some((e) => e.startsWith("type must be one of")));
  assert.ok(result.errors.includes("competencies.hacking is not allowed"));
  assert.ok(result.errors.includes("extra is not allowed"));
});

test("gear entries need a gearId and natural ones need their own stats", async () => {
  const npc = await guard();
  npc.attacks = [{ source: "gear", name: "Mystery gun" }, { source: "natural", name: "Bite" }];
  npc.armour = [{ source: "natural", name: "Hide" }];
  const result = validateNpcRecordV1(npc);
  assert.equal(result.ok, false);
  assert.deepEqual(result.errors, [
    "attacks[0].gearId is required for gear attacks",
    "attacks[1] natural attacks need useDC and damage",
    "armour[0] natural armour needs protection",
  ]);
});

test("guideline departures warn but do not block", async () => {
  const npc: NpcRecordV1 = {
    ...(await guard()),
    tier: 2,
    type: "fauna",
    competencies: { melee: 3, reflex: 2, physical: 1 },
    attacks: [{ source: "natural", name: "Claw", useDC: 8, damage: 5, range: "Melee", damageType: "Blade" }],
    armour: [{ source: "natural", name: "Chitin", protection: 3 }],
    specials: Array.from({ length: 4 }, (_, i) => ({ name: `S${i}`, effect: "x" })),
  };
  delete npc.tactics;
  const result = validateNpcRecordV1(npc);
  assert.equal(result.ok, true);
  assert.deepEqual(result.warnings, [
    "Tier 2 usually has Competencies +3, +2, +2; this NPC has +3, +2, +1",
    "Claw: damage 5 is outside the Tier 2 guideline of 2–3",
    "Chitin: Protection 3 is outside the Tier 2 guideline of 1–2",
    "4 Special slots used; the rules suggest one for ordinary enemies and at most three",
    "Combat NPCs should have Tactics (one sentence on how it behaves)",
  ]);
});

test("a non-combat NPC needs neither attacks nor tactics", () => {
  const result = validateNpcRecordV1({
    id: "fixer",
    version: 1,
    name: "Mags the Fixer",
    tier: 1,
    type: "human",
    competencies: { social: 2, mental: 1 },
    createdAt: "2026-12-04T00:00:00.000Z",
    updatedAt: "2026-12-04T00:00:00.000Z",
  });
  assert.deepEqual(result, { ok: true, errors: [], warnings: [] });
});

test("Whisper-Touched manifestations: slot costs follow the rules' example", async () => {
  const base = { ...(await guard()), whisperTouched: true };
  // "an NPC normally possessing two Specials could have one free Lesser Manifestation and ...
  //  one Greater Manifestation and one normal Special, or 2 points in a Greater Manifestation with a cost of X"
  const mixed: NpcRecordV1["specials"] = [
    { kind: "unsettling", name: "Unblinking", effect: "Never blinks." },
    { kind: "lesser", name: "Whispers in Your Head", effect: "..." },
    { kind: "greater", name: "Folded Distance", effect: "..." },
    { name: "Opening Strike", effect: "..." },
  ];
  assert.equal(npcSpecialSlotsUsed(mixed), 2);
  assert.equal(npcSpecialSlotsUsed([{ kind: "greater", name: "Visions of the Void", effect: "...", cost: 2 }]), 2);
  assert.deepEqual(validateNpcRecordV1({ ...base, specials: mixed }).errors, []);

  const notTouched = validateNpcRecordV1({ ...base, whisperTouched: false, specials: mixed });
  assert.deepEqual(notTouched.errors, [
    "specials[0] (unsettling manifestation) needs whisperTouched: true",
    "specials[1] (lesser manifestation) needs whisperTouched: true",
    "specials[2] (greater manifestation) needs whisperTouched: true",
  ]);
  for (const type of ["robot", "nanite"] as const) {
    assert.ok(
      validateNpcRecordV1({ ...base, type }).errors.some((e) => e.includes("cannot be Whisper-Touched")),
      `${type} must not be Whisper-Touched`,
    );
  }
  assert.deepEqual(validateNpcRecordV1({ ...base, type: "flora" }).errors, []);
  const badCost = validateNpcRecordV1({ ...base, specials: [{ kind: "lesser", name: "x", effect: "y", cost: 2 }] });
  assert.equal(badCost.ok, false);

  const greedy = validateNpcRecordV1({
    ...base,
    specials: [
      { kind: "lesser", name: "a", effect: "." },
      { kind: "lesser", name: "b", effect: "." },
      { kind: "greater", name: "c", effect: ".", cost: 3 },
      { name: "d", effect: "." },
    ],
  });
  assert.ok(greedy.warnings.includes("4 Special slots used; the rules suggest one for ordinary enemies and at most three"));
  assert.ok(greedy.warnings.includes("2 Lesser Manifestations; a Whisper-Touched NPC gets one for free"));
});

// ---- helpers ----------------------------------------------------------------

test("tier defaults apply unless overridden", async () => {
  const npc = await guard();
  assert.deepEqual(resolveNpcStats(npc), { wounds: { light: 3, moderate: 1, heavy: 0 }, stressLimit: 3, movement: 30 });
  assert.deepEqual(
    resolveNpcStats({ ...npc, wounds: { light: 1, moderate: 0, heavy: 0 }, stressLimit: 9, movement: 40 }),
    { wounds: { light: 1, moderate: 0, heavy: 0 }, stressLimit: 9, movement: 40 },
  );
  assert.equal(formatNpcWounds(NPC_TIER_RULES[1].wounds), "3L / 1M");
  assert.equal(formatNpcWounds(NPC_TIER_RULES[5].wounds), "6L / 3M / 2H");
});

test("PC skills map to Competencies; unlisted ones are +0", async () => {
  const npc = await guard();
  assert.equal(npcModifierForSkill(npc, "weapons_medium"), 2);
  assert.equal(npcModifierForSkill(npc, "evade"), 1);
  assert.equal(npcModifierForSkill(npc, "material_sciences"), 0);
  const all = listNpcCompetencies(npc);
  assert.equal(all.length, 13);
  assert.deepEqual(all.filter((c) => c.listed).map((c) => c.id), ["reflex", "ranged"]);
});

test("natural attack generator matches the rules' Tier 2 predator example", () => {
  assert.equal(npcNaturalAttackOptionForRoll(1).kind, "quick");
  assert.equal(npcNaturalAttackOptionForRoll(4).kind, "standard");
  assert.equal(npcNaturalAttackOptionForRoll(6).kind, "powerful");
  assert.throws(() => npcNaturalAttackOptionForRoll(7));
  // "a Tier 2 predator might have a natural claw attack with DC8, 3 Blade damage"
  const claw = buildNpcNaturalAttack(2, "standard", { name: "Claw", baseDamage: 3, range: "Melee", damageType: "Blade" });
  assert.deepEqual(claw, { name: "Claw", range: "Melee", damageType: "Blade", source: "natural", useDC: 8, damage: 3 });
  assert.equal(buildNpcNaturalAttack(0, "quick", { name: "Nip" }).damage, 1, "damage never drops below 1");
});

// ---- drift checks against the published rules ----------------------------
// These read rules-api's published output from the workspace and fail when the
// rules chapter changes in a way the sdk tables no longer reflect.

type Cell = { text: string };
type Block = { type: string; rows?: Cell[][] };
type Section = { title?: string; content?: Block[]; sections?: Section[] };

function collectTables(node: Section, out: string[][][] = []): string[][][] {
  for (const block of node.content ?? []) {
    if (block.type === "table" && block.rows) out.push(block.rows.map((r) => r.map((c) => c.text.trim())));
  }
  for (const child of node.sections ?? []) collectTables(child, out);
  return out;
}

const haveRules = existsSync(chapterPath) && existsSync(skillsPath);

async function chapterTables() {
  const tables = collectTables(JSON.parse(await readFile(chapterPath, "utf-8")));
  const find = (header: string) => {
    const table = tables.find((t) => t[0]?.includes(header));
    assert.ok(table, `rules chapter has no table with a "${header}" column`);
    return table.slice(1);
  };
  return { find };
}

const WORD_NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4 };

function parseRange(text: string) {
  const plus = text.match(/^(\d+)\+$/);
  if (plus) return { min: Number(plus[1]), max: null };
  const [min, max] = text.split(/[–-]/).map(Number);
  return { min, max: max ?? min };
}

test("tier table matches the rules chapter", { skip: !haveRules && "rules-api output not found" }, async () => {
  const { find } = await chapterTables();
  const tierRows = find("Stress Limit");
  assert.equal(tierRows.length, NPC_TIERS.length);
  for (const [tier, typical, wounds, stress] of tierRows) {
    const rules = NPC_TIER_RULES[Number(tier) as NpcTier];
    assert.equal(rules.typical, typical);
    assert.equal(formatNpcWounds(rules.wounds), wounds.replace(/\s*\/\s*/g, " / "));
    assert.equal(rules.stressLimit, Number(stress));
  }

  for (const [tier, text] of find("Competencies")) {
    const slots = text.split(",").map((part) => {
      const m = part.trim().match(/^(\w+) at \+(\d+)$/i);
      assert.ok(m, `unparsed Competency rating "${part}"`);
      return { rating: Number(m[2]), count: WORD_NUMBERS[m[1].toLowerCase()] };
    });
    assert.deepEqual(NPC_TIER_RULES[Number(tier) as NpcTier].competencies, slots, `Tier ${tier} Competencies`);
  }

  for (const [tier, damage, protection] of find("Typical Natural Attack Damage")) {
    const rules = NPC_TIER_RULES[Number(tier) as NpcTier];
    assert.deepEqual(rules.naturalDamage, parseRange(damage), `Tier ${tier} damage`);
    assert.deepEqual(rules.protection, parseRange(protection), `Tier ${tier} protection`);
  }
});

test("natural attack generator table matches the rules chapter", { skip: !haveRules && "rules-api output not found" }, async () => {
  const { find } = await chapterTables();
  const rows = find("Attack Type");
  assert.equal(rows.length, NPC_NATURAL_ATTACK_OPTIONS.length);
  rows.forEach(([roll, label, dc, damage], i) => {
    const option = NPC_NATURAL_ATTACK_OPTIONS[i];
    assert.deepEqual(roll.split(/[–-]/).map(Number), option.roll);
    assert.equal(option.label, label);
    assert.equal(option.useDC, Number(dc));
    const mod = damage.match(/Base damage\s*([+−-])\s*(\d+)/);
    assert.equal(option.damageModifier, mod ? (mod[1] === "+" ? 1 : -1) * Number(mod[2]) : 0);
  });
});

test("every Competency and every PC skill is covered by the rules' Competency list", { skip: !haveRules && "rules-api output not found" }, async () => {
  const { find } = await chapterTables();
  const rows = find("Covers");
  assert.deepEqual(rows.map(([name]) => name), NPC_COMPETENCY_IDS.map((id) => NPC_COMPETENCY_LABELS[id]));
  const covers = new Map(rows.map(([name, text]) => [name, text.toLowerCase()]));

  const skills = JSON.parse(await readFile(skillsPath, "utf-8"));
  const learned = Object.values(skills.learned ?? {}).flat() as Array<{ id: string; label: string }>;
  const all = [...(skills.inherent ?? []), ...learned] as Array<{ id: string; label: string }>;
  assert.ok(all.length > 40, "expected the full PC skill list");
  for (const skill of all) {
    const competency = NPC_SKILL_COMPETENCY[skill.id];
    assert.ok(competency, `PC skill ${skill.id} has no NPC Competency`);
    const text = covers.get(NPC_COMPETENCY_LABELS[competency])!;
    const label = skill.label.toLowerCase();
    const paren = label.match(/\(([^)]+)\)/)?.[1];
    assert.ok(
      text.includes(label) || (paren !== undefined && text.includes(`(${paren})`)),
      `rules list ${skill.label} under a different Competency than ${NPC_COMPETENCY_LABELS[competency]}`,
    );
  }
  assert.equal(Object.keys(NPC_SKILL_COMPETENCY).length, all.length, "NPC_SKILL_COMPETENCY maps skills the rules no longer have");
});

test("pick-list tables are read from the published rules chapter", { skip: !haveRules && "rules-api output not found" }, async () => {
  const { extractNpcRuleTables } = await import("../src/npcRuleTables");
  const tables = extractNpcRuleTables(JSON.parse(await readFile(chapterPath, "utf-8")));
  assert.equal(tables.specials.length, 12, "d12 Specials");
  assert.equal(tables.tactics.length, 12, "d12 Tactics");
  assert.equal(tables.unsettling.length, 8);
  assert.equal(tables.lesser.length, 8);
  assert.equal(tables.greater.length, 10);
  assert.equal(tables.specials[3].name, "Opening Strike");
  assert.match(tables.specials[3].effect, /Bonus Die/);
  assert.equal(tables.tactics[4].name, "Defensive");
  const visions = tables.greater.find((o) => o.name.startsWith("Visions of the Void"));
  assert.ok(visions?.variableCost, "(X) manifestations are flagged");
  assert.ok(!tables.greater.find((o) => o.name === "Folded Distance")?.variableCost);
  assert.ok(tables.greater.every((o) => o.effect.length > 0));
});

test("buildNpcImagePrompt drafts a subject from the stat block", async () => {
  const { buildNpcImagePrompt } = await import("../src/npc");
  const prompt = buildNpcImagePrompt({
    name: "Dock Warden",
    type: "human",
    faction: "Harbour Authority",
    description: "Grizzled and suspicious",
    attacks: [{ source: "gear", gearId: "pulse-rifle", name: "Pulse Rifle" }],
    armour: [{ source: "natural", name: "" }],
    whisperTouched: true,
  });
  assert.equal(
    prompt.split(". ")[0],
    "Dock Warden, a human or humanoid of the Harbour Authority",
  );
  assert.match(prompt, /Grizzled and suspicious\. Armed with: Pulse Rifle\./);
  assert.doesNotMatch(prompt, /Wearing/, "blank armour names are skipped");
  assert.match(prompt, /Whisper-touched/);
  assert.equal(buildNpcImagePrompt({ name: "", type: "flora" }), "a plant or plant-like organism.");
  const touched = buildNpcImagePrompt({
    name: "Hollow Saint",
    type: "human",
    whisperTouched: true,
    specials: [
      { name: "Opening Strike", effect: "Gain +1 Bonus Die to the first attack made during combat." },
      { name: "Wrong Shadow", effect: "Its shadow sometimes moves independently.", kind: "unsettling" },
      { name: "Out of Step", effect: "1 reaction. ...", kind: "lesser" },
      { name: "Unsettling Presence (X)", effect: "...", kind: "greater", cost: 2 },
    ],
  });
  assert.match(touched, /its strangeness: Wrong Shadow \(Its shadow sometimes moves independently\)/);
  assert.match(touched, /hint at its Whisperspace powers: Out of Step, Unsettling Presence\./);
  assert.doesNotMatch(touched, /Opening Strike|subtly wrong in an uncanny way/, "plain Specials and the generic line are left out");
});
