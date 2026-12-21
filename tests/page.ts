// A page for the tests: what it thinks with is there already, not loaded.
import type { Thinker } from '../src/chat/controller.ts';
import { remake, TurnPlayer } from '../src/chat/player.ts';
import type { AnyPersona, TurnRecord } from '../src/chat/turn.ts';
import type { EntryId } from '../src/data/ids.ts';
import { createRun, type RunOptions } from '../src/engine/run.ts';
import type { BaseRender } from '../src/personas/common.ts';
import { direct } from '../src/personas/direct.ts';
import { mindOf, PERSONAS } from '../src/personas/registry.ts';

export const personaOf = (id: EntryId) => PERSONAS[id] as AnyPersona<BaseRender>;

export const thinkerOf = (id: EntryId) => async (): Promise<Thinker> => ({
  mind: mindOf(id),
  TurnPlayer,
  remake,
});

/** Lets what was promised come, as what the page thinks with does a moment after it is up. */
export const settled = () => new Promise((then) => setTimeout(then, 0));

export const playerOf = (id: EntryId, turns: TurnRecord[], k = 0, kept: number[] = []) =>
  new TurnPlayer(turns, k, personaOf(id), mindOf(id), kept);

/** A run of one entry, as its page would start it. */
export const runOf = (id: EntryId, text: string, more: Partial<RunOptions> = {}) =>
  createRun({
    text,
    startedAt: Date.UTC(2026, 11, 13, 15, 41),
    mind: mindOf(id),
    pace: PERSONAS[id].pace,
    ...PERSONAS[id].engine,
    ...more,
  });

/** What `n` steps of a run put on the page of that entry. */
export function showsOf(id: EntryId, text: string, n: number, more: Partial<RunOptions> = {}) {
  const run = runOf(id, text, more);
  const render = direct(personaOf(id), run, text);
  return Array.from({ length: n }, () => render(run.next()));
}
