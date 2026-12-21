// What the five personas share: how they put clauses into sentences, and the shapes they hand to
// the skins. Each persona has its own voice; nothing here writes a sentence.
import type { Pace } from '../engine/pace.ts';
import { mulberry32 } from '../engine/random.ts';
import type { Beat, GlitchKind, RunOptions } from '../engine/run.ts';
import { cpLen } from '../engine/text.ts';
import type { Step } from '../ways/kit.ts';

/** A tool call as a persona names it; the skin decides how it looks. */
export interface ToolShow {
  label: string;
  arg?: string;
  out?: string;
}

export interface Glitch {
  kind: GlitchKind;
  text: string;
}

/** Everything a skin is handed for one beat has at least the status line. */
export interface BaseRender {
  status: string;
  /** An answer it starts to give and takes back. */
  draft?: string;
  glitch?: Glitch;
}

export interface Persona<R extends BaseRender, S = unknown> {
  id: string;
  name: string;
  /** The model a chat starts with, as the page shows it. */
  model: string;
  effort?: string;
  placeholder: string;
  footer: string;
  /** How big its context is and how fast it thinks, as the product does. */
  engine: Pick<RunOptions, 'context' | 'rate'>;
  /** How it waits, writes and pauses, as the product does. */
  pace: Pace;
  /** The same at another effort, where the product lets one choose it. */
  paceAt?(effort: string | undefined): Pace;
  /** What a message stands for, where it is a command that sends a prompt of its own. */
  expand?(text: string): string;
  /** What it keeps from one beat to the next; `text` is the message. */
  init(seed: number, text: string): S;
  render(b: Beat, store: S): R;
}

/**
 * Wordings drawn so that none comes back soon: a wording used stays out until about two thirds of
 * its pool has had a turn, and which of the rest comes next is left to the run's seed. The same
 * seed, with the beats passed through in order, draws the same wordings.
 */
export class Words {
  private readonly next: () => number;
  private readonly recent = new Map<string, number[]>();
  constructor(seed: number) {
    this.next = mulberry32(seed ^ 0x5bd1e995).next;
  }
  pick<T>(key: string, xs: readonly T[]): T {
    const free = this.free(key, xs.length);
    return this.take(key, xs, free[Math.floor(this.next() * free.length)] ?? 0);
  }
  /** As pick, with all that is free put in a new order first. */
  shuffled<T>(key: string, xs: readonly T[]): T {
    const free = this.free(key, xs.length);
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [free[i], free[j]] = [free[j] as number, free[i] as number];
    }
    return this.take(key, xs, free[0] ?? 0);
  }
  /** True about `p` of the time. */
  chance(p: number): boolean {
    return this.next() < p;
  }
  /** The indexes not picked in the last two thirds of the pool's length. */
  private free(key: string, len: number): number[] {
    const out = new Set((this.recent.get(key) ?? []).slice(-Math.floor((len * 2) / 3)));
    return [...Array(len).keys()].filter((i) => !out.has(i));
  }
  private take<T>(key: string, xs: readonly T[], i: number): T {
    const r = this.recent.get(key) ?? [];
    r.push(i);
    if (r.length > xs.length) r.shift();
    this.recent.set(key, r);
    return xs[i] as T;
  }
}

/** Steps between two replies that are typed out and taken back, and the shortest worth typing. */
const APART = 4;
const WHOLE = 8;
/** 直接写「…」、改成「…」、有一版最省事：「…」: what comes next is put down as a reply. */
const WRITES = /(?:[先再另就也行]写|直接写|接着写|(?:写|改|改短)成|最省事|这样)[，：]?$/;

/**
 * The replies its steps write down, to be typed under the thinking and taken back: the last one a
 * step quotes, unless it is the message itself or what was typed before.
 */
export class Drafts {
  private since = APART;
  private last = '';
  private readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
  of(step: Step): string | undefined {
    this.since++;
    if (this.since < APART) return undefined;
    const quoted = [...step.text.matchAll(/「([^「」]+)」/g)].at(-1);
    const draft = quoted?.[1] ?? '';
    if (step.kin !== 'draft' && !WRITES.test(step.text.slice(0, quoted?.index))) return undefined;
    if (cpLen(draft) < WHOLE || this.last.includes(draft) || this.text.includes(draft))
      return undefined;
    this.since = 0;
    this.last = draft;
    return draft;
  }
}

