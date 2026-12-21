import type { Beat, Run } from '../engine/run.ts';
import { type BaseRender, type Persona, unlead } from './common.ts';

/**
 * Pairs a run with a persona: returns what the persona makes of each beat, in order. Personas
 * keep state across beats (the wordings used, the plan), so every beat must pass through once, in
 * order, even the ones that end up folded away.
 */
export function direct<R extends BaseRender, S>(
  p: Persona<R, S>,
  run: Run,
  text: string,
): (b: Beat) => R {
  const store = p.init(run.seed, text);
  // What is still open comes bare: each persona puts its own 但、可、不过 before it.
  return (b) => p.render(b.type === 'beat' ? { ...b, but: unlead(b.but) } : b, store);
}
