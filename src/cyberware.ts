// Installed cyberware in a few facts the sheets and the builder share (rules: Equipment & Gear, "Using Cyberware").
import type { CyberState } from "./types";

type Implant = { type?: string; tier?: number; cyber?: CyberState };

export const implantTier = (item: { tier?: number }): number => Math.max(0, Math.trunc(Number(item.tier ?? 1)));
/** "Cyberware has durability equal to twice its tier." */
export function implantDurability(item: Implant): { current: number; max: number } {
  const max = implantTier(item) * 2;
  return { max, current: Math.max(0, max - Math.max(0, Math.trunc(item.cyber?.damage ?? 0))) };
}
/** "Broken cyberware (0 durability) is always shut down and cannot be booted up." */
export const isBrokenImplant = (item: Implant): boolean => implantDurability(item).max > 0 && implantDurability(item).current <= 0;
/** In the body: it has no bulk there. */
export const isInstalledImplant = (item: Implant): boolean => item.type === "cyberware" && !!item.cyber?.installed;
/** Installed, booted up and in one piece: the only state that does anything. */
export const isRunningImplant = (item: Implant): boolean => isInstalledImplant(item) && !!item.cyber?.booted && !isBrokenImplant(item);

/** Each booted up piece's tier added together, against the Cybernetics rank it mustn't exceed. */
export function cyberwareLoad(who: { inventory?: Implant[]; skills?: Record<string, number> }): { total: number; rank: number } {
  return {
    total: (who.inventory ?? []).filter(isRunningImplant).reduce((n, i) => n + implantTier(i), 0),
    rank: Math.max(0, Math.trunc(Number(who.skills?.cybernetics ?? 0))),
  };
}
