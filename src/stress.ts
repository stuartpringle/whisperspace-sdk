// Stress rules shared by the sheets and the builder (core's test/stress.test.ts checks them against the published text).

/**
 * Effective Cool Under Fire: the skills-derived CUF, minus CUF spent (e.g.
 * "Spend 1 CUF to Pass" a Crucible test), plus status effects. One rule for
 * the sheet display, the Crucible test, and the Stress Penalty.
 */
export function effectiveCuf(opts: { baseCuf: number; cufLoss?: number; statusDelta?: number }): number {
  const afterLoss = Math.max(0, Math.trunc(opts.baseCuf) - Math.max(0, Math.trunc(opts.cufLoss ?? 0)));
  return Math.max(0, afterLoss + Math.trunc(opts.statusDelta ?? 0));
}

/** "Stress has a minimum of 0 and a maximum of 8." */
export const STRESS_MAX = 8;

/** From here up, stress is in the PTSD range. */
export const PTSD_STRESS = 6;
export const inPtsdRange = (stress: number): boolean => Math.trunc(stress) >= PTSD_STRESS;

/** A character's stress and effective Cool Under Fire (NPCs have no Stress Penalty). */
export type StressState = { stress: number; cuf: number };

/**
 * The Stress Penalty as a modifier (0 or less): "Stress Penalty = ½ stress (rounded up) - Cool Under Fire".
 * It's on the first roll to use an action or reaction each round; in the PTSD range, on every roll.
 */
export function stressPenalty({ stress, cuf }: StressState): number {
  const over = Math.ceil(Math.max(0, Math.trunc(stress)) / 2) - Math.trunc(cuf);
  return over > 0 ? -over : 0;
}

/** How far over the DC a character's extreme success is: 4, or 6 in the PTSD range. */
export const extremeSuccessBy = (stress: number): number => (inPtsdRange(stress) ? 6 : 4);

/** What a character's stress does to their rolls, worded the same everywhere; "" when nothing. */
export function stressEffectText(state: StressState): string {
  const penalty = stressPenalty(state);
  const ptsd = inPtsdRange(state.stress);
  return [
    penalty ? `Stress Penalty ${penalty} on ${ptsd ? "every roll" : "the first roll to use an action or reaction each round"}` : "",
    ptsd ? "Extreme successes need 6 over the DC" : "",
  ].filter(Boolean).join(". ");
}
