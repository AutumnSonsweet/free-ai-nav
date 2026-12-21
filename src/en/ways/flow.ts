// The order of an English way's steps, the same for all five: it opens on the message, writes a
// first version, and from then on finds something wrong with it, weighs what is still open, or
// goes off on its own way's errands; after a few minutes its mind wanders too. Each way says it
// all in its own voice. A matter not to be played with gets its plain lines instead, and no more.
import type { Rng } from '../../engine/random.ts';
import type { Step } from '../../ways/kit.ts';
import type { Deck } from '../kit.ts';
import { type Concern, concernsOf, draftsOf, faultOf, soberOf } from '../matter.ts';
import type { Reading } from '../read.ts';

/** What a step is made with. */
export interface Ctx {
  r: Reading;
  deck: Deck;
  rng: Rng;
  /** Steps made so far. */
  n: number;
  /** The time and the day, as they are now. */
  clock: () => Date;
}

/** Where a way had got to: how many steps, and what the last was on. */
interface At {
  step: number;
  on: string;
}

export type Make = (k: Ctx) => Step;

/** How one product thinks, in English. */
export interface Voice {
  /** The first steps: what the message is taken to be. */
  open(k: Ctx): Step[];
  /** A version written whole: the first when `nth` is 0, then the ones after it. */
  draft(d: string, nth: number, k: Ctx): Step;
  /** Something wrong with draft `d`; `next` is what it tries instead. */
  fault(said: string, d: string, next: string, k: Ctx): Step;
  concern(c: Concern, k: Ctx): Step;
  /** Its own errands, which run out and come round again. */
  own: Make[];
  /** Where its mind goes after a few minutes. */
  drift: Make[];
  /** A plain line on a matter not to be played with. */
  sober(title: string, text: string, k: Ctx): Step;
  /** A message the user sent while it thought. */
  read(text: string, k: Ctx): Step;
  /** Going on after it was stopped, at the user's word. */
  back(text: string, at: At, k: Ctx): Step;
  /** The same question asked again. */
  again(at: At, k: Ctx): Step;
}

/** About three minutes of steps, after which it may wander. */
const WANDER = 18;

const MOVES = ['fault', 'concern', 'own', 'fault', 'concern', 'own', 'draft'] as const;

export function* flow(v: Voice, k: Ctx): Generator<Step, never> {
  const { r } = k;
  const step = (s: Step) => {
    k.n++;
    return s;
  };
  if (r.sober) {
    const lines = soberOf(r, r.sober);
    // It reads the message first, then goes over the rest in no set order.
    const [title, text] = lines[0] as [string, string];
    yield step(v.sober(title, text, k));
    for (;;) {
      const [title, text] = k.deck.draw('sober', lines.slice(1));
      yield step(v.sober(title, text, k));
    }
  }
  for (const s of v.open(k)) yield step(s);
  const drafts = draftsOf(r);
  const concerns = concernsOf(r);
  let d = k.deck.draw('draft', drafts);
  let versions = 0;
  const first = v.draft(d, versions++, k);
  const seen = new Set([first.text]);
  yield step(first);
  let faults = 0;
  const make = (): Step => {
    const move = k.n > WANDER && k.rng.chance(0.3) ? 'drift' : k.deck.draw('move', MOVES);
    if (move === 'fault') {
      let next = k.deck.draw('draft', drafts);
      if (next === d) next = k.deck.draw('draft', drafts);
      const s = v.fault(faultOf(d, k.rng, faults++), d, next, k);
      d = next;
      return s;
    }
    if (move === 'concern') return v.concern(k.deck.draw('concern', concerns), k);
    if (move === 'draft') {
      d = k.deck.draw('draft', drafts);
      return v.draft(d, versions++, k);
    }
    return k.deck.draw(move, move === 'own' ? v.own : v.drift)(k);
  };
  for (;;) {
    // What was said already is not said again while there is anything else to say.
    let s = make();
    for (let tries = 0; seen.has(s.text) && tries < 30; tries++) s = make();
    seen.add(s.text);
    yield step(s);
  }
}

const two = (n: number) => String(n).padStart(2, '0');
/** 9:41 PM */
export const clockTime = (d: Date) => {
  const h = d.getHours() % 12 || 12;
  return `${h}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
export const weekday = (d: Date) =>
  ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
    d.getDay()
  ] as string;
/** A part of the day, for saying when it is: morning, afternoon, evening, night. */
export const partOfDay = (d: Date) => {
  const h = d.getHours();
  return h < 5
    ? 'the middle of the night'
    : h < 12
      ? 'morning'
      : h < 18
        ? 'afternoon'
        : h < 22
          ? 'evening'
          : 'night';
};
