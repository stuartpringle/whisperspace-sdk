// Structures to start a module from (the builder's New module wizard): sections with GM-note prompts,
// and the leads, clues, hooks, clocks and tools that structure wants. The prompts are meant to be
// replaced: moduleTemplateLeftovers finds any still there, so the editor can say so before publishing.
import type { ModuleBlock, ModuleClock, ModuleDetails, ModuleHook, ModuleLength, ModuleSection, ModuleTool } from "./platformClient";

export const MODULE_TEMPLATE_IDS = ["blank", "oneshot", "heist", "investigation", "sandbox", "chapters"] as const;
export type ModuleTemplateId = (typeof MODULE_TEMPLATE_IDS)[number];

/** A section of a template: its title, prompts (GM notes) and perhaps a read-aloud prompt, clues and leads by key. */
type TemplateSection = {
  key: string;
  title: string;
  notes: string[];
  readAloud?: string;
  /** Clues found here: their prompt and the section (key) they point to. */
  clues?: Array<{ text: string; to: string }>;
  /** Where play can go next (section keys), perhaps only "if". */
  leads?: Array<{ to: string; if?: string }>;
};

export type ModuleTemplate = {
  id: ModuleTemplateId;
  name: string;
  /** One line for the picker. */
  summary: string;
  length?: ModuleLength;
  tools: ModuleTool[];
  sections: TemplateSection[];
  hooks?: string[];
  clocks?: Array<Omit<ModuleClock, "id">>;
};

const READ_ALOUD = "Read this to the players as the scene opens: what they see, hear and smell. Two or three sentences.";

export const MODULE_TEMPLATES: Record<ModuleTemplateId, ModuleTemplate> = {
  blank: { id: "blank", name: "Blank", summary: "No sections: build it your own way.", tools: [], sections: [] },
  oneshot: {
    id: "oneshot",
    name: "One-shot",
    summary: "One session in three acts: the hook lands, things get worse, the showdown.",
    length: "oneshot",
    tools: [],
    hooks: ["Why the crew gets involved: who asks, what they offer, or what happens to them."],
    sections: [
      { key: "open", title: "Act 1: The hook", readAloud: READ_ALOUD, notes: ["Get the crew moving in the first ten minutes: the job, the trouble, who's involved. End the act with a choice of how to go after it."] },
      { key: "twist", title: "Act 2: Complications", notes: ["Things get harder: a rival, a betrayal, a deadline, a fight. Reveal something that changes what the crew thought was going on."] },
      { key: "climax", title: "Act 3: Showdown", notes: ["The big scene: where it happens, who opposes the crew and what they want, and what's at stake if the crew fails."] },
      { key: "end", title: "Wrap-up", notes: ["What happens after, for each way the showdown could go. Rewards: credits, gear, contacts, skill points."] },
    ],
  },
  heist: {
    id: "heist",
    name: "Heist",
    summary: "A job: the brief, casing the target, the plan, going in, and the getaway, with an alarm clock ticking.",
    length: "oneshot",
    tools: ["clocks"],
    hooks: ["Who hires the crew, what the pay is, and why they can't do it themselves."],
    clocks: [{ name: "Alarm", size: 6, whenFull: "Security locks the site down and reinforcements arrive." }],
    sections: [
      { key: "brief", title: "The job", readAloud: READ_ALOUD, notes: ["The client, the target, the pay and the deadline. What the client isn't telling them."] },
      { key: "case", title: "Casing the target", notes: ["What legwork can turn up: the layout, the guards and their shifts, the security systems, a way in nobody watches. List what each kind of approach learns."] },
      { key: "plan", title: "The plan", notes: ["Let the players plan. Note the target's layers of security here so you can judge their plan, and what each one does when tripped (tick the Alarm clock)."] },
      { key: "in", title: "Going in", notes: ["Each area they pass through: who's there, what's in the way, what makes noise. Tick the Alarm clock when something goes wrong."] },
      { key: "wrong", title: "When it goes wrong", notes: ["The complication nobody planned for: a rival crew, a double-cross, the prize isn't what they were told."] },
      { key: "out", title: "The getaway", notes: ["How they get out, who chases them, and where they can lose them."] },
      { key: "pay", title: "Payday", notes: ["The handover, whether the client pays up, and the fallout: who now wants the crew dead."] },
    ],
  },
  investigation: {
    id: "investigation",
    name: "Investigation",
    summary: "A mystery: three places to dig, each with a clue to the truth (players miss clues, so there are three), then the confrontation.",
    length: "short",
    tools: ["paths"],
    hooks: ["The crime or mystery that brings the crew in, and who wants it solved."],
    sections: [
      { key: "hook", title: "The case", readAloud: READ_ALOUD, notes: ["What happened, as far as anyone knows. The crew can start at any of the three places below."], leads: [{ to: "a" }, { to: "b" }, { to: "c" }] },
      { key: "a", title: "First place to dig", notes: ["A place, a person or a record the crew can look into. Who's there, what they want, and what trouble finding the clue brings."], clues: [{ text: "A clue the crew can find here that points to the truth.", to: "truth" }], leads: [{ to: "b" }, { to: "c" }] },
      { key: "b", title: "Second place to dig", notes: ["Another lead, different from the first: a fight, a negotiation, a hack."], clues: [{ text: "A second clue to the truth, found a different way.", to: "truth" }], leads: [{ to: "a" }, { to: "c" }] },
      { key: "c", title: "Third place to dig", notes: ["The last lead. It may be dangerous: someone knows the crew is asking."], clues: [{ text: "A third clue to the truth, so missing one or two still gets the crew there.", to: "truth" }], leads: [{ to: "a" }, { to: "b" }] },
      { key: "truth", title: "The truth", notes: ["What really happened and who's behind it: what the clues add up to."] },
      { key: "face", title: "Confrontation", notes: ["Facing whoever's behind it: where, how they fight or run, and what it costs the crew to stop them."] },
    ],
  },
  sandbox: {
    id: "sandbox",
    name: "Sandbox",
    summary: "A place to explore: a hub, locations the crew travels between in any order, and factions whose plans advance on clocks.",
    length: "long",
    tools: ["paths", "clocks", "mapkey"],
    hooks: ["What draws the crew to the region, and the first thing they hear about when they arrive."],
    clocks: [
      { name: "First faction's plan", size: 8, whenFull: "What happens when they get what they want." },
      { name: "Second faction's plan", size: 6, whenFull: "What happens when they get what they want." },
    ],
    sections: [
      { key: "hub", title: "The hub", readAloud: READ_ALOUD, notes: ["The crew's base in the region: who they can deal with, rumours that point to the locations, and how word of the factions reaches them. Key the locations on the region's map."], leads: [{ to: "l1" }, { to: "l2" }, { to: "l3" }, { to: "factions", if: "a faction's clock ticks" }] },
      { key: "l1", title: "First location", notes: ["What's here, who holds it (a faction?), what can be gained, and what's dangerous."], leads: [{ to: "hub" }] },
      { key: "l2", title: "Second location", notes: ["What's here, who holds it, what can be gained, and what's dangerous."], leads: [{ to: "hub" }] },
      { key: "l3", title: "Third location", notes: ["What's here, who holds it, what can be gained, and what's dangerous."], leads: [{ to: "hub" }] },
      { key: "factions", title: "Factions", notes: ["Each faction: what it wants, what it does each time its clock ticks, and how it treats the crew. Tick their clocks between sessions or when the crew helps or hinders them."] },
    ],
  },
  chapters: {
    id: "chapters",
    name: "Chapters campaign",
    summary: "A campaign in chapters, each a few sessions, building to a finale, with a threat that grows over time.",
    length: "campaign",
    tools: ["clocks"],
    hooks: ["How the campaign starts: what pulls the crew in and keeps them in."],
    clocks: [{ name: "The threat grows", size: 12, whenFull: "The threat strikes: the finale comes to the crew whether they're ready or not." }],
    sections: [
      { key: "intro", title: "Introduction", readAloud: READ_ALOUD, notes: ["The campaign's premise, the big threat, and how the first session starts."] },
      { key: "c1", title: "Chapter 1", notes: ["What the crew sets out to do, the places and people they meet, and what they learn by the end. Tick the threat clock as the chapter closes."] },
      { key: "c2", title: "Chapter 2", notes: ["The threat shows itself. What gets harder, who turns on the crew, and what they learn by the end."] },
      { key: "c3", title: "Chapter 3", notes: ["The crew goes after the threat. What they need for the finale and what it costs them to get it."] },
      { key: "finale", title: "Finale", notes: ["The last confrontation: where, who, what's at stake, and how the campaign can end."] },
    ],
  },
};

