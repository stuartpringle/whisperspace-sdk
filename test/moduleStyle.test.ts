import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MODULE_STYLE, MODULE_HOUSE_STYLES, MODULE_TEXT_ROLES, NO_PAGE_ART, cleanModuleStyle, contrastRatio, moduleBorderText, moduleStyleContrastProblems,
  moduleStyleHasPageArt, moduleStylePictures, printerFriendlyStyle, withModulePictures, moduleStyleCssVars, moduleStyleFromText, moduleStyleToText,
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
  assert.deepEqual(style.page, { size: "letter", margin: 40, columns: 1, footer: true, notice: true, badge: true, ...NO_PAGE_ART });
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

test("box borders: checked, in the text file, and as CSS", () => {
  // Old styles (no border) keep the accent bar the boxes always had.
  const old = cleanModuleStyle({ roles: { sidebar: { size: 9 } } });
  assert.deepEqual(old.roles.sidebar.border, DEFAULT_MODULE_STYLE.roles.sidebar.border);
  assert.equal(old.roles.sidebar.border.style, "bar");

  const s = cleanModuleStyle({ roles: { readAloud: { border: { style: "double", width: 99, color: "#334155", radius: -3 } }, sidebar: { border: { style: "wavy" } } } });
  assert.deepEqual(s.roles.readAloud.border, { style: "double", width: 6, color: "#334155", radius: 0 });
  assert.equal(s.roles.sidebar.border.style, "bar"); // unknown style: the base's
  assert.equal(moduleBorderText({ style: "cut", width: 1, color: null, radius: 6 }), "cut 1pt accent corner 6pt");
  assert.equal(moduleBorderText({ style: "line", width: 0.75, color: "#111111", radius: 4 }), "line 0.75pt #111111 corner 4pt");

  const styled = cleanModuleStyle({ roles: { statBlock: { border: { style: "line", width: 0.75, color: "#111111", radius: 4 } }, table: { border: { style: "cut", width: 1, color: null, radius: 6 } } } });
  const text = moduleStyleToText(styled);
  assert.match(text, /border: line 0.75pt #111111 corner 4pt/);
  assert.doesNotMatch(text.split("## Body")[1].split("##")[0], /border:/); // only box roles
  assert.deepEqual(moduleStyleFromText(text).style, styled);
  assert.deepEqual(moduleStyleFromText("## Sidebar\nborder: none").style.roles.sidebar.border.style, "none");

  const vars = moduleStyleCssVars(styled);
  assert.equal(vars["--ms-statBlock-border"], "0.75pt solid #111111");
  assert.equal(vars["--ms-statBlock-radius"], "4pt");
  assert.match(vars["--ms-table-clip"], /^polygon\(6pt 0/);
  assert.equal(vars["--ms-readAloud-border"], "none");
  assert.equal(vars["--ms-readAloud-border-left"], "2.25pt solid var(--ms-accent)");
});

test("page art: checked, in the text file, printer-friendly and pictures", () => {
  const s = cleanModuleStyle({
    page: {
      color: "#FDF6E3", image: { fileId: "bg1", fit: "tile", strength: 140 }, firstPageImage: { fileId: "../x", fit: "cover" },
      frame: { fileId: "official:steel-bezel" }, coverPage: true, sectionBreak: "page",
    },
    roles: { sidebar: { borderImage: { fileId: "ornate", slice: 99 } }, readAloud: { borderImage: { fileId: "bg1", slice: 20, width: 10 } } },
  });
  assert.deepEqual(
    { ...s.page, size: undefined, margin: undefined, columns: undefined, footer: undefined, notice: undefined, badge: undefined },
    { size: undefined, margin: undefined, columns: undefined, footer: undefined, notice: undefined, badge: undefined, color: "#fdf6e3", image: { fileId: "bg1", fit: "tile", strength: 100 }, firstPageImage: null, frame: { fileId: "official:steel-bezel" }, coverPage: true, sectionBreak: "page" }
  );
  assert.deepEqual(s.roles.sidebar.borderImage, { fileId: "ornate", slice: 50, width: 12 });
  assert.deepEqual(moduleStylePictures(s), ["bg1", "official:steel-bezel", "ornate"]);
  assert.ok(moduleStyleHasPageArt(s));
  const plain = printerFriendlyStyle(s);
  assert.ok(!moduleStyleHasPageArt(plain));
  assert.equal(plain.page.coverPage, true, "printer-friendly keeps the layout");
  assert.deepEqual(plain.roles.sidebar.borderImage, s.roles.sidebar.borderImage, "and the boxes' borders");

  const text = moduleStyleToText(s);
  assert.match(text, /^paper: #fdf6e3$/m);
  assert.match(text, /^background: bg1, tile, strength 100%$/m);
  assert.match(text, /^border picture: ornate, corner 50%, width 12pt$/m);
  assert.deepEqual(moduleStyleFromText(text).style, s);

  const moved = withModulePictures(s, (id) => id === "ornate");
  assert.equal(moved.dropped, 2, "bg1 twice (background and a border picture); official art always travels");
  assert.equal(moved.style.page.image, null);
  assert.equal(moved.style.page.frame?.fileId, "official:steel-bezel");
});

test("readable text: contrast against the box or paper", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#ffffff")), 21);
  assert.deepEqual(moduleStyleContrastProblems(DEFAULT_MODULE_STYLE), []);
  const dark = cleanModuleStyle({ page: { color: "#111827" } });
  const problems = moduleStyleContrastProblems(dark).map((p) => p.role);
  assert.ok(problems.includes("body"), "dark text on dark paper");
  assert.ok(!problems.includes("sidebar"), "a box keeps its own fill");
});
