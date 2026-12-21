import { test } from "node:test";
import assert from "node:assert/strict";
import { characterJsonFile, normalizeImportedCharacterRecord } from "../src/characterTransfer";

test("import keeps a character's pictures (links only) and the export file is named for it", () => {
  const record = normalizeImportedCharacterRecord({ id: "c1", name: "Rook Vale", images: { portrait: "https://x/npc-media/a.webp", token: 5, extra: "no" } });
  assert.deepEqual(record.images, { portrait: "https://x/npc-media/a.webp" });
  assert.equal(normalizeImportedCharacterRecord({ id: "c2", name: "N", images: {} }).images, undefined);
  const file = characterJsonFile(record);
  assert.match(file.name, /\.json$/);
  assert.equal(JSON.parse(file.text).name, "Rook Vale");
});
