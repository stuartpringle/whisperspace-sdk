import { test } from "node:test";
import assert from "node:assert/strict";
import { moduleFlow, type ModuleClue, type ModuleSection } from "../src/platformClient";

const s = (id: string, { clues = [], ...extra }: Partial<ModuleSection> & { clues?: ModuleClue[] } = {}): ModuleSection => ({
  id,
  title: id.toUpperCase(),
  blocks: [{ id: `${id}-notes`, type: "text", text: "Notes." }, ...clues.map((c) => ({ type: "clue" as const, ...c }))],
  ...extra,
});

test("linear modules don't branch and nothing is unreached", () => {
  const flow = moduleFlow({ sections: [s("a"), s("b"), s("c")] });
  assert.equal(flow.branching, false);
  assert.deepEqual(flow.unreached, []);
  assert.deepEqual(flow.fewClues, []);
});

test("leads and clues link sections both ways", () => {
  const flow = moduleFlow({
    sections: [
      s("bar", { leads: [{ to: "docks", if: "they take the job" }, { to: "bar" }, { to: "gone" }], clues: [{ id: "k1", text: "Oil.", to: "docks" }, { id: "k2", text: "Loose." }] }),
      s("docks"),
    ],
  });
  assert.equal(flow.branching, true);
  const bar = flow.links.get("bar")!;
  const docks = flow.links.get("docks")!;
  assert.deepEqual(bar.leadsOut.map((l) => [l.to.id, l.lead.if]), [["docks", "they take the job"]], "self and unknown leads ignored");
  assert.deepEqual(bar.cluesOut.map((c) => c.clue.id), ["k1"]);
  assert.deepEqual(docks.leadsIn.map((l) => l.from.id), ["bar"]);
  assert.deepEqual(docks.cluesIn.map((c) => c.clue.id), ["k1"]);
  assert.deepEqual(flow.fewClues.map((f) => [f.section.id, f.count]), [["docks", 1]]);
});

test("unreached sections: sections without ways out carry on to the next", () => {
  const flow = moduleFlow({
    sections: [
      s("start", { leads: [{ to: "b" }] }),
      s("orphan"), // skipped by start's lead
      s("b"), // no ways out: carries on to c
      s("c", { leads: [{ to: "start" }] }), // an ending that loops back, so play doesn't run on
      s("loopA", { leads: [{ to: "loopB" }] }),
      s("loopB", { leads: [{ to: "loopA" }] }),
    ],
  });
  assert.deepEqual(flow.unreached.map((x) => x.id), ["orphan", "loopA", "loopB"]);
});

test("three clues are enough", () => {
  const clue = (n: number) => ({ id: `k${n}`, text: "x", to: "end" });
  const flow = moduleFlow({ sections: [s("a", { clues: [clue(1), clue(2)] }), s("b", { clues: [clue(3)] }), s("end")] });
  assert.deepEqual(flow.fewClues, []);
});
