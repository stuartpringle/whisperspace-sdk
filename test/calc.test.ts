import assert from "node:assert/strict";
import test from "node:test";
import { calcDeriveCuf } from "../src/calc";

test("the calculator is asked each question once, and again after a failure", async () => {
  const real = globalThis.fetch;
  let asked = 0;
  let down = true;
  globalThis.fetch = (async () => {
    asked += 1;
    return down ? new Response(JSON.stringify({ error: "rate_limited" }), { status: 429 }) : new Response(JSON.stringify({ cuf: 2 }));
  }) as typeof fetch;
  try {
    await assert.rejects(calcDeriveCuf({ skills: { willpower: 2 } }), /429/);
    down = false;
    const [a, b] = await Promise.all([calcDeriveCuf({ skills: { willpower: 2 } }), calcDeriveCuf({ skills: { willpower: 2 } })]);
    assert.equal(asked, 2, "one failure, then one answer for both");
    a.cuf = 9;
    assert.deepEqual([b.cuf, (await calcDeriveCuf({ skills: { willpower: 2 } })).cuf, asked], [2, 2, 2], "each has their own copy");
    await calcDeriveCuf({ skills: { willpower: 3 } });
    assert.equal(asked, 3);
  } finally {
    globalThis.fetch = real;
  }
});
