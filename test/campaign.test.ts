import { test } from "node:test";
import assert from "node:assert/strict";
import { campaignModule, campaignModuleProgress, emptyCampaignState, formatInviteCode, todayIso, withCampaignProgress } from "../src/campaign";

test("progress changes merge like the server's", () => {
  let s = emptyCampaignState();
  s = withCampaignProgress(s, { listId: "l1", found: { add: ["c1", "c2", "c1"] }, current: "s2" });
  assert.deepEqual(campaignModule(s, "l1"), { listId: "l1", sectionsDone: [], found: ["c1", "c2"], current: "s2" });
  s = withCampaignProgress(s, { listId: "l1", found: { remove: ["c1"] }, sectionsDone: { add: ["s1"] } });
  assert.deepEqual(campaignModule(s, "l1"), { listId: "l1", sectionsDone: ["s1"], found: ["c2"], current: "s2" }, "current kept when not said");
  s = withCampaignProgress(s, { listId: "l1", current: null });
  assert.equal(campaignModule(s, "l1").current, undefined);
  assert.deepEqual(campaignModule(s, "other"), { listId: "other", sectionsDone: [], found: [] });
  assert.deepEqual(campaignModuleProgress(campaignModule(s, "l1"), ["s1", "s2", "s3"]), { done: 1, total: 3 });
});

test("codes and dates", () => {
  assert.equal(formatInviteCode("ABCDEFGHJK"), "ABCDE-FGHJK");
  assert.equal(todayIso(new Date(2026, 0, 5)), "2026-01-05");
});
