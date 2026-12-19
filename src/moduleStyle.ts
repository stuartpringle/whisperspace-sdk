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
};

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
  };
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

const ROLE_LIMITS = { size: [6, 72], lineHeight: [0.9, 2.5], space: [0, 72], margin: [5, 40] } as const;
export const MODULE_STYLE_TEXT_MAX = 8000;

const text = (font: string, size: number, color: string, extra: Partial<ModuleTextStyle> = {}): ModuleTextStyle => ({
  font, size, color, weight: 400, italic: false, uppercase: false, lineHeight: 1.35, spaceBefore: 0, spaceAfter: 6, background: null, ...extra,
});

/** Built-in starting points. The first is the default. */
export const MODULE_HOUSE_STYLES: ModuleStyle[] = [
  {
    name: "Whisperspace",
    page: { size: "a4", margin: 16, columns: 2, footer: true, notice: true, badge: true },
    accent: "#2563eb",
    roles: {
      body: text("Inter", 9.5, "#1f2937", { lineHeight: 1.4 }),
      heading1: text("Antonio", 30, "#0f172a", { weight: 700, uppercase: true, lineHeight: 1.05, spaceBefore: 6, spaceAfter: 10 }),
      heading2: text("Antonio", 17, "#1d4ed8", { weight: 700, uppercase: true, lineHeight: 1.1, spaceBefore: 12, spaceAfter: 6 }),
      heading3: text("Inter", 11, "#0f172a", { weight: 700, lineHeight: 1.2, spaceBefore: 8, spaceAfter: 4 }),
      readAloud: text("Source Serif 4", 10, "#0f172a", { italic: true, lineHeight: 1.4, spaceBefore: 6, spaceAfter: 8, background: "#e0e7ff" }),
      sidebar: text("Inter", 9, "#1e293b", { lineHeight: 1.35, spaceBefore: 6, spaceAfter: 8, background: "#f1f5f9" }),
      statBlock: text("Share Tech Mono", 8.5, "#111827", { lineHeight: 1.3, spaceBefore: 6, spaceAfter: 8, background: "#f8fafc" }),
      table: text("Inter", 8.5, "#1f2937", { lineHeight: 1.3, spaceAfter: 8 }),
      caption: text("Inter", 7.5, "#64748b", { italic: true, lineHeight: 1.3, spaceAfter: 6 }),
    },
  },
  {
    name: "Clean print",
    page: { size: "a4", margin: 18, columns: 1, footer: true, notice: true, badge: true },
    accent: "#111827",
    roles: {
      body: text("Source Serif 4", 10.5, "#111111", { lineHeight: 1.45 }),
      heading1: text("Source Serif 4", 26, "#111111", { weight: 700, lineHeight: 1.1, spaceBefore: 6, spaceAfter: 10 }),
      heading2: text("Source Serif 4", 16, "#111111", { weight: 700, lineHeight: 1.15, spaceBefore: 12, spaceAfter: 6 }),
      heading3: text("Source Serif 4", 12, "#111111", { weight: 700, lineHeight: 1.2, spaceBefore: 8, spaceAfter: 4 }),
      readAloud: text("Source Serif 4", 10.5, "#111111", { italic: true, lineHeight: 1.45, spaceBefore: 6, spaceAfter: 8 }),
      sidebar: text("IBM Plex Sans", 9.5, "#111111", { lineHeight: 1.35, spaceBefore: 6, spaceAfter: 8 }),
      statBlock: text("IBM Plex Sans", 9, "#111111", { lineHeight: 1.3, spaceBefore: 6, spaceAfter: 8 }),
      table: text("IBM Plex Sans", 9, "#111111", { lineHeight: 1.3, spaceAfter: 8 }),
      caption: text("IBM Plex Sans", 8, "#444444", { italic: true, lineHeight: 1.3, spaceAfter: 6 }),
    },
  },
  {
    name: "Terminal",
    page: { size: "a4", margin: 14, columns: 2, footer: true, notice: true, badge: true },
    accent: "#16a34a",
    roles: {
      body: text("IBM Plex Sans", 9.5, "#0b1f0f", { lineHeight: 1.4 }),
      heading1: text("Orbitron", 24, "#14532d", { weight: 700, uppercase: true, lineHeight: 1.1, spaceBefore: 6, spaceAfter: 10 }),
      heading2: text("Orbitron", 14, "#15803d", { weight: 700, uppercase: true, lineHeight: 1.15, spaceBefore: 12, spaceAfter: 6 }),
      heading3: text("Share Tech Mono", 11, "#14532d", { weight: 400, uppercase: true, lineHeight: 1.2, spaceBefore: 8, spaceAfter: 4 }),
      readAloud: text("VT323", 13, "#052e16", { lineHeight: 1.15, spaceBefore: 6, spaceAfter: 8, background: "#dcfce7" }),
      sidebar: text("Share Tech Mono", 9, "#052e16", { lineHeight: 1.35, spaceBefore: 6, spaceAfter: 8, background: "#f0fdf4" }),
      statBlock: text("Share Tech Mono", 8.5, "#052e16", { lineHeight: 1.3, spaceBefore: 6, spaceAfter: 8, background: "#f0fdf4" }),
      table: text("Share Tech Mono", 8.5, "#0b1f0f", { lineHeight: 1.3, spaceAfter: 8 }),
      caption: text("Share Tech Mono", 7.5, "#3f6212", { lineHeight: 1.3, spaceAfter: 6 }),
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
        } satisfies ModuleTextStyle];
      })
    ) as Record<ModuleTextRole, ModuleTextStyle>,
  };
}

// ---- the style file -----------------------------------------------------------------------------

const ROLE_BY_LABEL = new Map(MODULE_TEXT_ROLES.map((r) => [MODULE_TEXT_ROLE_LABEL[r].toLowerCase(), r]));
const yesNo = (v: boolean) => (v ? "yes" : "no");

/** The style as its text file. */
export function moduleStyleToText(style: ModuleStyle): string {
  const lines = [
    "# Whisperspace module style",
    `name: ${style.name}`,
    `page: ${style.page.size === "a4" ? "A4" : "Letter"}, margin ${style.page.margin}mm, ${style.page.columns} column${style.page.columns === 1 ? "" : "s"}${style.page.footer ? "" : ", no footer"}${style.page.notice ? "" : ", no notice"}${style.page.badge ? "" : ", no badge"}`,
    `accent: ${style.accent}`,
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
      `box: ${s.background ?? "none"}`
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
      default: unknown.push(t);
    }
  }
  return { style: cleanModuleStyle(raw, base), unknown };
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
  }
  return vars;
}
