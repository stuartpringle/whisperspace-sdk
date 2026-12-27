import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { calcCritExtra } from "../src/calc";

const [realFetch, realTimeout] = [globalThis.fetch, globalThis.setTimeout];
afterEach(() => Object.assign(globalThis, { fetch: realFetch, setTimeout: realTimeout }));
/** Answers these in turn (the last again and again); waits take no time. */
function answering(...answers: Array<number | "offline">) {
  let asked = 0;
  globalThis.fetch = (async () => {
    const a = answers[Math.min(asked, answers.length - 1)];
    asked += 1;
    if (a === "offline") throw new TypeError("fetch failed");
    return new Response(a === 200 ? '{"critExtra":1}' : "busy", { status: a });
  }) as typeof fetch;
  globalThis.setTimeout = ((f: () => void) => realTimeout(f, 0)) as typeof setTimeout;
  return () => asked;
}

test("a busy or unreachable calculator is asked again", async () => {
  const asked = answering(429, "offline", 503, 200);
  assert.deepEqual(await calcCritExtra({ margin: 101 }), { critExtra: 1 });
  assert.equal(asked(), 4);
});
test("...but not for ever, and a question it can't answer only once", async () => {
  let asked = answering(429);
  await assert.rejects(calcCritExtra({ margin: 102 }), /429/);
  assert.equal(asked(), 4);
  asked = answering(400);
  await assert.rejects(calcCritExtra({ margin: 103 }), /400/);
  assert.equal(asked(), 1);
});
