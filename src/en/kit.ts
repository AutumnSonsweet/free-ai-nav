// What the five English ways share: draws that do not come back soon, and the words that stand
// for the message in a sentence.
import { mulberry32, type Rng } from '../engine/random.ts';
import type { Reading } from './read.ts';

const NAMES: Record<string, string> = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  'c++': 'C++',
  'c#': 'C#',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  php: 'PHP',
  golang: 'Go',
  r: 'R',
  powershell: 'PowerShell',
};
/** A language as it is written: Python, JavaScript, French. */
const langName = (s: string) =>
  NAMES[s.toLowerCase()] ?? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export const cap = (s: string) =>
  s.replace(/^([“"]?)(\p{Ll})/u, (_, a: string, b: string) => a + b.toUpperCase());

/** A draft in quotes, closed with a full stop where it does not end on a mark of its own. */
export const closed = (d: string) => `“${d}”${/[.!?:…{]$/.test(d) ? '' : '.'}`;

/** A quote that ends on a mark of its own needs no full stop after it: “Is it?”, not “Is it?”. */
export const endQuotes = (s: string) => s.replace(/([.!?…])”\./g, '$1”');

/** A number as a sentence says it: 391, 12.5, 0.333. */
const num = (n: number) =>
  Number.isInteger(n) ? n.toLocaleString('en-US') : String(Number(n.toPrecision(6)));

/** “the poem”, “the email”: what is being made, once it has been named. */
export function theThing(r: Reading): string {
  if (r.want === 'translate') return 'the translation';
  if (r.want === 'math') return 'the answer';
  if (r.thing) return `the ${r.thing.replace(/^e-mail$/, 'email')}`;
  if (r.want === 'code') return 'the code';
  if (r.want === 'greet' || r.want === 'thanks' || r.want === 'chat') return 'the reply';
  return 'the answer';
}

/** The message in a few words: what he wants made, what he asks about, or else his own words. */
export const matterOf = (r: Reading) => r.task || r.topic || r.quote;

/** What they asked for: the thing to make, or else the question in their words. */
export const askedOf = (r: Reading) => r.task || r.quote;

/**
 * Fills {it} {the} {topic} {lang} {who} {a} {b} {sum} {value} {quote} {thing}; as a sentence, it
 * starts with a capital.
 */
export function fill(s: string, r: Reading, sentence = true): string {
  const v: Record<string, string> = {
    it: matterOf(r),
    the: theThing(r),
    topic: r.topic,
    lang: r.lang && langName(r.lang),
    who: r.who,
    a: r.options?.[0] ?? '',
    b: r.options?.[1] ?? '',
    sum: r.sum?.text ?? '',
    value: r.sum ? num(r.sum.value) : '',
    quote: r.quote,
    thing: r.thing,
  };
  const out = endQuotes(s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? ''));
  if (!sentence) return out;
  // A sentence that starts with a token starts with a capital.
  return out.replace(/(^|[.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
}

/** Whether every token a line needs has something to stand for. */
export function fits(s: string, r: Reading): boolean {
  for (const [, k] of s.matchAll(/\{(\w+)\}/g)) {
    if (k === 'topic' && !r.topic) return false;
    if (k === 'lang' && !r.lang) return false;
    if (k === 'who' && !r.who) return false;
    if ((k === 'a' || k === 'b') && !r.options) return false;
    if ((k === 'sum' || k === 'value') && !r.sum) return false;
    if (k === 'thing' && !r.thing) return false;
  }
  return true;
}

/** Draws from lists so that nothing comes back until the rest of its list has had a turn. */
export class Deck {
  readonly rng: Rng;
  private readonly left = new Map<string, number[]>();
  private readonly last = new Map<string, number>();
  constructor(seed: number) {
    this.rng = mulberry32(seed ^ 0x2545f491);
  }
  draw<T>(key: string, xs: readonly T[]): T {
    let left = this.left.get(key);
    if (!left?.length) {
      left = [...xs.keys()];
      for (let i = left.length - 1; i > 0; i--) {
        const j = this.rng.int(i + 1);
        [left[i], left[j]] = [left[j] as number, left[i] as number];
      }
      // Not the same one twice in a row across a reshuffle.
      if (left.length > 1 && left.at(-1) === this.last.get(key)) left.unshift(left.pop() as number);
      this.left.set(key, left);
    }
    const i = left.pop() as number;
    this.last.set(key, i);
    return xs[i] as T;
  }
}

/** A word of a draft worth stopping at: long enough, and not a small one. */
export function wordIn(draft: string, rng: Rng): string {
  const ws = draft
    .replace(/[“”"]/g, '')
    .split(/[^A-Za-z'’-]+/)
    .map((w) => w.replace(/^['’-]+|['’-]+$/g, ''))
    .filter(
      (w) =>
        w.length >= 4 &&
        !/['’]/.test(w) &&
        !/^(?:this|that|with|from|have|they|them|then|than|what|when|your|just|into|only|were|will|would|there|their|about|been)$/i.test(
          w,
        ),
    );
  return ws.length ? (ws[rng.int(ws.length)] as string) : '';
}
