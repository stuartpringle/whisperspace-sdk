import assert from "node:assert/strict";
import test from "node:test";
import { newerVersion, updatedLine, updatesThemselves, versionNotes } from "../src/updates";
import { createPlatformClient } from "../src/platformClient";

const v = (number: number, changelog: string | null = null) => ({ id: `v${number}`, number, label: `${number}.0`, changelog, createdAt: "2026-12-24T00:00:00Z" });

test("updates are on unless the account says otherwise", () => {
  assert.deepEqual([undefined, null, {}, { autoUpdate: true }, { autoUpdate: false }].map(updatesThemselves), [true, true, true, true, false]);
});

test("what's new, and whether a newer version is out", () => {
  assert.equal(updatedLine({}), null);
  assert.equal(updatedLine({ updated: [v(3), v(2, "New map.\n\nFixed  the letter.")] }), "Updated: New map. Fixed the letter.");
  assert.equal(updatedLine({ updated: [v(3)] }), "Updated to 3.0");
  assert.equal(updatedLine({ updated: [v(3, "x".repeat(200))] }, 20), `Updated: ${"x".repeat(19)}…`);
  assert.deepEqual(versionNotes([v(3, " New. "), v(2)]), ["3.0: New.", "2.0: no notes"]);
  assert.deepEqual([newerVersion({ version: v(1), latestVersion: v(2) })?.id, newerVersion({ version: v(2), latestVersion: v(2) }), newerVersion({ version: null, latestVersion: v(2) })], ["v2", null, null]);
});

test("following says which version and whether to stay; reading says up to where", async () => {
  const sent: unknown[] = [];
  const client = createPlatformClient({ fetchImpl: (async (url: string, init: RequestInit) => (sent.push([String(url).split("/community/")[1], JSON.parse(String(init.body))]), new Response("{}"))) as unknown as typeof fetch });
  await client.followList("a", "t");
  await client.followList("a", "t", "v1");
  await client.followList("a", "t", "v1", true);
  await client.markListSeen("a", "t", "v2");
  assert.deepEqual(sent, [["lists/a/follow", {}], ["lists/a/follow", { versionId: "v1" }], ["lists/a/follow", { versionId: "v1", stay: true }], ["lists/a/seen", { versionId: "v2" }]]);
});
