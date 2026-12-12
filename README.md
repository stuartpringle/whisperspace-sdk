# Whisperspace SDK

Client utilities and canonical schemas for Whisperspace services.

## Base URLs
- Rules API: `https://rules-api.whisperspace.com/rules-api/latest`
- Calc API: `https://rules-api.whisperspace.com/rules-api/calc`
- Character API: `https://rules-api.whisperspace.com/character-api`

## Canonical Schema
The **authoritative** character storage schema lives here.

- Type: `CharacterRecordV1`
- JSON Schema (TS): `CharacterRecordV1Schema`
- JSON Schema (file): `schema/character-record.v1.json`
- Validator: `validateCharacterRecordV1`

Attributes (v1):
- `phys`, `ref`, `soc`, `ment`

Skills (v1):
- Map of `skillId -> rank` (number)
  - Skill IDs are defined by `https://rules-api.whisperspace.com/latest/skills.json`

Identity (v1):
- `name`, `background`, `motivation`

Inventory item types:
- `item`, `cyberware`, `narcotics`, `hacker_gear`

```ts
import {
  CharacterRecordV1Schema,
  type CharacterRecordV1,
  validateCharacterRecordV1,
} from "@whisperspace/sdk";
```

All clients (builder, API) should validate or align with this schema.

## Recent Schema Additions
- Multi-armour support:
  - `armours: Armor[]`
  - `equippedArmourId: string`
- Nanomancy support:
  - `nanomancy.primaryField`: `"burner" | "physic" | "kinetic"`
  - `nanomancy.knownEffects`: `string[]`
  - `nanomancy.preferredND`: `number`
  - `nanomancy.customEffects`: homebrew `NanomancyEffect` copies (count toward known effects; `nanomancyEffectFromEntry` turns a homebrew entry into one)
- `withMyVersions(items)` (platform client): your copies replace the originals they came from (taking their list memberships; `versionOf` names the original and says whether it changed since)
- Modules (platform client): `ModuleDetails` / `ModuleSection` / `ModuleVersion` / `ModuleChanges` on lists (`module`, `version`, `latestVersion`, `isModule`); `setListModule`, `publishModuleVersion`, `getModuleVersions`, `getModuleChanges`, `followList(id, csrf, versionId?)`, `copyHomebrew` / `copyNpc` with `{ list }` (copy from a module version)
- Encounters (`src/encounter.ts`): `Encounter` (NPC groups with record snapshots, embedded loot table, ambush preset), `encounterFromEntry`/`encounterToEntry`, `encounterSummary`, `encounterSize`
- Handouts (`src/handout.ts`): `Handout` (`name`, `text?`, `image?`, `font?`), `handoutFromEntry`, `HANDOUT_TEXT_MAX`; text formatting (`src/handoutText.ts`): `parseHandoutText` (Markdown subset to blocks, never HTML), `renderHandoutText(blocks, createElement)`, `redactHandoutText`, `HANDOUT_FONTS` / `handoutFont`, `HANDOUT_TEXT_CSS`
- Loot tables (`src/lootTable.ts`): `LootTable` rows (gear by official ref or carried homebrew, or credits; weight; min..max), `lootTableFromEntry`, `lootTableChances`, `rollLootTable`
- Empathy: `empathy.abilities`: homebrew `CustomEmpathicAbility` copies the character added (opt-in per path; `path` is the path key, e.g. `reader`, or a homebrew path's name from its "Empath: <Path>" feat, see `empathPathKeyForFeat`; `empathicAbilityFromEntry`)
- Character organization tags:
  - `tags: string[]` (optional)
  - Intended for cross-device list/group organization (for example campaign or NPC labels).

These fields are now part of both:
- `src/schema.ts` (`CharacterRecordV1Schema`)
- `schema/character-record.v1.json`

## Usage
```ts
import { RULES_API_BASE, CALC_API_BASE, CHARACTER_API_BASE } from "@whisperspace/sdk";
```

## Platform Client (ECO-005 scaffold)
A minimal shared platform client now ships from this package to standardize cross-repo API calls.

```ts
import { createPlatformClient } from "@whisperspace/sdk/platform-client";

const client = createPlatformClient();
const meta = await client.getRulesMeta();
const session = await client.getAuthSession();
```

Current wrapper coverage:
- rules: `getRulesMeta`, `getRulesJson`, `getRulesAsset`
- calc: `getCalcSchemasIndex`, `calcPost`
- character: `getCharacterSchema`, `listCharacters`, `getCharacter`, `createCharacter`, `updateCharacter`, `saveCharacter`, `deleteCharacter`
- auth: `getAuthSession`, `getAuthCsrf`, `login`, `signup`, `logout`, `requestPasswordReset`, `resetPassword`, `authObrGuest`, `issueObrRoomCapability`
- admin: `listAdminCharacters`, `deleteAllCharacters`
- OBR instance sync: `getObrInstance`, `upsertObrInstance`, `getObrInstanceWithCapability`, `upsertObrInstanceWithCapability`

Shared utilities:
- `toPlatformClientHttpError` for normalizing thrown client errors to `{ status?: number }`

Integration expectations:
- Defaults target `rules-api.whisperspace.com` endpoints and use `credentials: "include"` for cookie auth flows.
- State-changing character methods accept CSRF header input where required (`X-CSRF-Token`).
- Canonical OBR room sync should prefer short-lived room capabilities issued from an authenticated session over guest cookies or static client secrets.
- Path/boundary handling normalizes legacy base URL forms (`/latest`, `/calc`) to canonical routes (`/rules-api/latest`, `/rules-api/calc`).

## Status
Active

## Integration Checklist
- Public entrypoints (URLs) and environment variables.
- API endpoints or interfaces exposed to other repos.
- Schema/contract references and versions.
- Auth expectations (keys, cookies, tokens, headers).
- Build/publish commands and deployment steps.
- Local dev setup and dependencies.
- Known integration pitfalls or gotchas.

## NPC / Bestiary Records
NPC stat blocks follow the rules chapter *Enemy NPCs, Villains, and Monsters*: they use 13 broad Competencies (unlisted = +0) instead of attributes/skills, and Tier sets wounds, Stress Limit, Competency distribution and natural attack/Protection guidance.

- Type: `NpcRecordV1` (`src/npc.ts`), rules tables `NPC_TIER_RULES`, `NPC_SKILL_COMPETENCY`, natural attack generator helpers
- JSON Schema (TS): `NpcRecordV1Schema`; file copy `schema/npc-record.v1.json` (generated: `npm run schemas:write`; the character API reads it from disk)
- Validator: `validateNpcRecordV1` returns `errors` (block saving) and `warnings` (departures from tier guidelines; the rules allow GMs to adjust, so these never block)
- Weapons/armour are either `gear` (by `gearId`; stats come from the published rules and stay lootable) or `natural` (stats stored on the record)
- `npm test` also compares the tables against rules-api's published chapter, so rules edits that change NPC numbers fail loudly here
