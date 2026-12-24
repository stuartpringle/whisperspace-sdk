import assert from "node:assert/strict";
import test from "node:test";
import { isModuleList, isPlaceList, settingLore } from "../src/places";
import { findLore } from "../src/lore";
import { withCampaignPlace } from "../src/campaign";
import { moduleFacts } from "../src/platformClient";
import { moduleDocument } from "../src/moduleDocument";
import { moduleTexts, withoutPlace } from "../src/moduleBlocks";
import { DEFAULT_SHOP } from "../src/shop";

const place = { kind: "station" as const, parentName: "Kepler", about: "A ring by [[The Belt]].", merchants: [{ id: "m", name: "Maro's", notes: "Fence.", shown: true, shop: { ...DEFAULT_SHOP, pricePercent: 150, stock: ["Rope"] } }] };

test("lists, modules and places are told apart, in full or as browsing gives them", () => {
  const kinds = (l: Parameters<typeof isPlaceList>[0]) => [isModuleList(l), isPlaceList(l)];
  assert.deepEqual([kinds({}), kinds({ module: {} }), kinds({ isModule: true }), kinds({ module: { place } }), kinds({ isPlace: true })], [[false, false], [true, false], [true, false], [false, true], [false, true]]);
});

test("a place's facts, its texts for links, and its document", () => {
  assert.equal(moduleFacts({ place, mature: true }), "Station in Kepler · Mature");
  assert.deepEqual(moduleTexts({ place, sections: [] }), ["A ring by [[The Belt]].", "Fence."]);
  const text = moduleDocument({ title: "Ring", module: { place, sections: [] }, npcs: new Map(), homebrew: new Map() }).blocks.map((b) => ("text" in b ? b.text : b.kind));
  assert.deepEqual(text.slice(0, 7), ["Ring", "Station in Kepler", "A ring by The Belt.", "Merchants", "Maro's", "1 item stocked · Prices 150%", "Fence."]);
});

test("a module set in places: blocks from a place, its lore after the module's own, and the document", () => {
  const merchant = { id: "m", name: "Maro's", notes: "Fence.", shown: true, shop: { ...DEFAULT_SHOP } };
  const map = { id: "f", kind: "map" as const, name: "deck.webp", mime: "image/webp", bytes: 1, width: 10, height: 10, title: "Deck" };
  const module = {
    places: [{ id: "p", name: "Kepler" }],
    lore: [{ id: "1", name: "Marn", text: "Mine.", shown: false }],
    sections: [{ id: "s", title: "Dock", blocks: [{ id: "a", type: "merchant" as const, merchantId: "m", place: "p" }, { id: "b", type: "file" as const, fileId: "f", place: "p" }, { id: "c", type: "text" as const, text: "Go." }] }],
  };
  const setting = [
    { id: "p", name: "Kepler", author: "Ada", used: true, module: { place: { kind: "station" as const, about: "A ring.", merchants: [merchant] }, synopsis: "It's sinking.", files: [map], lore: [{ id: "2", name: "marn", text: "Theirs.", shown: false }, { id: "3", name: "The Ring", shown: true }], sections: [] } },
    { id: "o", name: "Belt", used: false, module: { place: { kind: "planet" as const, about: "Rocks." }, sections: [] } },
  ];
  assert.equal(moduleFacts(module), "Set in Kepler");
  assert.equal(findLore([...module.lore, ...settingLore(setting)], "Marn")?.text, "Mine.");
  const { blocks } = moduleDocument({ title: "Heist", module, setting, npcs: new Map(), homebrew: new Map() });
  const heads = blocks.flatMap((b) => (b.kind === "heading" ? [b.text] : []));
  assert.deepEqual(heads, ["Heist", "Dock", "Places", "Kepler", "Lore", "Marn", "The Ring"]);
  assert.ok(blocks.some((b) => b.kind === "image" && b.place === "p"));
  assert.ok(blocks.some((b) => b.kind === "text" && b.text === "By Ada"), "someone else's place is credited");
  assert.ok(blocks.some((b) => b.kind === "text" && b.label === "Shop: Maro's" && b.text === "Fence."));
  assert.deepEqual(withoutPlace(module, "p"), { ...module, places: undefined, sections: [{ ...module.sections[0], blocks: [module.sections[0].blocks[2]] }] });
});

test("a campaign keeps only places added or shown", () => {
  let places = withCampaignPlace([], "a", { shown: true });
  places = withCampaignPlace(places, "b", { added: true });
  assert.deepEqual(withCampaignPlace(places, "a", { shown: false }), [{ listId: "b", added: true, shown: false }]);
});