/** The tools of a step, by the names its way gives them. */
export const toolsOf = (step: Step): ToolShow[] =>
  (step.tools ?? []).map(({ name, arg, out }) => ({ label: name, arg, out: out?.join('\n') }));

/**
 * A clause without the 但、可是、不过 it starts with, for a sentence that puts its own; nor the
 * 也就是说、所以 that cannot follow a colon or a 不过.
 */
export const unlead = (s: string) =>
  s
    .replace(
      /^(?:(?:也就是说|换句话说|那就是说|这就是说|所以|因此|因而|于是|而且|并且|另外)，?|可是|但是|不过|然而|可(?![以能行惜爱怕见靠口])|但(?![凡愿]))/,
      '',
    )
    // 是A还是B、是哪三条 read on from 问题是 / 可是 / 没把握的是 without a second 是.
    .replace(/^是(?=[^。；]*还是|哪|几|谁|什么|多少)/, '');

/** What a sentence says just before it goes on to what is open; a clause after it needs no 可 of its own. */
const TURNS = /(?:但|可|可是|但是|不过|然而|只是|还没想好的是，|还要想清楚的是，)$/;
/** Characters that come up at the end of one clause and the start of the next: 就是 + 是他的事. */
const DOUBLED = /^[是的了在可但就还也都]$/;
/** Words whose first character is their own, and is not to be dropped. */
const WORD_HEAD =
  /^(?:的确|了解|了结|了不起|在意|在乎|在线|在场|是非|可以|可能|可行|可惜|可靠|可见|可口|可怜|可爱|但凡|但愿|就算|就业|还原|还款|还是|也许|都市)/;
const WORD_TAIL = /(?:为了|除了|目的|现在|正在|存在|实在|还是|但是|可是|就是|也是|都是)$/;

/** `right` as it reads after `left`: no second 但, no character said twice over the joint. */
function seam(left: string, right: string): string {
  let r = TURNS.test(left) ? unlead(right) : right;
  const end = left.slice(-1);
  if (end && DOUBLED.test(end) && r.startsWith(end)) {
    if (!WORD_HEAD.test(r)) r = r.slice(1);
    else if (WORD_TAIL.test(left) || end === '是') r = `，${r}`;
  }
  return r;
}

/**
 * A sentence put together from clauses written apart from each other: every joint between the
 * template and a clause is looked at, so a wording never says 是是 or 不过可是.
 */
export function join(parts: TemplateStringsArray, ...clauses: (string | number)[]): string {
  let out = parts[0] as string;
  clauses.forEach((c, i) => {
    out += seam(out, String(c));
    out += seam(out, parts[i + 1] as string);
  });
  return out;
}

/** Joins Chinese without a space and Latin with one. */
const glue = (a: string, b: string) =>
  /[A-Za-z0-9]$/.test(a) || /^[A-Za-z0-9]/.test(b) ? `${a} ${b}` : a + b;

export const title = (b: { v: string; o: string }) => glue(b.v, b.o);

const HAN_THEN_LATIN = /(\p{Script=Han})([A-Za-z0-9])/gu;
const LATIN_THEN_HAN = /([A-Za-z0-9%])(\p{Script=Han})/gu;

/**
 * Puts the space Chinese text takes between a character and a Latin word or a number, wherever
 * stitching clauses together left it out. What is quoted in 「」 is the user's and stays as is.
 */
export const tidy = (text: string) =>
  text
    // “「好」” says the same as 「好」.
    .replace(/“(「[^「」“”]*」)”/g, '$1')
    .split(/(「[^」]*」)/)
    .map((part, k) =>
      k % 2 ? part : part.replace(HAN_THEN_LATIN, '$1 $2').replace(LATIN_THEN_HAN, '$1 $2'),
    )
    .join('');

export const glitch = (
  kind: GlitchKind | undefined,
  map: Record<GlitchKind, string>,
): Glitch | undefined => kind && { kind, text: map[kind] };
