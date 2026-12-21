// A module's print style (module["style"]): page setup, an accent colour, and a text style per role
// (body, headings, read-aloud, sidebars, stat blocks, tables, captions). The builder's print view
// lays the module out with it (Save as PDF). Styles travel as a small readable text file, a style
// sheet in Markdown-like sections, so authors can share them:
//
//   # Whisperspace module style
//   name: Clean print
//   page: A4, margin 18mm, 2 columns
//   accent: #1d4ed8
//
//   ## Body
//   font: Source Serif 4
//   size: 10pt
//   ...
//
// Fonts are open-licence ones the builder bundles (MODULE_FONTS), or a font file the module carries
// ("file:<module file id>").

export const MODULE_TEXT_ROLES = ["body", "heading1", "heading2", "heading3", "readAloud", "sidebar", "statBlock", "table", "caption"] as const;
export type ModuleTextRole = (typeof MODULE_TEXT_ROLES)[number];
export const MODULE_TEXT_ROLE_LABEL: Record<ModuleTextRole, string> = {
  body: "Body",
  heading1: "Heading 1",
  heading2: "Heading 2",
  heading3: "Heading 3",
  readAloud: "Read aloud",
  sidebar: "Sidebar",
  statBlock: "Stat block",
  table: "Table",
  caption: "Caption",
};
export const MODULE_TEXT_ROLE_HINT: Record<ModuleTextRole, string> = {
  body: "GM notes and most text.",
  heading1: "Chapter and section titles.",
  heading2: "Parts of a section (the story, hooks, appendices).",
  heading3: "Smaller headings: NPC names, table titles.",
  readAloud: "Boxed text read out to the players.",
  sidebar: "Clues, leads and other boxed notes for the GM.",
  statBlock: "NPC stat blocks.",
  table: "Roll tables, loot, encounters and the map key.",
  caption: "Picture captions, page furniture, small print.",
};

/** Roles printed as boxes, whose border can be styled. */
export const MODULE_BOX_ROLES = ["readAloud", "sidebar", "statBlock", "table"] as const satisfies readonly ModuleTextRole[];
export const MODULE_BORDER_STYLES = ["none", "line", "double", "dashed", "bar", "cut"] as const;
export type ModuleBorderStyle = (typeof MODULE_BORDER_STYLES)[number];
export const MODULE_BORDER_STYLE_LABEL: Record<ModuleBorderStyle, string> = {
  none: "None",
  line: "Line",
  double: "Double line",
  dashed: "Dashed",
  bar: "Bar down the left",
  cut: "Cut corners",
};
/** A box's edge. */
export type ModuleBoxBorder = {
  style: ModuleBorderStyle;
  /** Points. */
  width: number;
  /** #rrggbb, or null for the style's accent colour. */
  color: string | null;
  /** Points: how round the corners are (line, double, dashed), or how big the cut (cut). */
  radius: number;
};

/** A picture stretched around a box at its corners and edges (CSS border-image, "9-slice"). */
export type ModuleBorderImage = {
  /** A module image file id, or MODULE_OFFICIAL_ART "official:<name>". */
  fileId: string;
  /** Percent of the picture's width/height that is corner (1-50). */
  slice: number;
  /** Points: how thick the edge prints. */
  width: number;
};

export type ModuleTextStyle = {
  font: string;
  /** Points. */
  size: number;
  /** #rrggbb */
  color: string;
  weight: number;
  italic: boolean;
  uppercase: boolean;
  /** Line height as a multiple of the size. */
  lineHeight: number;
  /** Points of space before and after. */
  spaceBefore: number;
  spaceAfter: number;
  /** The box's fill (read aloud, sidebars, stat blocks usually have one); null for no box. */
  background: string | null;
  /** The box's edge (box roles, MODULE_BOX_ROLES). */
  border: ModuleBoxBorder;
  /** A picture around the box in place of the border (box roles); null for none. */
  borderImage: ModuleBorderImage | null;
};

