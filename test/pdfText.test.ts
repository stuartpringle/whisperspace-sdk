import { test } from "node:test";
import assert from "node:assert/strict";
import { pdfBookmarkRanges, sectionFromPdfText, textFromPdfItems, tidyPdfText } from "../src/pdfText";

test("page text from pdf.js items, with paragraph gaps", () => {
  const items = [
    { str: "Dock 9", hasEOL: true, transform: [1, 0, 0, 1, 50, 700], height: 14 },
    { str: "The air smells of", hasEOL: true, transform: [1, 0, 0, 1, 50, 660], height: 10 },
    { str: "coolant.", hasEOL: true, transform: [1, 0, 0, 1, 50, 648], height: 10 },
    { str: "Guards", hasEOL: false, transform: [1, 0, 0, 1, 50, 610], height: 10 },
    { str: " patrol.", hasEOL: false, transform: [1, 0, 0, 1, 80, 610], height: 10 },
  ];
  assert.equal(textFromPdfItems(items), "Dock 9\n\nThe air smells of\ncoolant.\n\nGuards patrol.");
});

test("tidy joins wrapped lines, keeps lists and paragraphs", () => {
  assert.equal(
    tidyPdfText("The crew reach the cor-\nridor where the\nlights flicker.\n\n• Crates\n• A crane that\nstill works\n1. First\n2. Second"),
    "The crew reach the corridor where the lights flicker.\n\n- Crates\n- A crane that still works\n1. First\n2. Second",
  );
  assert.equal(tidyPdfText("Kael-\nVarn"), "Kael- Varn", "a hyphen before a capital stays");
  assert.equal(
    tidyPdfText("Act 1: The Dock\nThe crew step off the shuttle into the cold of Dock 9, where the\nair smells of coolant and old smoke. Cargo crates stand in rows.\nStation Security Guard\nTier: 1\nCompetencies:\n- Ranged +2"),
    "Act 1: The Dock\nThe crew step off the shuttle into the cold of Dock 9, where the air smells of coolant and old smoke. Cargo crates stand in rows.\nStation Security Guard\nTier: 1\nCompetencies:\n- Ranged +2",
    "short lines (headings, labels, a paragraph's last line) end where they end",
  );
});

test("a selection as a section", () => {
  assert.deepEqual(sectionFromPdfText("\nAct 1: The Dock.\nThe crew arrive.\nIt rains."), { title: "Act 1: The Dock", text: "The crew arrive.\nIt rains." });
  assert.deepEqual(sectionFromPdfText(""), { title: "New section", text: "" });
  const long = "x".repeat(90);
  assert.deepEqual(sectionFromPdfText(long, "Imported"), { title: "Imported", text: long });
});

test("bookmark page ranges", () => {
  assert.deepEqual(pdfBookmarkRanges([{ title: "Two", page: 5 }, { title: "One", page: 2 }, { title: "Same", page: 5 }, { title: "Out", page: 99 }], 8), [
    { title: "One", page: 2, endPage: 4 },
    { title: "Two", page: 5, endPage: 5 },
    { title: "Same", page: 5, endPage: 8 },
  ]);
});

test("long text split to fit module blocks", async () => {
  const { splitModuleText } = await import("../src/pdfText");
  assert.deepEqual(splitModuleText("aaaa bbbb\n\ncccc dddd", 12), ["aaaa bbbb", "cccc dddd"]);
  assert.deepEqual(splitModuleText("aaaa bbbb cccc", 10), ["aaaa bbbb", "cccc"]);
  assert.deepEqual(splitModuleText("x".repeat(25), 10), ["x".repeat(10), "x".repeat(10), "x".repeat(5)]);
  assert.deepEqual(splitModuleText("  "), []);
});
