import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { NPC_TIERS, npcExpectedCompetencyRatings, type NpcRecordV1 } from "../src/npc";
import { validateNpcRecordV1 } from "../src/npcSchema";
import { extractNpcRuleTables } from "../src/npcRuleTables";
import { NPC_TEMPLATES, npcFromTemplate } from "../src/npcTemplates";
import { npcFromStatBlockText, npcToStatBlockText } from "../src/npcStatBlock";
import type { NpcGearData } from "../src/npcGear";

const root = process.env.WS_ECOSYSTEM_ROOT ?? new URL("../..", import.meta.url).pathname;
const latest = `${root}/rules-api/public/rules-api/latest`;
const haveRules = existsSync(`${latest}/chapters/enemy-npcs-villains-and-monsters.json`) && existsSync(`${latest}/weapons.json`);
const load = () => {
  const tables = extractNpcRuleTables(JSON.parse(readFileSync(`${latest}/chapters/enemy-npcs-villains-and-monsters.json`, "utf8")));
  const gear: NpcGearData = { weapons: JSON.parse(readFileSync(`${latest}/weapons.json`, "utf8")).weapons, armour: JSON.parse(readFileSync(`${latest}/armour.json`, "utf8")).armor };
  return { tables, gear };
};
const guard: NpcRecordV1 = JSON.parse(readFileSync(new URL("../fixtures/npc-record.station-guard.json", import.meta.url), "utf8"));

test("every template makes a valid NPC at every tier, with published gear, the chapter's Specials and Tactics", { skip: !haveRules && "rules-api output not found" }, () => {
  const { tables, gear } = load();
  for (const template of NPC_TEMPLATES) {
    for (const tier of NPC_TIERS) {
      const npc = npcFromTemplate(template, tier, { tables, gear, id: "x" });
      const check = validateNpcRecordV1(npc);
      assert.ok(check.ok, `${template.id} T${tier}: ${JSON.stringify(check)}`);
      const ratings = Object.values(npc.competencies).sort((a, b) => b! - a!);
      assert.deepEqual(ratings, npcExpectedCompetencyRatings(tier), `${template.id} T${tier} ratings`);
      for (const a of npc.attacks ?? []) if (a.source === "gear") assert.ok(gear.weapons.some((w) => w.id === a.gearId), `${template.id}: weapon ${a.gearId}`);
      for (const a of npc.armour ?? []) if (a.source === "gear") assert.ok(gear.armour.some((w) => w.id === a.gearId), `${template.id}: armour ${a.gearId}`);
      assert.equal(npc.specials?.length ?? 0, Math.min(template.specials.length, tier >= 4 ? 2 : 1), `${template.id} T${tier}: Specials found in the chapter`);
      assert.ok(npc.tactics?.text, `${template.id}: tactic ${template.tactics} in the chapter`);
    }
  }
});

test("the rulebook's example stat block reads in as the example NPC", { skip: !haveRules && "rules-api output not found" }, () => {
  const { gear } = load();
  const pasted = `## Example NPC: Station Security Guard

**Tier:** 1
**Type/Faction:** Human, Station Security

**Movement:** 30 ft
**Wounds:** 3L / 1M
**Stress:** 0 / 3

**Competencies:**

- Ranged +2
- Reflex +1

*Unlisted Competencies: +0*

**Attacks:**

- Shotgun — DC8, Damage 3, Near range, Ballistic, Ammo 4, Two-Handed, Point Blank (2), Shredding (1)

**Armour:**

- Flak Jacket — Protection 1, Durability 4

**Special:**

- Opening Strike — +1 Bonus Die to first attack during combat

**Tactics:**

- Defensive — Holds position behind cover, calling for backup and firing on enemies who approach.`;
  const { record, warnings } = npcFromStatBlockText(pasted, { gear, now: guard.createdAt });
  assert.deepEqual(warnings, []);
  assert.deepEqual({ ...record, id: guard.id, updatedAt: guard.updatedAt }, guard);
});

test("a stat block written out reads back the same", { skip: !haveRules && "rules-api output not found" }, () => {
  const { tables, gear } = load();
  for (const template of NPC_TEMPLATES) {
    const npc = npcFromTemplate(template, 4, { tables, gear, now: "2026-01-01T00:00:00.000Z" });
    const back = npcFromStatBlockText(npcToStatBlockText(npc, gear), { gear, now: npc.createdAt });
    assert.deepEqual(back.warnings, [], template.id);
    assert.deepEqual(back.record, npc, template.id);
  }
});

test("natural gear, odd wounds and Whisper-Touched manifestations without the rules data", () => {
  const { record, warnings } = npcFromStatBlockText(`Gloom Stalker
Tier: 3
Type: Fauna, Whisper-Touched
Movement: 40 ft
Wounds: 5 Light / 2 Moderate / 1 Heavy
Stress: 0 / 6
Competencies:
* Physical +3
* Melee +3
* Stealth +2
Attacks:
1. Claws - DC8, Damage 3, Melee, Blade
Armor:
- Chitin: Protection 2
Specials:
- Shadow Step (Greater 2) — Teleports between shadows.
Tactics: Hunter — Stalks one target.`);
  assert.equal(record.name, "Gloom Stalker");
  assert.equal(record.type, "fauna");
  assert.equal(record.whisperTouched, true);
  assert.equal(record.movement, 40);
  assert.deepEqual(record.wounds, { light: 5, moderate: 2, heavy: 1 });
  assert.equal(record.stressLimit, 6);
  assert.deepEqual(record.competencies, { physical: 3, melee: 3, reflex: 2 });
  assert.deepEqual(record.attacks, [{ source: "natural", name: "Claws", useDC: 8, damage: 3, range: "Melee", damageType: "Blade" }]);
  assert.deepEqual(record.armour, [{ source: "natural", name: "Chitin", protection: 2 }]);
  assert.deepEqual(record.specials, [{ name: "Shadow Step", effect: "Teleports between shadows.", kind: "greater", cost: 2 }]);
  assert.deepEqual(record.tactics, { name: "Hunter", text: "Stalks one target." });
  assert.deepEqual(warnings, ['"Stealth +2" is a skill: read as Reflex +2.']);
  assert.ok(validateNpcRecordV1({ ...record, id: "x" }).ok, "valid once saved with an id");
});
