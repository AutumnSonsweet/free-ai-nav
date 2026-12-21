// Goes over a line: what the message is taken to be, the first checks, then one further matter after
// another and round again. Between rounds it nearly answers. It never does.
import type { Clauses, Group, Line } from './line.ts';
import type { Rng } from './random.ts';
import { spaced } from './text.ts';

/** One step of it, before it is given its time. */
export type Said =
  | {
      type: 'beat';
      clauses: Clauses;
      /** The round it belongs to, and, on its first step, why it could not answer before that. */
      round: string;
      enter: boolean;
      lead: string;
      /** The very first step. */
      open?: { gist: string; guess: [string, string]; next: Clauses };
    }
  | { type: 'almost'; draft: string; retract: string };

/** A step's clauses with a space wherever a number or a Latin word touches Chinese. */
export const tidy = (c: Clauses): Clauses => ({
  ...c,
  o: spaced(c.o),
  why: spaced(c.why),
  find: spaced(c.find),
  but: spaced(c.but),
});

export function* talk(line: Line, rng: Rng): Generator<Said, never> {
  const said = (c: Clauses, round: string, enter = false, lead = '') => ({
    type: 'beat' as const,
    clauses: tidy(c),
    round,
    enter,
    lead,
  });
  const [head, ...rest] = line.first.map((check) => said(check(), line.name));
  if (!head) throw new Error(`nothing to look at in ${line.name}`);
  yield {
    ...said({ v: '理解', o: '用户的消息', why: '', find: '', but: '' }, line.name, true),
    open: { gist: spaced(line.gist), guess: line.guess, next: head.clauses },
  };
  yield* [head, ...rest];

  const groups: Group[] = [
    ...line.more,
    { name: line.name, hook: '前面想好的几句，还要从第一句重新连起来想', checks: line.first },
  ];
  let drafts = 0;
  for (let n = 0; ; n++) {
    const g = groups[n % groups.length] as Group;
    const hook = n < groups.length ? g.hook : `${g.name}，前面想过，还是没有定下来`;
    let lead = spaced(hook);
    if (n === 0 || rng.chance(0.6)) {
      const mine = line.drafts[drafts++];
      const d = mine ?? line.drafts[(drafts - 1) % line.drafts.length];
      yield { type: 'almost', draft: d?.draft ?? '', retract: spaced(mine?.retract ?? hook) };
      // Said already, as what stopped it.
      if (!mine) lead = '';
    }
    for (const [k, check] of g.checks.entries()) {
      yield said(check(), g.name, k === 0, lead);
      lead = '';
    }
  }
}
