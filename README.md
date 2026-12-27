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

**`schema/` is live as soon as it changes.** The live character API reads `schema/*.json` from the sdk's main checkout (`rules-api` `sdk_schema_path`), so merging and pulling a schema change there changes what the live site accepts, with no deploy step. Treat it as a deploy: only add optional fields, and have the API and older clients in mind.

Parts of a character beyond the basics:
- `armours`, `equippedArmourId`; `tags`; `images` (`portrait`, `token`: only this API's media addresses).
- `nanomancy`: `primaryField`, `knownEffects`, `preferredND`, `customEffects` (homebrew copies); `empathy.abilities` (homebrew copies).
- On an inventory item: `cyber` (an implant's state: installed, booted, durability) and `fittedTo` (the gear a mod is on).

## What's in it

`import … from "@whisperspace/sdk"` has everything. Smaller entries, for code that needs only that: `/platform-client`, `/session-link`, `/shop`, `/loot-item`.

- **Rules both sides need**: `calc.ts`, `stress.ts`, `roll.ts`, `cyberware.ts`, `nanomancy.ts`, `empathy.ts`. The sheets' own procedures are in `core`.
- **NPCs**: see below; `npcTemplates.ts` (`npcFromTemplate`: a role at a tier becomes a stat block), `npcStatBlock.ts` (stat blocks to text and back).
- **Homebrew kinds**, each with a `…FromEntry` reader: `encounter.ts`, `handout.ts` (and `handoutText.ts`: a Markdown subset, parsed to blocks, never HTML), `lootTable.ts`, `rollTable.ts`. `contentAi.ts`: AI use on an entry.
- **Modules**: `moduleBlocks.ts`, `moduleFlow.ts` (how sections lead to each other), `moduleDocument.ts` (reading order, for print and import), `moduleStyle.ts`, `moduleTemplates.ts`, `moduleFiles.ts` (uploads in chunks), `lore.ts`, `places.ts`, `updates.ts` (automatic updates), `pdfText.ts`, `creatorKit.ts`. The optional tools are `MODULE_TOOLS`.
- **Tables and VTTs**: `campaign.ts` (seats, and `CampaignVtt`: a seat's player in Owlbear or Foundry), `shop.ts`, `lootItem.ts`, `obr.ts` (Owlbear keys and messages).

## Platform client

```ts
import { createPlatformClient } from "@whisperspace/sdk/platform-client";

const client = createPlatformClient();
const session = await client.getAuthSession();
```

`PlatformClient` in `src/platformClient.ts` lists every call, by area: rules and calc; the account (sign-in, email confirmation, password, email, preferences, deletion); characters and their pictures; NPCs; homebrew; lists and what's in them; modules (details, versions, files, AI maps); the community (browse, follow, places); locked modules, codes and shop keys; buying (`getShop`, `startPurchase`, `getPurchase`, `refundPurchase`); campaigns (seats, party, downtime, journal, recaps); reports and moderation; Owlbear room backups. The API's side is in `rules-api/README.md`.

- **Reading** needs nothing for public content, and a session for your own.
- **Changing anything** needs a session and its CSRF token: those calls take the `csrfToken` that `getAuthSession()` gives. Without the cookie (Owlbear, Foundry) use `sessionClientOptions` from `/session-link`: it sends the session as `X-WS-Session`, which needs no CSRF token.
- Admins only: moderation, AI drawing and drafting, `listAdminCharacters`, `deleteAllCharacters` (every character on the server), and for now locking modules, codes and shop keys. Buying is for admins only while the answer from `getShop` says `adminsOnly`.
- `session-link`: signing in where the cookie can't reach. The person confirms a code at the builder's `/connect`; `SESSION_LINK_HANDOFF` is how the Owlbear extension hands it over (`postMessage`, never in an address).
- `withMyVersions(items)`: your copies replace the originals they came from (`versionOf` names the original).
- `toPlatformClientHttpError(err)`: a thrown client error as `{ status?: number }`.
- It talks to `rules-api.whisperspace.com` with `credentials: "include"`, unless its options say otherwise.

## Checks
`npm test`: schemas up to date with the code (`npm run schemas:write` writes them), the tests, and the fixtures. The builder, docs, core, sheet-ui, obr/sheet and foundry build this in from source: check the ones a change touches.

## NPC / Bestiary Records
NPC stat blocks follow the rules chapter *Enemy NPCs, Villains, and Monsters*: they use 13 broad Competencies (unlisted = +0) instead of attributes/skills, and Tier sets wounds, Stress Limit, Competency distribution and natural attack/Protection guidance.

- Type: `NpcRecordV1` (`src/npc.ts`), rules tables `NPC_TIER_RULES`, `NPC_SKILL_COMPETENCY`, natural attack generator helpers
- JSON Schema (TS): `NpcRecordV1Schema`; file copy `schema/npc-record.v1.json` (generated: `npm run schemas:write`; the character API reads it from disk)
- Validator: `validateNpcRecordV1` returns `errors` (block saving) and `warnings` (departures from tier guidelines; the rules allow GMs to adjust, so these never block)
- Weapons/armour are either `gear` (by `gearId`; stats come from the published rules and stay lootable) or `natural` (stats stored on the record)
- `npm test` also compares the tables against rules-api's published chapter, so rules edits that change NPC numbers fail loudly here
