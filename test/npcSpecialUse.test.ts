import { test } from "node:test";
import assert from "node:assert/strict";
import { checkOutcome, parseDc, resolveNpcSpecialUse } from "../src/npcSpecialUse";

const whispers = {
  name: "Whispers in Your Head",
  kind: "lesser" as const,
  effect: "1 action. Choose a creature within Near range that can hear. It must make a Willpower (DC8) check. On failure, it gains 1 Stress.",
};
const chorus = {
  name: "Chorus of the Lost",
  kind: "greater" as const,
  effect:
    "2 actions. All other living creatures within Near range that can hear the Whisper-Touched must make a Willpower (DC8) check. On failure, they gain 1 Stress. On Extreme Failure, they also become Frightened (2). Allies are affected as well as enemies.",
};
const visions = {
  name: "Visions of the Void (X)",
  kind: "greater" as const,
  cost: 2,
  effect:
    "2 actions. Force a creature within Near range to experience nothingness. The target makes a Willpower (DC5 + [X * 2]) check.\n• Success: Gain +X stress.\n• Failure: Gain +X stress and the Blinded condition for X rounds.\n• Extreme Failure: Gain +X stress, Blinded for X rounds, and Bleeding (2) for 2 rounds.\nAll effects end upon the caster’s incapacitation.",
};
const dreamEater = {
  name: "Dream Eater (X)",
  kind: "greater" as const,
  cost: 2,
  effect:
    "Target a living creature within Medium range. They must make a Composure (DC 6) check.\nRank | Cost | Effect on failed check\nDream Eater (1) | 1 action | • Target becomes Sluggish for 1 round.\nDream Eater (2) | 2 actions | • Target becomes Unconscious for 2 rounds, then Sluggish for 1 round. • Target may not dream for 2 days.\nDream Eater (3) | 3 actions | • Target becomes Unconscious for 3 rounds. • At the end of that time, target must make a MENT check (DC 8).\nEffect on extreme failure: assume Dream Eater (X + 1) and apply the appropriate penalties.",
};

test("checkOutcome: degrees of success", () => {
  assert.equal(checkOutcome(12, 8), "extreme_success");
  assert.equal(checkOutcome(8, 8), "success");
  assert.equal(checkOutcome(7, 8), "failure");
  assert.equal(checkOutcome(4, 8), "extreme_failure");
});

test("parseDc: plain and scaling DCs", () => {
  assert.equal(parseDc("DC8"), 8);
  assert.equal(parseDc("DC 6 + X", 3), 9);
  assert.equal(parseDc("DC5 + [X * 2]", 2), 9);
  assert.equal(parseDc("DC5 + \\[X \\* 2\\]", 1), 7);
});

test("special use: target resists, no NPC roll, stress on failure", () => {
  const use = resolveNpcSpecialUse(whispers);
  assert.equal(use.cost, "1 action");
  assert.equal(use.npcRolls, false);
  assert.deepEqual(use.check?.options, ["Willpower"]);
  assert.equal(use.check?.dc, 8);
  assert.equal(use.check?.effects.failure, "it gains 1 Stress.");
  assert.deepEqual(use.check?.stress, { extreme_success: 0, success: 0, failure: 1, extreme_failure: 1 });
});

test("special use: additive extreme failure", () => {
  const use = resolveNpcSpecialUse(chorus);
  assert.equal(use.check?.effects.extreme_failure, "they gain 1 Stress. they also become Frightened (2).");
  assert.equal(use.check?.stress.extreme_failure, 1);
});

test("special use: bullet outcomes with X", () => {
  const use = resolveNpcSpecialUse(visions);
  assert.equal(use.rank, 2);
  assert.equal(use.check?.dc, 9);
  assert.equal(use.check?.effects.failure, "Gain +2 stress and the Blinded condition for 2 rounds.");
  assert.deepEqual(use.check?.stress, { extreme_success: 2, success: 2, failure: 2, extreme_failure: 2 });
});

test("special use: rank table cost/failure per rank; extreme failure uses the next rank", () => {
  const use = resolveNpcSpecialUse(dreamEater);
  assert.equal(use.cost, "2 actions");
  assert.equal(use.maxRank, 3);
  assert.deepEqual(use.check?.options, ["Composure"]);
  assert.equal(use.check?.dc, 6);
  assert.match(use.check?.effects.failure ?? "", /^• Target becomes Unconscious for 2 rounds/);
  assert.match(use.check?.effects.extreme_failure ?? "", /Unconscious for 3 rounds/);
  assert.doesNotMatch(use.summary, /Rank \|/);
  assert.equal(resolveNpcSpecialUse(dreamEater, 1).cost, "1 action");
  assert.equal(resolveNpcSpecialUse(dreamEater, 9).rank, 3);
});

test("special use: choice of checks, damage, and the NPC's own rolls", () => {
  const evade = resolveNpcSpecialUse({ name: "Sweep", effect: "1 action. Each adjacent creature must make an Athletics or Evade (DC9) check. On failure, it is knocked Prone." });
  assert.deepEqual(evade.check?.options, ["Athletics", "Evade"]);
  const crush = resolveNpcSpecialUse({ name: "Crushing Distortion", effect: "2 actions. A creature within Near range must make an Evade (DC9) check. On failure, it suffers 2 Blunt damage and falls Prone." });
  assert.deepEqual(crush.check?.damage, { extreme_success: 0, success: 0, failure: 2, extreme_failure: 2 });
  const flesh = resolveNpcSpecialUse({ name: "Impossible Flesh", effect: "Once per round, when it would suffer a Moderate wound, it may roll Toughness (DC 8) to ignore the wound." });
  assert.equal(flesh.check, null);
  assert.equal(flesh.npcRolls, true);
  const passive = resolveNpcSpecialUse({ name: "Grim", effect: "Never surrenders." });
  assert.deepEqual([passive.cost, passive.check, passive.npcRolls], [null, null, false]);
});
