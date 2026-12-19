import { test } from "node:test";
import assert from "node:assert/strict";
import { moduleHasTool, moduleMemberKey, sectionClues, sectionMembers, withSectionMembers, withoutSectionMember, type ModuleSection } from "../src/platformClient";

const section: ModuleSection = {
  id: "s1",
  title: "Bar",
  blocks: [
    { id: "r", type: "readAloud", text: "Smoke." },
    { id: "m1", type: "member", member: { type: "npc", id: "n1" } },
    { id: "k1", type: "clue", text: "Oil.", to: "s2" },
    { id: "t", type: "text", text: "Notes." },
    { id: "m2", type: "member", member: { type: "homebrew", id: "h1" } },
    { id: "k2", type: "clue", text: "Ash." },
  ],
};

test("members and clues come out in block order", () => {
  assert.deepEqual(sectionMembers(section).map(moduleMemberKey), ["npc:n1", "homebrew:h1"]);
  assert.deepEqual(sectionClues(section), [{ id: "k1", text: "Oil.", to: "s2" }, { id: "k2", text: "Ash." }]);
});

test("adding members skips ones already there; removing takes just that one", () => {
  const added = withSectionMembers(section, [{ type: "npc", id: "n1" }, { type: "npc", id: "n2" }, { type: "npc", id: "n2" }]);
  assert.deepEqual(sectionMembers(added).map(moduleMemberKey), ["npc:n1", "homebrew:h1", "npc:n2"]);
  assert.equal(withSectionMembers(section, [{ type: "npc", id: "n1" }]), section, "unchanged when nothing is new");
  const removed = withoutSectionMember(added, "npc:n1");
  assert.deepEqual(sectionMembers(removed).map(moduleMemberKey), ["homebrew:h1", "npc:n2"]);
  assert.equal(removed.blocks.length, added.blocks.length - 1);
});

test("tools", () => {
  assert.equal(moduleHasTool({ tools: ["clocks"] }, "clocks"), true);
  assert.equal(moduleHasTool({ tools: ["clocks"] }, "paths"), false);
  assert.equal(moduleHasTool({}, "paths"), false);
});
