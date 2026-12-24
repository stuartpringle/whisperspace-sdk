// Handout text formatting: a small Markdown subset, parsed into blocks (never HTML), and the fonts
// a handout can use. Apps render the blocks with renderHandoutText and their own createElement.
//
//   # Heading        ## Subheading       > quoted line      - item / 1. item     --- (a rule)
//   **bold**  *italic* or _italic_  ~~struck~~  ||redacted||  (blank line = new paragraph)
//   [[Name]] or [[Name|other words]]: a lore link (lore.ts); plain words unless the app opens them
import { loreLinkParts, loreLinksAsText } from "./lore";

export type HandoutFont = "plain" | "typewriter" | "handwritten" | "print" | "terminal" | "display";

/** The fonts (CSS families; apps bundle the web fonts: @fontsource special-elite, caveat, eb-garamond, vt323, orbitron). */
export const HANDOUT_FONTS: Array<{ id: HandoutFont; label: string; family: string; scale: number }> = [
  { id: "plain", label: "Plain", family: "inherit", scale: 1 },
  { id: "typewriter", label: "Typewriter (report, dossier)", family: '"Special Elite", "Courier New", monospace', scale: 1 },
  { id: "handwritten", label: "Handwritten (note, letter)", family: '"Caveat", "Comic Sans MS", cursive', scale: 1.35 },
  { id: "print", label: "Print (book, newspaper)", family: '"EB Garamond", Georgia, serif', scale: 1.1 },
  { id: "terminal", label: "Terminal (screen, data log)", family: '"VT323", "Courier New", monospace', scale: 1.35 },
  { id: "display", label: "Display (sign, poster)", family: '"Orbitron", "Arial Black", sans-serif', scale: 0.95 },
];

export function handoutFont(id: unknown): (typeof HANDOUT_FONTS)[number] {
  return HANDOUT_FONTS.find((f) => f.id === id) ?? HANDOUT_FONTS[0];
}

/** `lore`: a [[Name]] link (lore.ts), its shown words the text. */
export type HandoutInline = { text: string; bold?: boolean; italic?: boolean; strike?: boolean; redacted?: boolean; lore?: string };
export type HandoutLine = HandoutInline[];
export type HandoutBlock =
  | { type: "p"; lines: HandoutLine[] }
  | { type: "h1" | "h2"; line: HandoutLine }
  | { type: "quote"; lines: HandoutLine[] }
  | { type: "list"; ordered: boolean; items: HandoutLine[] }
  | { type: "rule" };

type Style = Omit<HandoutInline, "text" | "lore">;
const MARKS: Array<{ re: RegExp; style: keyof Style }> = [
  { re: /\*\*(.+?)\*\*/, style: "bold" },
  { re: /~~(.+?)~~/, style: "strike" },
  { re: /\|\|(.+?)\|\|/, style: "redacted" },
  { re: /\*(.+?)\*/, style: "italic" },
  { re: /(?<![A-Za-z0-9])_(.+?)_(?![A-Za-z0-9])/, style: "italic" },
];

/** Unmarked text with its lore links. */
const withLore = (text: string, style: Style): HandoutLine => loreLinkParts(text).map((p) => (typeof p === "string" ? { text: p, ...style } : { text: p.label, lore: p.name, ...style }));

/** One line's inline formatting. */
export function parseHandoutInline(text: string, style: Style = {}): HandoutLine {
  if (!text) return [];
  // Redacted text is never parsed further (it is shown as blocks).
  if (style.redacted) return [{ text, ...style }];
  let best: { index: number; length: number; inner: string; style: keyof Style } | null = null;
  for (const mark of MARKS) {
    const m = mark.re.exec(text);
    if (m && (best === null || m.index < best.index)) best = { index: m.index, length: m[0].length, inner: m[1], style: mark.style };
  }
  if (!best) return withLore(text, style);
  return [
    ...(best.index > 0 ? withLore(text.slice(0, best.index), style) : []),
    ...parseHandoutInline(best.inner, { ...style, [best.style]: true }),
    ...parseHandoutInline(text.slice(best.index + best.length), style),
  ];
}

