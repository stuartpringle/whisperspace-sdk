import { test } from "node:test";
import assert from "node:assert/strict";
import { formatBytes, mapSceneFile, moduleFileFromUpload, moduleFileProblem, uploadModuleFile, withoutModuleFile, type ModuleDetails } from "../src/platformClient";

test("sizes and problems", () => {
  assert.equal(formatBytes(500), "500 B");
  assert.equal(formatBytes(3.4 * 1024 * 1024), "3.4 MB");
  assert.equal(formatBytes(300 * 1024 * 1024), "300 MB");
  assert.equal(moduleFileProblem({ type: "application/pdf", size: 10 }), null);
  assert.match(moduleFileProblem({ type: "application/zip", size: 10 })!, /Only PDFs/);
  assert.match(moduleFileProblem({ type: "image/png", size: 60 * 1024 * 1024 })!, /50 MB/);
});

test("new uploads become entries; removing a file takes its blocks and player-version uses", () => {
  assert.equal(moduleFileFromUpload({ id: "p", name: "a.pdf", mime: "application/pdf", bytes: 5, status: "ready", createdAt: "" }).kind, "pdf");
  assert.equal(moduleFileFromUpload({ id: "i", name: "a.png", mime: "image/png", bytes: 5, width: 2, height: 3, status: "ready", createdAt: "" }).kind, "image");
  const module: ModuleDetails = {
    files: [
      { id: "gm", kind: "map", name: "gm.png", mime: "image/png", bytes: 1, playerFileId: "pl" },
      { id: "pl", kind: "image", name: "pl.png", mime: "image/png", bytes: 1 },
    ],
    sections: [{ id: "s", title: "S", blocks: [{ id: "b1", type: "file", fileId: "pl" }, { id: "b2", type: "text", text: "x" }] }],
  };
  assert.equal(mapSceneFile(module, module.files![0]).id, "pl", "the players' version is placed");
  const without = withoutModuleFile(module, "pl");
  assert.deepEqual(without.files!.map((f) => [f.id, f.playerFileId]), [["gm", undefined]]);
  assert.deepEqual(without.sections[0].blocks.map((b) => b.id), ["b2"]);
  assert.equal(mapSceneFile(without, without.files![0]).id, "gm");
});

test("uploads in chunks, carrying on after a dropped connection and a lost answer", async () => {
  const data = new Uint8Array(10).map((_, i) => i);
  const stored: number[] = [];
  let calls = 0;
  const client = {
    startModuleFileUpload: async () => ({ ok: true as const, data: { file: { id: "f", name: "x.pdf", mime: "application/pdf", bytes: 10, status: "uploading" as const, createdAt: "" }, chunkSize: 4 } }),
    putModuleFileChunk: async (_l: string, _f: string, offset: number, chunk: Blob) => {
      calls++;
      if (calls === 2) throw new Error("network down"); // the second chunk's first try
      if (offset !== stored.length) return { ok: false as const, status: 409, error: "wrong_offset", details: { received: stored.length } };
      stored.push(...new Uint8Array(await chunk.arrayBuffer()));
      // The third call's answer is "lost": the server kept it, the client sees a 500 and sends it again.
      if (calls === 3) return { ok: false as const, status: 500, error: "server_error" };
      return { ok: true as const, data: { received: stored.length } };
    },
    completeModuleFileUpload: async () => ({ ok: true as const, data: { file: { id: "f", name: "x.pdf", mime: "application/pdf", bytes: 10, status: "ready" as const, createdAt: "" } } }),
  };
  const progress: number[] = [];
  const blob = Object.assign(new Blob([data], { type: "application/pdf" }), { name: "x.pdf" });
  const result = await uploadModuleFile(client, "l", blob, { onProgress: (sent) => progress.push(sent), retryDelayMs: 1 });
  assert.equal(result.ok, true);
  assert.deepEqual(stored, [...data], "every byte once, in order");
  assert.equal(progress.at(-1), 10);
});

test("gives up on errors that won't get better", async () => {
  const client = {
    startModuleFileUpload: async () => ({ ok: true as const, data: { file: { id: "f", name: "x", mime: "application/pdf", bytes: 3, status: "uploading" as const, createdAt: "" }, chunkSize: 4 } }),
    putModuleFileChunk: async () => ({ ok: false as const, status: 400, error: "invalid_chunk" }),
    completeModuleFileUpload: async () => { throw new Error("not reached"); },
  };
  const result = await uploadModuleFile(client, "l", Object.assign(new Blob(["abc"]), { name: "x" }), { retryDelayMs: 1 });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.error, "invalid_chunk");
});

test("grid size from a map's width and squares", async () => {
  const { mapGridSize } = await import("../src/platformClient");
  assert.equal(mapGridSize(1536, 20), 77);
  assert.equal(mapGridSize(100, 60), 10, "at least 10");
});

test("map keys: numbers, text, section pins, pixels", async () => {
  const { mapPinNumber, mapPinText, sectionMapPins, withoutSectionPins, mapPinPixel } = await import("../src/platformClient");
  const map = { id: "m", kind: "map" as const, name: "dock.png", mime: "image/png", bytes: 1, width: 1000, height: 500, pins: [{ id: "a", x: 0.1, y: 0.2, sectionId: "s1" }, { id: "b", x: 0.5, y: 0.5, label: "Crane" }, { id: "c", x: 1, y: 1 }] };
  const sections = [{ id: "s1", title: "Customs booth" }];
  assert.equal(mapPinNumber(map, "b"), 2);
  assert.deepEqual(map.pins.map((p) => mapPinText(map, p, sections)), ["1 · Customs booth", "2 · Crane", "3"]);
  assert.deepEqual(sectionMapPins({ files: [map] }, "s1").map((p) => p.n), [1]);
  const without = withoutSectionPins({ files: [map] }, "s1");
  assert.equal(without.files![0].pins![0].sectionId, undefined);
  assert.equal(without.files![0].pins![1].label, "Crane");
  assert.deepEqual(mapPinPixel(map, map.pins[1]), { x: 500, y: 250 });
});