export type ModulePageFit = "cover" | "contain" | "tile";
export const MODULE_PAGE_FIT_LABEL: Record<ModulePageFit, string> = { cover: "Fill the page", contain: "Fit inside the page", tile: "Tile" };
/** A picture behind the page. strength: 0-100, how strongly it shows (100 as it is; lower fades it into the paper). */
export type ModulePageImage = { fileId: string; fit: ModulePageFit; strength: number };
/** Page art and layout (all optional; printer-friendly drops the colour, pictures and frame). */
export type ModulePageArt = {
  /** Paper colour, #rrggbb, or null for white. */
  color: string | null;
  /** Behind every page. */
  image: ModulePageImage | null;
  /** Behind page 1 instead of `image`. */
  firstPageImage: { fileId: string; fit: "cover" | "contain" } | null;
  /** A transparent picture over every page, stretched to the paper's edges: borders, corner art, a console bezel. */
  frame: { fileId: string } | null;
  /** Page 1 is a cover: the module's cover picture across the page, the title and byline over it. */
  coverPage: boolean;
  /** "page": every section (each level-2 heading) starts on a new page. */
  sectionBreak: "none" | "page";
};

/**
 * Art that comes with Whisperspace, for presets: "official:<id>" in a style's pictures. Made by
 * people (official content is AI-free). Empty until there is some; the builder serves each at
 * /module-art/<id>.png.
 */
export const MODULE_OFFICIAL_ART: Array<{ id: string; name: string; use: "background" | "frame" | "border" }> = [];
export const isOfficialArt = (ref: string) => ref.startsWith("official:");

export type ModulePageSize = "a4" | "letter";
export type ModuleStyle = {
  name: string;
  page: {
    size: ModulePageSize;
    /** mm */ margin: number;
    columns: 1 | 2;
    /** A small line at the foot of each page: "{title} · v{version} · Made with Whisperspace · whisperspace.com" (MODULE_FOOTER). On unless turned off. */
    footer: boolean;
    /** The creator licence notice on the first page (creatorKit.ts). On unless turned off; printed once CREATOR_KIT_LIVE. */
    notice: boolean;
    /** The "Compatible with Whisperspace" badge in the bottom corner of page 1. On unless turned off; printed once CREATOR_KIT_LIVE. */
    badge: boolean;
  } & ModulePageArt;
  /** Rules, box edges, flowchart lines. */
  accent: string;
  roles: Record<ModuleTextRole, ModuleTextStyle>;
};

/** Fonts the builder bundles for print, all under licences that allow embedding them in PDFs. */
export const MODULE_FONTS: Array<{ family: string; kind: "serif" | "sans" | "display" | "mono" | "hand"; licence: string }> = [
  { family: "Inter", kind: "sans", licence: "OFL-1.1" },
  { family: "IBM Plex Sans", kind: "sans", licence: "OFL-1.1" },
  { family: "Source Serif 4", kind: "serif", licence: "OFL-1.1" },
  { family: "EB Garamond", kind: "serif", licence: "OFL-1.1" },
  { family: "Antonio", kind: "display", licence: "OFL-1.1" },
  { family: "Orbitron", kind: "display", licence: "OFL-1.1" },
  { family: "Share Tech Mono", kind: "mono", licence: "OFL-1.1" },
  { family: "VT323", kind: "mono", licence: "OFL-1.1" },
  { family: "Special Elite", kind: "display", licence: "Apache-2.0" },
  { family: "Caveat", kind: "hand", licence: "OFL-1.1" },
];
const FALLBACK: Record<(typeof MODULE_FONTS)[number]["kind"], string> = {
  serif: "Georgia, serif", sans: "system-ui, sans-serif", display: '"Arial Narrow", sans-serif', mono: '"Courier New", monospace', hand: "cursive",
};
/** A CSS font-family for a style's font: the family, then a fallback of its kind. fileFamily: the family a module font file was loaded as. */
export function moduleFontStack(font: string, fileFamily: (fileId: string) => string = (id) => `ws-font-${id}`): string {
  const fileId = moduleFontFileId(font);
  if (fileId) return `"${fileFamily(fileId)}", system-ui, sans-serif`;
  const known = MODULE_FONTS.find((f) => f.family === font);
  return `"${font}", ${FALLBACK[known?.kind ?? "sans"]}`;
}
/** A font file the module carries (a module file of kind "font"). */
export const moduleFontFileRef = (fileId: string) => `file:${fileId}`;
export const moduleFontFileId = (font: string): string | null => (font.startsWith("file:") ? font.slice(5) : null);

const ROLE_LIMITS = { size: [6, 72], lineHeight: [0.9, 2.5], space: [0, 72], margin: [5, 40], borderWidth: [0.25, 6], radius: [0, 24] } as const;
export const MODULE_STYLE_TEXT_MAX = 8000;