/** Handout text as blocks. */
export function parseHandoutText(text: string): HandoutBlock[] {
  const blocks: HandoutBlock[] = [];
  let para: HandoutLine[] | null = null;
  let quote: HandoutLine[] | null = null;
  let list: { ordered: boolean; items: HandoutLine[] } | null = null;
  const flush = () => {
    if (para) blocks.push({ type: "p", lines: para });
    if (quote) blocks.push({ type: "quote", lines: quote });
    if (list) blocks.push({ type: "list", ...list });
    para = quote = list = null;
  };
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    let m: RegExpExecArray | null;
    if (!line.trim()) {
      flush();
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flush();
      blocks.push({ type: "rule" });
    } else if ((m = /^\s*(#{1,2})\s+(.*)$/.exec(line))) {
      flush();
      blocks.push({ type: m[1].length === 1 ? "h1" : "h2", line: parseHandoutInline(m[2]) });
    } else if ((m = /^\s*>\s?(.*)$/.exec(line))) {
      if (!quote) flush();
      (quote ??= []).push(parseHandoutInline(m[1]));
    } else if ((m = /^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/.exec(line))) {
      const ordered = Boolean(m[2]);
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push(parseHandoutInline(m[3]));
    } else {
      if (!para) flush();
      (para ??= []).push(parseHandoutInline(line));
    }
  }
  flush();
  return blocks;
}

/** What players may receive of a text: redacted parts replaced by blocks, lore links by their words (the entry's own name may be the secret). */
export function redactHandoutText(text: string): string {
  return loreLinksAsText(text).replace(/\|\|(.+?)\|\|/g, (_, inner: string) => `||${"█".repeat(Math.min(inner.length, 40))}||`);
}

type H<N> = (tag: string, props: Record<string, unknown> | null, ...children: Array<N | string>) => N;

/**
 * Blocks as elements, through the app's createElement (React's works): p, h3/h4, blockquote, ul/ol,
 * hr, strong, em, s, and redacted text as a span.handout-redacted of blocks. `loreLink` makes the
 * element for a lore link (null, or left out: its words alone).
 */
export function renderHandoutText<N>(blocks: HandoutBlock[], h: H<N>, loreLink?: (name: string, words: string, key: string) => N | null): N[] {
  const inline = (line: HandoutLine, key: string) =>
    line.map((part, i) => {
      let node: N | string = part.redacted ? h("span", { key: `${key}r${i}`, className: "handout-redacted", "aria-label": "redacted" }, "█".repeat(Math.max(3, Math.min(part.text.length, 40)))) : ((part.lore && loreLink?.(part.lore, part.text, `${key}k${i}`)) || part.text);
      if (part.strike) node = h("s", { key: `${key}s${i}` }, node);
      if (part.italic) node = h("em", { key: `${key}i${i}` }, node);
      if (part.bold) node = h("strong", { key: `${key}b${i}` }, node);
      return typeof node === "string" ? h("span", { key: `${key}t${i}` }, node) : node;
    });
  const lines = (ls: HandoutLine[], key: string) => ls.flatMap((l, i) => [...(i ? [h("br", { key: `${key}br${i}` })] : []), ...inline(l, `${key}l${i}`)]);
  return blocks.map((block, i) => {
    const key = `b${i}`;
    switch (block.type) {
      case "h1":
        return h("h3", { key }, ...inline(block.line, key));
      case "h2":
        return h("h4", { key }, ...inline(block.line, key));
      case "quote":
        return h("blockquote", { key }, ...lines(block.lines, key));
      case "list":
        return h(block.ordered ? "ol" : "ul", { key }, ...block.items.map((item, j) => h("li", { key: `${key}i${j}` }, ...inline(item, `${key}i${j}`))));
      case "rule":
        return h("hr", { key });
      default:
        return h("p", { key }, ...lines(block.lines, key));
    }
  });
}

/** Styles for rendered handout text (scoped to .handout-text), shared by the apps. */
export const HANDOUT_TEXT_CSS = `
.handout-text { line-height: 1.55; overflow-wrap: anywhere; }
.handout-text > :first-child { margin-top: 0; }
.handout-text > :last-child { margin-bottom: 0; }
.handout-text p, .handout-text ul, .handout-text ol, .handout-text blockquote { margin: 0 0 0.8em; }
.handout-text h3 { font-size: 1.5em; margin: 0 0 0.5em; line-height: 1.2; }
.handout-text h4 { font-size: 1.2em; margin: 0 0 0.5em; line-height: 1.25; }
.handout-text ul, .handout-text ol { padding-left: 1.4em; }
.handout-text blockquote { padding-left: 0.8em; border-left: 3px solid currentColor; opacity: 0.85; font-style: italic; }
.handout-text hr { border: 0; border-top: 1px solid currentColor; opacity: 0.4; margin: 1em 0; }
.handout-text .handout-redacted { background: currentColor; border-radius: 2px; letter-spacing: -0.1em; user-select: none; }
`;
