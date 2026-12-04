// Writes the JSON copies of sdk schemas that non-TS consumers read from disk
// (the character API's PHP validator loads sdk/schema/*.json directly).
// Usage: tsx scripts/write-schemas.ts [--check]
import { readFile, writeFile } from "node:fs/promises";
import { CharacterRecordV1Schema } from "../src/schema";
import { NpcRecordV1Schema } from "../src/npcSchema";

const outputs: Array<{ file: string; schema: unknown }> = [
  { file: "../schema/character-record.v1.json", schema: CharacterRecordV1Schema },
  { file: "../schema/npc-record.v1.json", schema: NpcRecordV1Schema },
];

const check = process.argv.includes("--check");
let stale = 0;
for (const { file, schema } of outputs) {
  const path = new URL(file, import.meta.url).pathname;
  const next = `${JSON.stringify(schema, null, 2)}\n`;
  const current = await readFile(path, "utf-8").catch(() => "");
  if (current === next) continue;
  if (check) {
    console.error(`${path} is out of date; run npm run schemas:write`);
    stale += 1;
  } else {
    await writeFile(path, next);
    console.log(`wrote ${path}`);
  }
}
if (stale) process.exit(1);