const NO_BORDER: ModuleBoxBorder = { style: "none", width: 1, color: null, radius: 0 };
export const NO_PAGE_ART: ModulePageArt = { color: null, image: null, firstPageImage: null, frame: null, coverPage: false, sectionBreak: "none" };
/** The accent bar boxes have always had (3px). */
const BAR: ModuleBoxBorder = { style: "bar", width: 2.25, color: null, radius: 0 };
const text = (font: string, size: number, color: string, extra: Partial<ModuleTextStyle> = {}): ModuleTextStyle => ({
  font, size, color, weight: 400, italic: false, uppercase: false, lineHeight: 1.35, spaceBefore: 0, spaceAfter: 6, background: null, border: NO_BORDER, borderImage: null, ...extra,
});

/** Built-in starting points. The first is the default. */
export const MODULE_HOUSE_STYLES: ModuleStyle[] = [
  {
    name: "Whisperspace",
    page: { size: "a4", margin: 16, columns: 2, footer: true, notice: true, badge: true, ...NO_PAGE_ART },
    accent: "#2563eb",
    roles: {
      body: text("Inter", 9.5, "#1f2937", { lineHeight: 1.4 }),
      heading1: text("Antonio", 30, "#0f172a", { weight: 700, uppercase: true, lineHeight: 1.05, spaceBefore: 6, spaceAfter: 10 }),
      heading2: text("Antonio", 17, "#1d4ed8", { weight: 700, uppercase: true, lineHeight: 1.1, spaceBefore: 12, spaceAfter: 6 }),
      heading3: text("Inter", 11, "#0f172a", { weight: 700, lineHeight: 1.2, spaceBefore: 8, spaceAfter: 4 }),
      readAloud: text("Source Serif 4", 10, "#0f172a", { italic: true, lineHeight: 1.4, spaceBefore: 6, spaceAfter: 8, background: "#e0e7ff", border: BAR }),
      sidebar: text("Inter", 9, "#1e293b", { lineHeight: 1.35, spaceBefore: 6, spaceAfter: 8, background: "#f1f5f9", border: BAR }),
      statBlock: text("Share Tech Mono", 8.5, "#111827", { lineHeight: 1.3, spaceBefore: 6, spaceAfter: 8, background: "#f8fafc", border: BAR }),
      table: text("Inter", 8.5, "#1f2937", { lineHeight: 1.3, spaceAfter: 8 }),
      caption: text("Inter", 7.5, "#64748b", { italic: true, lineHeight: 1.3, spaceAfter: 6 }),
    },
  },
  {
    name: "Clean print",
    page: { size: "a4", margin: 18, columns: 1, footer: true, notice: true, badge: true, ...NO_PAGE_ART },
    accent: "#111827",
    roles: {
      body: text("Source Serif 4", 10.5, "#111111", { lineHeight: 1.45 }),
      heading1: text("Source Serif 4", 26, "#111111", { weight: 700, lineHeight: 1.1, spaceBefore: 6, spaceAfter: 10 }),
      heading2: text("Source Serif 4", 16, "#111111", { weight: 700, lineHeight: 1.15, spaceBefore: 12, spaceAfter: 6 }),
      heading3: text("Source Serif 4", 12, "#111111", { weight: 700, lineHeight: 1.2, spaceBefore: 8, spaceAfter: 4 }),
      readAloud: text("Source Serif 4", 10.5, "#111111", { italic: true, lineHeight: 1.45, spaceBefore: 6, spaceAfter: 8, border: BAR }),
      sidebar: text("IBM Plex Sans", 9.5, "#111111", { lineHeight: 1.35, spaceBefore: 6, spaceAfter: 8, border: BAR }),
      statBlock: text("IBM Plex Sans", 9, "#111111", { lineHeight: 1.3, spaceBefore: 6, spaceAfter: 8, border: BAR }),
      table: text("IBM Plex Sans", 9, "#111111", { lineHeight: 1.3, spaceAfter: 8 }),
      caption: text("IBM Plex Sans", 8, "#444444", { italic: true, lineHeight: 1.3, spaceAfter: 6 }),
    },
  },
  {
    name: "Terminal",
    page: { size: "a4", margin: 14, columns: 2, footer: true, notice: true, badge: true, ...NO_PAGE_ART },
    accent: "#16a34a",
    roles: {
      body: text("IBM Plex Sans", 9.5, "#0b1f0f", { lineHeight: 1.4 }),
      heading1: text("Orbitron", 24, "#14532d", { weight: 700, uppercase: true, lineHeight: 1.1, spaceBefore: 6, spaceAfter: 10 }),
      heading2: text("Orbitron", 14, "#15803d", { weight: 700, uppercase: true, lineHeight: 1.15, spaceBefore: 12, spaceAfter: 6 }),
      heading3: text("Share Tech Mono", 11, "#14532d", { weight: 400, uppercase: true, lineHeight: 1.2, spaceBefore: 8, spaceAfter: 4 }),
      readAloud: text("VT323", 13, "#052e16", { lineHeight: 1.15, spaceBefore: 6, spaceAfter: 8, background: "#dcfce7", border: BAR }),
      sidebar: text("Share Tech Mono", 9, "#052e16", { lineHeight: 1.35, spaceBefore: 6, spaceAfter: 8, background: "#f0fdf4", border: BAR }),
      statBlock: text("Share Tech Mono", 8.5, "#052e16", { lineHeight: 1.3, spaceBefore: 6, spaceAfter: 8, background: "#f0fdf4", border: BAR }),
      table: text("Share Tech Mono", 8.5, "#0b1f0f", { lineHeight: 1.3, spaceAfter: 8 }),
      caption: text("Share Tech Mono", 7.5, "#3f6212", { lineHeight: 1.3, spaceAfter: 6 }),
    },
  },
  {
    // Page art without pictures: a paper colour and cut-corner boxes.
    name: "Field manual",
    page: { size: "a4", margin: 16, columns: 2, footer: true, notice: true, badge: true, ...NO_PAGE_ART, color: "#f6f1e4" },
    accent: "#b45309",
    roles: {
      body: text("IBM Plex Sans", 9.5, "#1c1917", { lineHeight: 1.4 }),
      heading1: text("Antonio", 30, "#1c1917", { weight: 700, uppercase: true, lineHeight: 1.05, spaceBefore: 6, spaceAfter: 10 }),
      heading2: text("Antonio", 17, "#92400e", { weight: 700, uppercase: true, lineHeight: 1.1, spaceBefore: 12, spaceAfter: 6 }),
      heading3: text("IBM Plex Sans", 11, "#1c1917", { weight: 700, lineHeight: 1.2, spaceBefore: 8, spaceAfter: 4 }),
      readAloud: text("Source Serif 4", 10, "#1c1917", { italic: true, lineHeight: 1.4, spaceBefore: 6, spaceAfter: 8, background: "#fdf8ec", border: { style: "double", width: 3, color: null, radius: 0 } }),
      sidebar: text("IBM Plex Sans", 9, "#292524", { lineHeight: 1.35, spaceBefore: 6, spaceAfter: 8, background: "#efe6d2", border: { style: "cut", width: 1, color: null, radius: 8 } }),
      statBlock: text("Share Tech Mono", 8.5, "#1c1917", { lineHeight: 1.3, spaceBefore: 6, spaceAfter: 8, background: "#fdf8ec", border: { style: "cut", width: 1, color: "#78716c", radius: 8 } }),
      table: text("IBM Plex Sans", 8.5, "#1c1917", { lineHeight: 1.3, spaceAfter: 8, border: { style: "line", width: 0.75, color: "#a8a29e", radius: 3 } }),
      caption: text("IBM Plex Sans", 7.5, "#57534e", { italic: true, lineHeight: 1.3, spaceAfter: 6 }),
    },
  },
];
export const DEFAULT_MODULE_STYLE = MODULE_HOUSE_STYLES[0];

