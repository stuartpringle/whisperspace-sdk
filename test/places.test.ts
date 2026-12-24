import assert from "node:assert/strict";
import test from "node:test";
import { isModuleList, isPlaceList } from "../src/places";
import { moduleFacts } from "../src/platformClient";
import { moduleDocument } from "../src/moduleDocument";
import { moduleTexts } from "../src/moduleBlocks";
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
