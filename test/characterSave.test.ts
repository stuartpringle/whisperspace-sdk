import assert from "node:assert/strict";
import { test } from "node:test";
import { createPlatformClient } from "../src/platformClient.ts";

type Call = { url: string; method: string; headers: Record<string, string> };

function clientReturning(status: number, body: unknown) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: String(init.method), headers: init.headers as Record<string, string> });
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }) as unknown as typeof fetch;
  return { calls, client: createPlatformClient({ characterApiBase: "https://api.test/character-api", fetchImpl }) };
}

const record = { id: "c1", name: "Aster", updatedAt: "2026-12-01T00:00:00Z" } as never;

test("a 409 returns the server copy from details.current", async () => {
  const current = { id: "c1", name: "Server copy" };
  const { client } = clientReturning(409, { error: "conflict", details: { current } });
  const result = await client.saveCharacter("c1", record, { ifUnmodifiedSince: "2026-12-01T00:00:00Z" });
  assert.equal(result.ok, false);
  assert.deepEqual(!result.ok && result.conflict, current);
});

test("other failures return the API's error code instead of throwing", async () => {
  const { client } = clientReturning(403, { error: "csrf_mismatch" });
  const result = await client.saveCharacter("c1", record);
  assert.deepEqual(result, { ok: false, error: "csrf_mismatch", status: 403, details: undefined, conflict: undefined });
});

test("force adds ?force=1 and drops the lock header", async () => {
  const { calls, client } = clientReturning(200, record);
  await client.saveCharacter("c1", record, { force: true, visibility: "private", ifUnmodifiedSince: "x", csrfToken: "t" });
  assert.match(calls[0].url, /characters\/c1\?visibility=private&force=1$/);
  assert.equal(calls[0].headers["If-Unmodified-Since"], undefined);
  assert.equal(calls[0].headers["X-CSRF-Token"], "t");
});

test("the lock header is sent on a normal update", async () => {
  const { calls, client } = clientReturning(200, record);
  await client.saveCharacter("c1", record, { ifUnmodifiedSince: "2026-12-01T00:00:00Z" });
  assert.equal(calls[0].headers["If-Unmodified-Since"], "2026-12-01T00:00:00Z");
  assert.doesNotMatch(calls[0].url, /force/);
});
