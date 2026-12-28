import test from "node:test";
import assert from "node:assert/strict";
import { createPlatformClient, MODULE_LENGTHS, platformErrorMessage, PRICE_SUGGESTIONS, priceText, priceToReceive, receivedFromSale, toPlatformClientHttpError, withMyNpcVersions, withMyVersions, type HomebrewItem, type NpcSummary } from "../src/platformClient";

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

test("session link: start says it's Foundry, check reads where a code came from", async () => {
  const { createPlatformClient } = await import("../src/platformClient");
  const sent: Array<{ url: string; body: unknown; credentials?: RequestCredentials }> = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    sent.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null, credentials: init?.credentials });
    if (url.endsWith("/auth/link/check")) {
      const ok = (sent.at(-1)!.body as { code: string }).code === "ABCD-EFGH";
      return new Response(JSON.stringify(ok ? { origin: "http://192.168.0.60:30000", app: "foundry" } : { error: "link_not_found", message: "expired" }), { status: ok ? 200 : 404, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ code: "ABCD-EFGH", pollToken: "p", expiresAt: "x" }), { status: 201, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  const client = createPlatformClient({ fetchImpl, characterApiBase: "https://api.example/character-api", rulesApiBase: "https://rules.example", requestCredentials: { character: "omit" } });
  await client.startSessionLink({ app: "foundry" });
  assert.deepEqual(sent[0].body, { app: "foundry" });
  assert.equal(sent[0].credentials, "omit");
  await client.startSessionLink();
  assert.deepEqual(sent[1].body, {});
  assert.deepEqual(await client.checkSessionLink("ABCD-EFGH"), { ok: true, origin: "http://192.168.0.60:30000", app: "foundry" });
  assert.deepEqual(await client.checkSessionLink("ZZZZ-ZZZZ"), { ok: false, status: 404, error: "link_not_found", message: "expired" });
});

test("prices as people read them, and every module length has a suggestion inside its own range", () => {
  assert.deepEqual([priceText(1500, "usd"), priceText(1550, "cad"), priceText(405, "usd")], ["$15 USD", "$15.50 CAD", "$4.05 USD"]);
  for (const length of MODULE_LENGTHS) {
    const { start, from, to } = PRICE_SUGGESTIONS[length];
    assert.ok(from < start.usd && start.usd < to && start.cad > start.usd, length);
  }
});

test("a price worked out from what its author wants to receive brings in at least that at the usual tax", () => {
  // $20 CAD in Ontario: $2.30 tax, $1.28 + $0.30 fees.
  assert.equal(receivedFromSale(2000, "cad", 0.13), 1612);
  assert.equal(receivedFromSale(20, "usd", 0), 0);
  for (const [currency, tax] of [["usd", 0.1], ["cad", 0.13]] as const) {
    for (const want of [100, 500, 1234, 2000]) {
      const price = priceToReceive(want, currency)[currency];
      assert.equal(price % 100, 0);
      assert.ok(receivedFromSale(price, currency, tax) >= want, `${want} ${currency}`);
      assert.ok(receivedFromSale(price - 100, currency, tax) < want, "and no dearer than it has to be");
    }
  }
  assert.deepEqual(priceToReceive(1612, "cad"), { usd: 1500, cad: 2000 });
});

test("a refused room backup carries what the API said", async () => {
  const refuse = (body: string, status: number) => createPlatformClient({ fetchImpl: async () => new Response(body, { status }) });
  const save = (client: ReturnType<typeof createPlatformClient>) =>
    client.saveObrRoomBackup("room", { createdAt: 1, source: "manual", sheets: [] }, "manual", "pass").then(() => null, (err: unknown) => err);
  const full = await save(refuse(JSON.stringify({ error: "backup_space_limit", details: { message: "Full." } }), 409));
  assert.equal(platformErrorMessage(full), "Full.");
  assert.equal(toPlatformClientHttpError(full).status, 409, "the status is still read from the error");
  assert.equal(platformErrorMessage(await save(refuse("<html>Bad gateway</html>", 502))), undefined);
  assert.equal(platformErrorMessage(await save(refuse(JSON.stringify({ error: "backup_corrupt" }), 500))), undefined);
  assert.equal(platformErrorMessage(null), undefined);
});
