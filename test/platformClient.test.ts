import test from "node:test";
import assert from "node:assert/strict";
import { withMyNpcVersions, withMyVersions, type HomebrewItem, type NpcSummary } from "../src/platformClient";

const npc = (id: string, over: Partial<NpcSummary> = {}): NpcSummary =>
  ({ id, name: id, tier: 1, type: "human", whisperTouched: false, faction: null, images: {}, visibility: "public", owned: false, editable: false, sourceNpcId: null, author: "Ann", updatedAt: "2026-01-01T00:00:00Z", createdAt: "2026-01-01T00:00:00Z", ...over }) as NpcSummary;

test("withMyNpcVersions: your copy stands in for the listed NPC, in its place", () => {
  const listed = [npc("a"), npc("b", { updatedAt: "2026-03-01T00:00:00Z" }), npc("c")];
  const mine = [npc("mine-b", { owned: true, sourceNpcId: "b", name: "My B", createdAt: "2026-02-01T00:00:00Z" }), npc("other", { owned: true })];
  const out = withMyNpcVersions(listed, mine);
  assert.deepEqual(out.map((n) => n.id), ["a", "mine-b", "c"]);
  assert.deepEqual(out[1].versionOf, { id: "b", name: "b", author: "Ann", updated: true });
});

test("withMyNpcVersions: nothing to replace leaves the list alone", () => {
  const listed = [npc("a"), npc("b")];
  assert.deepEqual(withMyNpcVersions(listed, [npc("x", { owned: true, sourceNpcId: "zzz" })]).map((n) => n.id), ["a", "b"]);
});

test("withMyVersions (homebrew) still merges list memberships", () => {
  const hb = (id: string, over: Partial<HomebrewItem>): HomebrewItem =>
    ({ id, kind: "item", name: id, entry: {}, description: null, visibility: "public", owned: false, editable: false, author: "Ann", sourceId: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", publishedAt: null, ...over }) as HomebrewItem;
  const out = withMyVersions([hb("o", { lists: [{ id: "L", name: "Dock" }] }), hb("m", { owned: true, sourceId: "o", createdAt: "2026-02-01T00:00:00Z" })]);
  assert.equal(out.length, 1);
  assert.equal(out[0].id, "m");
  assert.deepEqual(out[0].lists, [{ id: "L", name: "Dock" }]);
  assert.equal(out[0].versionOf?.updated, false);
});

test("sessionToken: sent as X-WS-Session to the character API only", async () => {
  const { createPlatformClient } = await import("../src/platformClient");
  const seen: Array<{ url: string; session: string | null }> = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    seen.push({ url: String(input), session: new Headers(init?.headers).get("X-WS-Session") });
    return new Response(JSON.stringify({ user: null }), { status: 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  let token: string | null = null;
  const client = createPlatformClient({ fetchImpl, characterApiBase: "https://api.example/character-api", rulesApiBase: "https://rules.example", sessionToken: () => token });
  await client.getAuthSession();
  token = "abc";
  await client.getAuthSession();
  await client.getRulesJson().catch(() => null);
  assert.deepEqual(seen.map((s) => s.session), [null, "abc", null]);
});