// ---- checking -----------------------------------------------------------------------------------

const HEX = /^#[0-9a-fA-F]{6}$/;
const num = (v: unknown, [lo, hi]: readonly [number, number], fallback: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? Math.round(Math.max(lo, Math.min(hi, n)) * 100) / 100 : fallback;
};
const colour = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v.trim()) ? v.trim().toLowerCase() : fallback);
const font = (v: unknown, fallback: string) => {
  if (typeof v !== "string") return fallback;
  const f = v.trim();
  if (/^file:[A-Za-z0-9_-]{1,64}$/.test(f)) return f;
  return MODULE_FONTS.find((m) => m.family.toLowerCase() === f.toLowerCase())?.family ?? fallback;
};

const PICTURE = /^(?:official:[a-z0-9-]{1,40}|[A-Za-z0-9_-]{1,64})$/;
const picture = (v: unknown): string | null => (typeof v === "string" && PICTURE.test(v) ? v : null);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : null);

function cleanBorderImage(raw: unknown): ModuleBorderImage | null {
  const r = obj(raw);
  const fileId = picture(r?.fileId);
  return r && fileId ? { fileId, slice: num(r.slice, [1, 50], 30), width: num(r.width, [2, 48], 12) } : null;
}

function cleanPageArt(page: Record<string, unknown>, base: Partial<ModulePageArt>): ModulePageArt {
  const has = (k: string) => k in page;
  const image = (raw: unknown, fits: readonly string[]) => {
    const r = obj(raw);
    const fileId = picture(r?.fileId);
    return r && fileId ? { fileId, fit: fits.includes(r.fit as string) ? (r.fit as ModulePageFit) : "cover" } : null;
  };
  const bg = image(page.image, ["cover", "contain", "tile"]);
  const first = image(page.firstPageImage, ["cover", "contain"]);
  const frame = picture(obj(page.frame)?.fileId);
  return {
    color: has("color") ? (page.color === null ? null : colour(page.color, "") || null) : base.color ?? null,
    image: has("image") ? (bg ? { ...bg, strength: Math.round(num(obj(page.image)?.strength, [0, 100], 100)) } : null) : base.image ?? null,
    firstPageImage: has("firstPageImage") ? (first as ModulePageArt["firstPageImage"]) : base.firstPageImage ?? null,
    frame: has("frame") ? (frame ? { fileId: frame } : null) : base.frame ?? null,
    coverPage: typeof page.coverPage === "boolean" ? page.coverPage : base.coverPage ?? false,
    sectionBreak: page.sectionBreak === "page" || page.sectionBreak === "none" ? page.sectionBreak : base.sectionBreak ?? "none",
  };
}

