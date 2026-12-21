// What ChatGPT finds wrong with each word of its own draft.
import type { Kit } from '../kit.ts';
import type { Reading } from '../read.ts';
import { asked } from './doubts-asked.ts';
import { done } from './doubts-done.ts';
import { said } from './doubts-said.ts';
import { namingRows, voiceOf } from './voice.ts';

export interface Doubt {
  on: RegExp;
  title: string;
  say: () => string;
  to: (draft: string) => string;
  search?: string;
}

export type Row = [
  RegExp,
  string,
  string | string[] | (() => string),
  string | string[] | ((d: string) => string),
  string?,
];

export function doubts(r: Reading, k: Kit): Doubt[] {
  const { reasons, terms, verdicts } = asked(r, k);
  const { choices, methods } = done(r, k);
  const replies = said(r, k);
  const by: Partial<Record<Reading['want'], Row[]>> = {
    why: [...reasons, ...verdicts.slice(1, 2)],
    what: [...terms, ...namingRows(r)],
    fact: terms,
    is: voiceOf(r)?.rows ?? verdicts,
    should: verdicts,
    versus: choices,
    pick: choices,
    how: methods,
  };
  return (by[r.want] ?? replies).map(([re, title, say, to, search]) => ({
    on: re,
    title,
    say: () =>
      typeof say === 'function' ? say() : typeof say === 'string' ? say : k.one(re.source, say),
    to:
      typeof to === 'function'
        ? to
        : () => (typeof to === 'string' ? to : k.one(`after ${re.source}`, to)),
    search,
  }));
}
