import { test } from "node:test";
import assert from "node:assert/strict";
import { campaignModule, campaignModuleProgress, emptyCampaignParty, emptyCampaignState, formatInviteCode, partyItemText, todayIso, withCampaignPartyChange, withCampaignProgress } from "../src/campaign";
import { findLore, loreLinkParts, loreLinksAsText } from "../src/lore";
import { DEFAULT_SHOP, parseShop, randomShopStock, shopOffers, shopSummary } from "../src/shop";

test("progress changes merge like the server's", () => {
  let s = emptyCampaignState();
  s = withCampaignProgress(s, { listId: "l1", found: { add: ["c1", "c2", "c1"] }, current: "s2" });
  assert.deepEqual(campaignModule(s, "l1"), { listId: "l1", sectionsDone: [], found: ["c1", "c2"], current: "s2" });
  s = withCampaignProgress(s, { listId: "l1", found: { remove: ["c1"] }, sectionsDone: { add: ["s1"] } });
  assert.deepEqual(campaignModule(s, "l1"), { listId: "l1", sectionsDone: ["s1"], found: ["c2"], current: "s2" }, "current kept when not said");
  s = withCampaignProgress(s, { listId: "l1", current: null });
  assert.equal(campaignModule(s, "l1").current, undefined);
  assert.deepEqual(campaignModule(s, "other"), { listId: "other", sectionsDone: [], found: [] });
  assert.deepEqual(campaignModuleProgress(campaignModule(s, "l1"), ["s1", "s2", "s3"]), { done: 1, total: 3 });
});

test("codes and dates", () => {
  assert.equal(formatInviteCode("ABCDEFGHJK"), "ABCDE-FGHJK");
  assert.equal(todayIso(new Date(2026, 0, 5)), "2026-01-05");
});

test("lore links: [[Name]] and [[Name|shown text]], found by name whatever the case", () => {
  assert.deepEqual(loreLinkParts("Meet [[Vex Morrow]] at [[the Drift|the old docks]]."), ["Meet ", { name: "Vex Morrow", label: "Vex Morrow" }, " at ", { name: "the Drift", label: "the old docks" }, "."]);
  assert.deepEqual(loreLinkParts("no links [here] or [[]]"), ["no links [here] or [[]]"]);
  assert.equal(loreLinksAsText("Ask [[Vex Morrow|Vex]]."), "Ask Vex.");
  const lore = [{ name: "Vex  Morrow" }, { name: "The Drift" }];
  assert.equal(findLore(lore, "vex morrow")?.name, "Vex  Morrow");
  assert.equal(findLore(lore, "Nobody"), undefined);
});

test("party changes: credits never below zero, quantity 0 removes, take removes, ship set and cleared", () => {
  let n = 0;
  const id = () => `i${++n}`;
  let party = withCampaignPartyChange(emptyCampaignParty(), { op: "add", items: [{ kind: "gear", name: "Medkit", quantity: 2 }, { kind: "weapon", ref: "w1", name: "Pistol" }], credits: 50 }, id)!;
  assert.deepEqual([party.credits, party.items.map(partyItemText)], [50, ["Medkit ×2", "Pistol"]]);
  assert.equal(withCampaignPartyChange(party, { op: "credits", add: -60 }), null);
  party = withCampaignPartyChange(party, { op: "credits", add: -20 })!;
  party = withCampaignPartyChange(party, { op: "quantity", itemId: "i1", quantity: 0 })!;
  assert.deepEqual(party.items.map((i) => i.id), ["i2"]);
  assert.equal(withCampaignPartyChange(party, { op: "take", itemIds: ["i2"], credits: 31 }), null);
  party = withCampaignPartyChange(party, { op: "take", itemIds: ["i2"], credits: 30 })!;
  assert.deepEqual([party.credits, party.items], [0, []]);
  party = withCampaignPartyChange(party, { op: "ship", ship: { name: "Gull" } })!;
  assert.equal(party.ship?.name, "Gull");
  assert.equal("ship" in withCampaignPartyChange(party, { op: "ship", ship: null })!, false);
});

test("shop stock: only stocked gear is offered; a random stock respects the shop's other rules", () => {
  const shop = parseShop({ stock: ["Medkit", "medkit", " Rope "], hiddenItems: ["Rope"] });
  assert.deepEqual(shop.stock, ["Medkit", "Rope"]);
  assert.equal(shopOffers(shop, "item", "MEDKIT"), true);
  assert.equal(shopOffers(shop, "item", "Rope"), false, "hidden wins");
  assert.equal(shopOffers(shop, "item", "Torch"), false, "not stocked");
  assert.equal("stock" in parseShop({}), false);
  const catalog = [
    { category: "item" as const, name: "Torch", cost: 10 },
    { category: "item" as const, name: "Rope", cost: 20 },
    { category: "cyberware" as const, name: "Eye", cost: 100 },
    { category: "weapon" as const, name: "Railgun", cost: 90000 },
  ];
  const rolled = randomShopStock(catalog, { ...shop, hiddenCategories: ["cyberware"], maxCost: 5000 }, 10, () => 0.5);
  assert.deepEqual(rolled.sort(), ["Torch"], "hidden items, categories and the ceiling stay out; the old stock doesn't limit the roll");
  assert.match(shopSummary({ ...DEFAULT_SHOP, stock: ["A", "B"] }), /2 items stocked/);
});
