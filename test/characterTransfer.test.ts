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

test("only the API's own media counts as a character picture", async () => {
  const { isWhisperspaceMediaUrl } = await import("../src/characterTransfer");
  const file = "0123456789abcdef0123456789abcdef.webp";
  assert.equal(isWhisperspaceMediaUrl(`https://rules-api.whisperspace.com/character-api/npc-media/${file}`), true);
  assert.equal(isWhisperspaceMediaUrl(`http://127.0.0.1:4930/character-api/npc-media/${file}`), true);
  assert.equal(isWhisperspaceMediaUrl(`http://evil.example/character-api/npc-media/${file}`), false);
  assert.equal(isWhisperspaceMediaUrl("https://evil.example/x.webp"), false);
  assert.equal(isWhisperspaceMediaUrl(`https://evil.example/character-api/npc-media/${file}`), false);
  assert.equal(isWhisperspaceMediaUrl(`https://whisperspace.com.evil.example/character-api/npc-media/${file}`), false);
  assert.equal(isWhisperspaceMediaUrl(`https://a@b/character-api/npc-media/${file}`), false);
});
