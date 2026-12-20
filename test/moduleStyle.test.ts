import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MODULE_STYLE, MODULE_HOUSE_STYLES, MODULE_TEXT_ROLES, cleanModuleStyle, moduleStyleCssVars, moduleStyleFromText, moduleStyleToText,
} from "../src/moduleStyle";
import { moduleFileMime, moduleFileProblem, moduleFileFromUpload } from "../src/moduleFiles";

test("house styles are already clean", () => {
  for (const s of MODULE_HOUSE_STYLES) assert.deepEqual(cleanModuleStyle(s), s);
});

test("style text round-trips", () => {
  for (const s of MODULE_HOUSE_STYLES) {
    const { style, unknown } = moduleStyleFromText(moduleStyleToText(s));
    assert.deepEqual(unknown, []);
    assert.deepEqual(style, s);
  }
});

test("style text: partial files fill from the base, odd values are checked", () => {
  const { style, unknown } = moduleStyleFromText(`# Whisperspace module style
name: Mine
page: Letter, margin 99mm, 1 column
accent: #ABCDEF

## Heading 1
font: Comic Sans
size: 200pt
weight: bold
capitals: no

## Read aloud
box: none

## Footnotes
font: Inter
nonsense line
`);
  assert.equal(style.name, "Mine");
  assert.deepEqual(style.page, { size: "letter", margin: 40, columns: 1, footer: true, notice: true, badge: true });
  assert.equal(style.accent, "#abcdef");
  assert.equal(style.roles.heading1.font, DEFAULT_MODULE_STYLE.roles.heading1.font);
  assert.equal(style.roles.heading1.size, 72);
  assert.equal(style.roles.heading1.weight, 700);
  assert.equal(style.roles.heading1.uppercase, false);
  assert.equal(style.roles.readAloud.background, null);
  assert.deepEqual(style.roles.body, DEFAULT_MODULE_STYLE.roles.body);
  assert.deepEqual(unknown, ["## Footnotes", "font: Inter", "nonsense line"]);
});

test("style JSON and font files", () => {
  const { style } = moduleStyleFromText(JSON.stringify({ roles: { body: { font: "file:abc-123", size: "11" } } }));
  assert.equal(style.roles.body.font, "file:abc-123");
  assert.equal(style.roles.body.size, 11);
  assert.deepEqual(moduleStyleFromText("{nope").unknown, ["Not valid JSON."]);
});

test("css vars cover every role", () => {
  const vars = moduleStyleCssVars(DEFAULT_MODULE_STYLE);
  for (const r of MODULE_TEXT_ROLES) assert.ok(vars[`--ms-${r}-font`]);
  assert.equal(vars["--ms-readAloud-style"], "italic");
  assert.equal(vars["--ms-body-bg"], "transparent");
});

test("font uploads", () => {
  assert.equal(moduleFileMime({ name: "Brand.WOFF2", type: "" }), "font/woff2");
  assert.equal(moduleFileMime({ name: "x.ttf", type: "application/x-font-ttf" }), "font/ttf");
  assert.equal(moduleFileProblem({ name: "x.otf", type: "", size: 10 }), null);
  assert.match(moduleFileProblem({ name: "x.otf", type: "", size: 6 * 1024 * 1024 }) ?? "", /up to/);
  // PDFs: the account's limit when given (free accounts 100 MB), else the supporters' 300 MB.
  const pdf150 = { name: "book.pdf", type: "application/pdf", size: 150 * 1024 * 1024 };
  assert.equal(moduleFileProblem(pdf150), null);
  assert.equal(moduleFileProblem(pdf150, 100 * 1024 * 1024), "PDFs can be up to 100 MB.");
  assert.equal(moduleFileFromUpload({ id: "f", name: "x.ttf", mime: "font/ttf", bytes: 3 } as any).kind, "font");
});

test("page furniture: footer, notice and badge are on unless turned off, and survive the text file", () => {
  const off = cleanModuleStyle({ page: { footer: false, badge: false } });
  assert.deepEqual([off.page.footer, off.page.notice, off.page.badge], [false, true, false]);
  const text = moduleStyleToText(off);
  assert.match(text, /no footer, no badge/);
  const back = moduleStyleFromText(text);
  assert.deepEqual([back.style.page.footer, back.style.page.notice, back.style.page.badge], [false, true, false]);
  assert.equal(cleanModuleStyle({}).page.footer, true);
});