/** Every prompt the templates use, to find ones the author hasn't replaced. */
const TEMPLATE_PROMPTS = new Set(
  Object.values(MODULE_TEMPLATES).flatMap((t) => [
    ...(t.hooks ?? []),
    ...t.sections.flatMap((s) => [...s.notes, ...(s.readAloud ? [s.readAloud] : []), ...(s.clues ?? []).map((c) => c.text)]),
  ])
);

/** A new module's details from a template (ids made with newId). */
export function moduleFromTemplate(id: ModuleTemplateId, newId: () => string): Pick<ModuleDetails, "sections" | "tools" | "hooks" | "clocks" | "length"> {
  const t = MODULE_TEMPLATES[id];
  const ids = new Map(t.sections.map((s) => [s.key, newId()]));
  const sections: ModuleSection[] = t.sections.map((s) => {
    const blocks: ModuleBlock[] = [
      ...(s.readAloud ? [{ id: newId(), type: "readAloud" as const, text: s.readAloud }] : []),
      ...s.notes.map((text) => ({ id: newId(), type: "text" as const, text })),
      ...(s.clues ?? []).map((c) => ({ id: newId(), type: "clue" as const, text: c.text, to: ids.get(c.to) })),
    ];
    const leads = (s.leads ?? []).map((l) => ({ to: ids.get(l.to)!, ...(l.if ? { if: l.if } : {}) }));
    return { id: ids.get(s.key)!, title: s.title, blocks, ...(leads.length ? { leads } : {}) };
  });
  const hooks: ModuleHook[] = (t.hooks ?? []).map((text) => ({ id: newId(), text }));
  const clocks: ModuleClock[] = (t.clocks ?? []).map((c) => ({ id: newId(), ...c }));
  return { sections, tools: [...t.tools], ...(hooks.length ? { hooks } : {}), ...(clocks.length ? { clocks } : {}), ...(t.length ? { length: t.length } : {}) };
}

/** Where a module still has a template's prompt text: hooks, and sections by title. */
export function moduleTemplateLeftovers(module: Pick<ModuleDetails, "sections" | "hooks">): string[] {
  const where: string[] = [];
  if ((module.hooks ?? []).some((h) => TEMPLATE_PROMPTS.has(h.text.trim()))) where.push("Hooks");
  for (const s of module.sections ?? []) {
    if (s.blocks.some((b) => (b.type === "text" || b.type === "readAloud" || b.type === "clue") && TEMPLATE_PROMPTS.has(b.text.trim()))) where.push(s.title || "Untitled section");
  }
  return where;
}
