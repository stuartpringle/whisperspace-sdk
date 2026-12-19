// Text taken from PDF pages (the builder's PDF importer reads pages with pdf.js): page text from
// pdf.js text items, tidying wrapped lines into paragraphs, a selection as a new section, and the
// page ranges a PDF's bookmarks cover. Pure, so the importer and its tests share them.

/** The parts of a pdf.js text item used here (TextItem: str, hasEOL, transform [a b c d x y], height). */
export type PdfTextItem = { str: string; hasEOL?: boolean; transform?: number[]; height?: number };

/**
 * A page's text from its pdf.js items, in the order pdf.js gives them: line ends where pdf.js marks
 * them, and a blank line where the gap to the next line is well over a line's height (a new paragraph).
 */
export function textFromPdfItems(items: PdfTextItem[]): string {
  let out = "";
  let lastY: number | null = null;
  let lastHeight = 0;
  for (const item of items) {
    const y = item.transform?.[5];
    const height = item.height ?? 0;
    // A new line after an EOL: a big drop from the last line is a paragraph break.
    if (out.endsWith("\n") && lastY !== null && y !== undefined && lastHeight > 0 && Math.abs(lastY - y) > lastHeight * 1.8) {
      out += "\n";
    }
    out += item.str;
    if (item.hasEOL) out += "\n";
    if (y !== undefined && item.str.trim()) {
      lastY = y;
      lastHeight = height || lastHeight;
    }
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const LIST_LINE = /^(?:[-*•▪◦–]\s+|\d{1,3}(?:\s*[-–—]\s*\d{1,3})?\s*[.:)\]]\s+|\d{1,3}\s+\S)/;

/**
 * Wrapped lines joined back into paragraphs: a line runs on into the next unless a blank line,
 * a list item, a line ending in ":" or a short line ends it (wrapped lines run nearly the full
 * width, so a line well short of the longest is a heading, a label or a paragraph's last line),
 * as does a sentence's end before a short line;
 * words split by a hyphen at a line end are rejoined. Bullets become "- ". Blank lines stay.
 */
export function tidyPdfText(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").replace(/­/g, "").split("\n").map((l) => l.trim());
  const widest = Math.max(0, ...lines.map((l) => l.length));
  // Lines this long or longer were probably wrapped; shorter ones end where they end. (Narrow text: no such rule.)
  const wrapped = widest >= 30 ? widest * 0.6 : 0;
  const paragraphs: string[] = [];
  let current = "";
  let lastLine = "";
  const flush = () => {
    if (current) paragraphs.push(current);
    current = "";
  };
  for (const raw of lines) {
    if (!raw) {
      lastLine = "";
      flush();
      if (paragraphs.length && paragraphs[paragraphs.length - 1] !== "") paragraphs.push("");
      continue;
    }
    const line = raw.replace(/^[•▪◦*]\s*/, "- ");
    // Also a sentence's end followed by a short line (a heading after a paragraph's full last line).
    const ended = lastLine.length < wrapped || /:$/.test(lastLine) || (/[.!?"”]$/.test(lastLine) && raw.length < wrapped);
    lastLine = raw;
    if (LIST_LINE.test(line) || ended) {
      flush();
      current = line;
      continue;
    }
    if (!current) {
      current = line;
      continue;
    }
    // A word split over two lines ("cor-\nridor"); a hyphen before a capital is kept ("Kael-\nVarn" stays apart).
    if (/[A-Za-z]-$/.test(current) && /^[a-z]/.test(line)) current = current.slice(0, -1) + line;
    else current += " " + line;
  }
  flush();
  while (paragraphs[paragraphs.length - 1] === "") paragraphs.pop();
  // Each paragraph (or list item) on its own line; the "" entries become the blank lines between paragraphs.
  return paragraphs.join("\n");
}

/** A selection as a section: the first line is the title (the rest is its text), or a stand-in title. */
export function sectionFromPdfText(text: string, fallbackTitle = "New section"): { title: string; text: string } {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const first = lines.findIndex((l) => l.trim());
  if (first < 0) return { title: fallbackTitle, text: "" };
  const title = lines[first].trim();
  // A long first line is a paragraph, not a heading.
  if (title.length > 80) return { title: fallbackTitle, text: text.trim() };
  return { title: title.replace(/[.:]$/, ""), text: lines.slice(first + 1).join("\n").trim() };
}

/** A bookmark (outline entry) with the 1-based page it points at. */
export type PdfBookmark = { title: string; page: number };

/**
 * The pages each bookmark covers, in page order: from its page up to the page before the next
 * bookmark (or the same page when the next starts there), the last running to the end.
 */
export function pdfBookmarkRanges(bookmarks: PdfBookmark[], pageCount: number): Array<PdfBookmark & { endPage: number }> {
  const sorted = bookmarks
    .filter((b) => b.title.trim() && b.page >= 1 && b.page <= pageCount)
    .map((b) => ({ title: b.title.trim(), page: b.page }))
    .sort((a, b) => a.page - b.page);
  return sorted.map((b, i) => {
    const next = sorted[i + 1];
    return { ...b, endPage: next ? Math.max(b.page, next.page - 1) : pageCount };
  });
}

/** The longest text one module block holds (the API's MODULE_TEXT_MAX). */
export const MODULE_TEXT_MAX = 4000;

/**
 * Text cut into pieces that each fit a module block: at paragraph breaks where it can, then at
 * line ends, then at spaces, and only mid-word for a run with no break at all.
 */
export function splitModuleText(text: string, max = MODULE_TEXT_MAX): string[] {
  const pieces: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const window = rest.slice(0, max + 1);
    let cut = window.lastIndexOf("\n\n");
    if (cut < max / 2) cut = window.lastIndexOf("\n");
    if (cut < max / 2) cut = window.lastIndexOf(" ");
    if (cut <= 0) cut = max;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces;
}
