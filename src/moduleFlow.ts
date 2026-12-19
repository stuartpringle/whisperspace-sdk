// How a module's sections link up: leads ("play can go on to…") and clues that point at a section.
// The builder and Owlbear show each section's ways in and out from this, and the builder warns
// about sections play can't reach and conclusions with fewer than three clues.
import type { ModuleClue, ModuleDetails, ModuleLead, ModuleSection } from "./platformClient";
import { sectionClues } from "./moduleBlocks";

export type SectionLinks = {
  /** Clues in other sections that point here. */
  cluesIn: Array<{ from: ModuleSection; clue: ModuleClue }>;
  /** Leads in other sections to here. */
  leadsIn: Array<{ from: ModuleSection; lead: ModuleLead }>;
  /** This section's leads, to the sections they go to. */
  leadsOut: Array<{ to: ModuleSection; lead: ModuleLead }>;
  /** This section's clues that point somewhere. */
  cluesOut: Array<{ to: ModuleSection; clue: ModuleClue }>;
};

export type ModuleFlow = {
  links: Map<string, SectionLinks>;
  /** Any leads or clue targets at all (if none, the sections simply run in order). */
  branching: boolean;
  /** Sections play can't reach from the first (only worked out when the module branches). */
  unreached: ModuleSection[];
  /** Sections clues point at, but fewer than CLUES_WANTED of them. */
  fewClues: Array<{ section: ModuleSection; count: number }>;
};

/** Clues an important conclusion wants (if the players miss one or two, they can still get there). */
export const CLUES_WANTED = 3;

/**
 * Links between a module's sections. A section with no leads and no clues pointing onward carries on
 * to the next section in order, so linear stretches of a branching module still count as reached.
 */
export function moduleFlow(module: Pick<ModuleDetails, "sections">): ModuleFlow {
  const sections = module.sections;
  const byId = new Map(sections.map((s) => [s.id, s]));
  const links = new Map<string, SectionLinks>(sections.map((s) => [s.id, { cluesIn: [], leadsIn: [], leadsOut: [], cluesOut: [] }]));
  for (const from of sections) {
    const mine = links.get(from.id)!;
    for (const lead of from.leads ?? []) {
      const to = byId.get(lead.to);
      if (!to || to.id === from.id) continue;
      mine.leadsOut.push({ to, lead });
      links.get(to.id)!.leadsIn.push({ from, lead });
    }
    for (const clue of sectionClues(from)) {
      const to = clue.to ? byId.get(clue.to) : undefined;
      if (!to) continue;
      mine.cluesOut.push({ to, clue });
      if (to.id !== from.id) links.get(to.id)!.cluesIn.push({ from, clue });
    }
  }
  const branching = [...links.values()].some((l) => l.leadsOut.length || l.cluesOut.length);

  const unreached: ModuleSection[] = [];
  if (branching && sections.length) {
    const seen = new Set<string>([sections[0].id]);
    const queue = [0];
    while (queue.length) {
      const i = queue.shift()!;
      const out = links.get(sections[i].id)!;
      const next = out.leadsOut.length || out.cluesOut.length ? [...out.leadsOut, ...out.cluesOut].map((l) => sections.indexOf(l.to)) : i + 1 < sections.length ? [i + 1] : [];
      for (const j of next) {
        if (seen.has(sections[j].id)) continue;
        seen.add(sections[j].id);
        queue.push(j);
      }
    }
    unreached.push(...sections.filter((s) => !seen.has(s.id)));
  }

  const fewClues = sections
    .map((section) => ({ section, count: links.get(section.id)!.cluesIn.length }))
    .filter((f) => f.count > 0 && f.count < CLUES_WANTED);
  return { links, branching, unreached, fewClues };
}