/** Every picture a style uses (page art and border pictures), each once. */
export function moduleStylePictures(style: ModuleStyle): string[] {
  const p = style.page;
  const refs = [p.image?.fileId, p.firstPageImage?.fileId, p.frame?.fileId, ...MODULE_TEXT_ROLES.map((r) => style.roles[r].borderImage?.fileId)];
  return [...new Set(refs.filter((r): r is string => !!r))];
}

/** Whether a style has page art that printer-friendly would leave out. */
export const moduleStyleHasPageArt = (style: ModuleStyle) => !!(style.page.color || style.page.image || style.page.firstPageImage || style.page.frame);

/** The style for printing at home: no paper colour, page pictures or frame (boxes keep their borders). */
export function printerFriendlyStyle(style: ModuleStyle): ModuleStyle {
  return { ...style, page: { ...style.page, color: null, image: null, firstPageImage: null, frame: null } };
}

/** A style with picture references this module doesn't have dropped (a style file from another module); and how many were. */
export function withModulePictures(style: ModuleStyle, has: (fileId: string) => boolean): { style: ModuleStyle; dropped: number } {
  let dropped = 0;
  const keep = <T extends { fileId: string } | null>(v: T): T | null => {
    if (!v || isOfficialArt(v.fileId) || has(v.fileId)) return v;
    dropped++;
    return null;
  };
  const page = { ...style.page, image: keep(style.page.image), firstPageImage: keep(style.page.firstPageImage), frame: keep(style.page.frame) };
  const roles = Object.fromEntries(MODULE_TEXT_ROLES.map((r) => [r, { ...style.roles[r], borderImage: keep(style.roles[r].borderImage) }])) as ModuleStyle["roles"];
  return { style: { ...style, page, roles }, dropped };
}

// ---- readable text --------------------------------------------------------------------------------

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
/** WCAG contrast ratio of two #rrggbb colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** Text that's hard to read against what's behind it (its box, or the paper): below 4.5:1. */
export function moduleStyleContrastProblems(style: ModuleStyle): Array<{ role: ModuleTextRole; ratio: number }> {
  const paper = style.page.color ?? "#ffffff";
  return MODULE_TEXT_ROLES.flatMap((role) => {
    const s = style.roles[role];
    const ratio = Math.round(contrastRatio(s.color, s.background ?? paper) * 10) / 10;
    return ratio < 4.5 ? [{ role, ratio }] : [];
  });
}

function cleanBorder(raw: unknown, base: ModuleBoxBorder): ModuleBoxBorder {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    style: MODULE_BORDER_STYLES.includes(r.style as ModuleBorderStyle) ? (r.style as ModuleBorderStyle) : base.style,
    width: num(r.width, ROLE_LIMITS.borderWidth, base.width),
    color: r.color === null || r.color === "accent" ? null : "color" in r ? colour(r.color, base.color ?? "") || null : base.color,
    radius: num(r.radius, ROLE_LIMITS.radius, base.radius),
  };
}

