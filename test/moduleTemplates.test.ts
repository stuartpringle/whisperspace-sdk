import test from "node:test";
import assert from "node:assert/strict";
import { MODULE_TEMPLATE_IDS, moduleFromTemplate, moduleTemplateLeftovers, moduleFlow, sectionClues } from "../src/platformClient";

let n = 0;
const newId = () => `id${++n}`;

test("every template builds a module whose leads and clues point at its own sections, with no flow warnings", () => {
  for (const id of MODULE_TEMPLATE_IDS) {
    const m = moduleFromTemplate(id, newId);
    const ids = new Set(m.sections.map((s) => s.id));
    for (const s of m.sections) {
      for (const l of s.leads ?? []) assert.ok(ids.has(l.to) && l.to !== s.id, `${id}: lead in ${s.title}`);
      for (const c of sectionClues(s)) assert.ok(!c.to || ids.has(c.to), `${id}: clue in ${s.title}`);
    }
    const flow = moduleFlow(m);
    assert.deepEqual(flow.unreached.map((s) => s.title), [], `${id} reaches every section`);
    assert.deepEqual(flow.fewClues.map((f) => f.section.title), [], `${id} has enough clues`);
  }
});

test("template prompts are found until replaced", () => {
  const m = moduleFromTemplate("investigation", newId);
  assert.deepEqual(moduleTemplateLeftovers(m), ["Hooks", ...m.sections.map((s) => s.title)]);
  m.hooks = [{ id: "h", text: "A body in the docks." }];
  m.sections = m.sections.map((s) => ({ ...s, blocks: s.blocks.map((b) => ("text" in b ? { ...b, text: `${s.title} written up.` } : b)) }));
  assert.deepEqual(moduleTemplateLeftovers(m), []);
  assert.deepEqual(moduleFromTemplate("blank", newId), { sections: [], tools: [] });
});