/** The border as the style file writes it: "bar 2.25pt accent", "line 1pt #334155 corner 4pt", "none". */
export function moduleBorderText(b: ModuleBoxBorder): string {
  if (b.style === "none") return "none";
  const corner = b.radius ? ` corner ${b.radius}pt` : "";
  return `${b.style} ${b.width}pt ${b.color ?? "accent"}${corner}`;
}

function borderFromText(value: string): Record<string, unknown> {
  const style = value.match(/^(none|line|double|dashed|bar|cut)\b/i)?.[1].toLowerCase();
  const width = value.match(/([\d.]+)\s*pt\b/i);
  const color = value.match(/#[0-9a-f]{6}\b|\baccent\b/i)?.[0];
  const radius = value.match(/\b(?:corner|round)\s+([\d.]+)/i);
  return {
    ...(style ? { style } : {}),
    ...(width ? { width: parseFloat(width[1]) } : {}),
    ...(color ? { color: color.toLowerCase() === "accent" ? null : color } : {}),
    ...(radius ? { radius: parseFloat(radius[1]) } : {}),
  };
}

/** A style as sent or loaded, checked: unknown fonts fall back, numbers are kept in range, missing parts filled from `base`. */
export function cleanModuleStyle(raw: unknown, base: ModuleStyle = DEFAULT_MODULE_STYLE): ModuleStyle {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const page = (r.page && typeof r.page === "object" ? r.page : {}) as Record<string, unknown>;
  const roles = (r.roles && typeof r.roles === "object" ? r.roles : {}) as Record<string, any>;
  return {
    name: typeof r.name === "string" && r.name.trim() ? r.name.slice(0, 60) : base.name,
    page: {
      size: page.size === "letter" || page.size === "a4" ? page.size : base.page.size,
      margin: num(page.margin, ROLE_LIMITS.margin, base.page.margin),
      columns: page.columns === 1 || page.columns === 2 ? page.columns : base.page.columns,
      footer: typeof page.footer === "boolean" ? page.footer : base.page.footer ?? true,
      notice: typeof page.notice === "boolean" ? page.notice : base.page.notice ?? true,
      badge: typeof page.badge === "boolean" ? page.badge : base.page.badge ?? true,
      ...cleanPageArt(page, base.page),
    },
    accent: colour(r.accent, base.accent),
    roles: Object.fromEntries(
      MODULE_TEXT_ROLES.map((role) => {
        const b = base.roles[role];
        const s = (roles[role] && typeof roles[role] === "object" ? roles[role] : {}) as Record<string, unknown>;
        const weight = num(s.weight, [100, 900], b.weight);
        const flag = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
        return [role, {
          font: font(s.font, b.font),
          size: num(s.size, ROLE_LIMITS.size, b.size),
          color: colour(s.color, b.color),
          weight: Math.round(weight / 100) * 100,
          lineHeight: num(s.lineHeight, ROLE_LIMITS.lineHeight, b.lineHeight),
          spaceBefore: num(s.spaceBefore, ROLE_LIMITS.space, b.spaceBefore),
          spaceAfter: num(s.spaceAfter, ROLE_LIMITS.space, b.spaceAfter),
          italic: flag(s.italic, b.italic),
          uppercase: flag(s.uppercase, b.uppercase),
          background: s.background === null || s.background === "none" ? null : colour(s.background, b.background ?? "") || null,
          border: cleanBorder(s.border, b.border ?? NO_BORDER),
          borderImage: "borderImage" in s ? cleanBorderImage(s.borderImage) : b.borderImage ?? null,
        } satisfies ModuleTextStyle];
      })
    ) as Record<ModuleTextRole, ModuleTextStyle>,
  };
}

// ---- the style file -----------------------------------------------------------------------------

const ROLE_BY_LABEL = new Map(MODULE_TEXT_ROLES.map((r) => [MODULE_TEXT_ROLE_LABEL[r].toLowerCase(), r]));
const yesNo = (v: boolean) => (v ? "yes" : "no");

/** Page art as style file lines (pictures by file id: they belong to one module, or are official art). */
function pageArtLines(p: ModulePageArt): string[] {
  return [
    ...(p.color ? [`paper: ${p.color}`] : []),
    ...(p.image ? [`background: ${p.image.fileId}, ${p.image.fit}, strength ${p.image.strength}%`] : []),
    ...(p.firstPageImage ? [`first page: ${p.firstPageImage.fileId}, ${p.firstPageImage.fit}`] : []),
    ...(p.frame ? [`frame: ${p.frame.fileId}`] : []),
    ...(p.coverPage ? ["cover page: yes"] : []),
    ...(p.sectionBreak === "page" ? ["sections: new page"] : []),
  ];
}
const pictureFromText = (value: string, fits: readonly string[]) => {
  const [fileId, ...rest] = value.split(",").map((x) => x.trim());
  const fit = rest.find((r) => fits.includes(r.toLowerCase()))?.toLowerCase();
  const strength = value.match(/strength\s*([\d.]+)/i);
  return /^none$/i.test(fileId) ? null : { fileId, ...(fit ? { fit } : {}), ...(strength ? { strength: parseFloat(strength[1]) } : {}) };
};

/** The style as its text file. */
export function moduleStyleToText(style: ModuleStyle): string {
  const lines = [
    "# Whisperspace module style",
    `name: ${style.name}`,
    `page: ${style.page.size === "a4" ? "A4" : "Letter"}, margin ${style.page.margin}mm, ${style.page.columns} column${style.page.columns === 1 ? "" : "s"}${style.page.footer ? "" : ", no footer"}${style.page.notice ? "" : ", no notice"}${style.page.badge ? "" : ", no badge"}`,
    `accent: ${style.accent}`,
    ...pageArtLines(style.page),
  ];
  for (const role of MODULE_TEXT_ROLES) {
    const s = style.roles[role];
    lines.push(
      "",
      `## ${MODULE_TEXT_ROLE_LABEL[role]}`,
      `font: ${s.font}`,
      `size: ${s.size}pt`,
      `colour: ${s.color}`,
      `weight: ${s.weight}`,
      `italic: ${yesNo(s.italic)}`,
      `capitals: ${yesNo(s.uppercase)}`,
      `line height: ${s.lineHeight}`,
      `space before: ${s.spaceBefore}pt`,
      `space after: ${s.spaceAfter}pt`,
      `box: ${s.background ?? "none"}`,
      ...((MODULE_BOX_ROLES as readonly ModuleTextRole[]).includes(role)
        ? [`border: ${moduleBorderText(s.border)}`, ...(s.borderImage ? [`border picture: ${s.borderImage.fileId}, corner ${s.borderImage.slice}%, width ${s.borderImage.width}pt`] : [])]
        : [])
    );
  }
  return lines.join("\n") + "\n";
}

/** A style from its text file (or a JSON style): what it says, checked; lines it didn't understand are listed. */
export function moduleStyleFromText(input: string, base: ModuleStyle = DEFAULT_MODULE_STYLE): { style: ModuleStyle; unknown: string[] } {
  const source = input.slice(0, MODULE_STYLE_TEXT_MAX);
  if (source.trim().startsWith("{")) {
    try {
      return { style: cleanModuleStyle(JSON.parse(source), base), unknown: [] };
    } catch {
      return { style: base, unknown: ["Not valid JSON."] };
    }
  }
  const raw: Record<string, any> = { page: {}, roles: {} };
  const unknown: string[] = [];
  let role: ModuleTextRole | null = null;
  for (const line of source.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || /^#\s/.test(t) && !t.startsWith("##")) continue;
    const heading = t.match(/^##\s+(.+)$/);
    if (heading) {
      role = ROLE_BY_LABEL.get(heading[1].trim().toLowerCase()) ?? null;
      if (!role) unknown.push(t);
      continue;
    }
    const m = t.match(/^([A-Za-z ]+):\s*(.*)$/);
    if (!m) {
      unknown.push(t);
      continue;
    }
    const key = m[1].trim().toLowerCase();
    const value = m[2].trim();
    if (!role) {
      if (key === "name") raw.name = value;
      else if (key === "accent") raw.accent = value;
      else if (key === "paper") raw.page.color = /^(none|white)$/i.test(value) ? null : value;
      else if (key === "background") raw.page.image = pictureFromText(value, ["cover", "contain", "tile"]);
      else if (key === "first page") raw.page.firstPageImage = pictureFromText(value, ["cover", "contain"]);
      else if (key === "frame") raw.page.frame = pictureFromText(value, []);
      else if (key === "cover page") raw.page.coverPage = /^(yes|true|on)$/i.test(value);
      else if (key === "sections") raw.page.sectionBreak = /new page/i.test(value) ? "page" : "none";
      else if (key === "page") {
        if (/\bletter\b/i.test(value)) raw.page.size = "letter";
        else if (/\ba4\b/i.test(value)) raw.page.size = "a4";
        const margin = value.match(/margin\s*([\d.]+)/i);
        if (margin) raw.page.margin = parseFloat(margin[1]);
        const cols = value.match(/(\d)\s*columns?/i);
        if (cols) raw.page.columns = Number(cols[1]);
        for (const part of ["footer", "notice", "badge"] as const) raw.page[part] = !new RegExp(`\\bno\\s+${part}\\b`, "i").test(value);
      } else unknown.push(t);
      continue;
    }
    const s = (raw.roles[role] ??= {});
    const n = parseFloat(value);
    const bool = /^(yes|true|on)$/i.test(value) ? true : /^(no|false|off)$/i.test(value) ? false : undefined;
    switch (key) {
      case "font": s.font = value; break;
      case "size": s.size = n; break;
      case "colour": case "color": s.color = value; break;
      case "weight": s.weight = /bold/i.test(value) ? 700 : /normal|regular/i.test(value) ? 400 : n; break;
      case "italic": s.italic = bool; break;
      case "capitals": case "uppercase": s.uppercase = bool; break;
      case "line height": s.lineHeight = n; break;
      case "space before": s.spaceBefore = n; break;
      case "space after": s.spaceAfter = n; break;
      case "box": case "background": s.background = /^none$/i.test(value) ? null : value; break;
      case "border": s.border = borderFromText(value); break;
      case "border picture": {
        const [fileId] = value.split(",").map((x) => x.trim());
        const slice = value.match(/corner\s*([\d.]+)/i);
        const width = value.match(/width\s*([\d.]+)/i);
        s.borderImage = /^none$/i.test(fileId) ? null : { fileId, ...(slice ? { slice: parseFloat(slice[1]) } : {}), ...(width ? { width: parseFloat(width[1]) } : {}) };
        break;
      }
      default: unknown.push(t);
    }
  }
  return { style: cleanModuleStyle(raw, base), unknown };
}

/** A box's edge as CSS custom properties: -border, -border-left, -radius, -clip, -pad. */
function borderCssVars(p: string, b: ModuleBoxBorder): Record<string, string> {
  const color = b.color ?? "var(--ms-accent)";
  // A double line needs room for two lines and the gap.
  const line = (kind: string) => `${kind === "double" ? Math.max(b.width, 2.25) : b.width}pt ${kind} ${color}`;
  const all = b.style === "none" || b.style === "bar" ? "none" : line(b.style === "double" || b.style === "dashed" ? b.style : "solid");
  const cut = Math.max(b.radius, 4);
  return {
    [`${p}-border`]: all,
    [`${p}-border-left`]: b.style === "bar" ? line("solid") : all,
    [`${p}-radius`]: b.style === "line" || b.style === "double" || b.style === "dashed" ? `${b.radius}pt` : "0",
    [`${p}-clip`]: b.style === "cut" ? `polygon(${cut}pt 0, 100% 0, 100% calc(100% - ${cut}pt), calc(100% - ${cut}pt) 100%, 0 100%, 0 ${cut}pt)` : "none",
    [`${p}-pad`]: b.style === "none" ? "0" : "0.4em 0.6em",
  };
}

/** CSS custom properties for a style (the print view sets these on its page). */
export function moduleStyleCssVars(style: ModuleStyle, fontFamily: (font: string) => string = (f) => moduleFontStack(f)): Record<string, string> {
  const vars: Record<string, string> = { "--ms-accent": style.accent, "--ms-margin": `${style.page.margin}mm`, "--ms-columns": String(style.page.columns) };
  for (const role of MODULE_TEXT_ROLES) {
    const s = style.roles[role];
    const p = `--ms-${role}`;
    vars[`${p}-font`] = fontFamily(s.font);
    vars[`${p}-size`] = `${s.size}pt`;
    vars[`${p}-color`] = s.color;
    vars[`${p}-weight`] = String(s.weight);
    vars[`${p}-style`] = s.italic ? "italic" : "normal";
    vars[`${p}-case`] = s.uppercase ? "uppercase" : "none";
    vars[`${p}-line`] = String(s.lineHeight);
    vars[`${p}-before`] = `${s.spaceBefore}pt`;
    vars[`${p}-after`] = `${s.spaceAfter}pt`;
    vars[`${p}-bg`] = s.background ?? "transparent";
    Object.assign(vars, borderCssVars(p, s.border));
  }
  return vars;
}
