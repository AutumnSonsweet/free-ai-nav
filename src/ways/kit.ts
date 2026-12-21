// What the five ways of thinking share: the shape of a step, draws that do not come back too
// soon, the clock, the notes the topics hold, and the count of how much of it is about the message.

import { fnv1a, mulberry32, type Rng } from '../engine/random.ts';
import { cpLen, hhmm, spaced } from '../engine/text.ts';
import type { Note, NoteOf, Pack, Topics, Use } from '../topics/note.ts';
import {
  brief,
  closest,
  focus,
  follows,
  headword,
  kindly,
  link,
  near,
  tells,
  textOf,
  topicsOf,
} from './about.ts';
import type { Reading, Want } from './read.ts';
import { KEPT } from './said.ts';
import { clashes } from './settled.ts';
import { suits } from './suits.ts';
import { TECHNICAL } from './words.ts';
import { ownPacks } from './work/index.ts';

export interface Tool {
  name: string;
  arg?: string;
  out?: string[];
}

/**
 * What a step stands on: words of the message, something known of its subject, the draft that
 * answers it, or nothing but the way itself. Of the last there may only be so many.
 */
export type Kin = 'ask' | 'topic' | 'draft' | 'any';

/** One step: a heading where the page has them, what it says, then the tool it reaches for. */
export interface Step {
  title?: string;
  text: string;
  tools?: Tool[];
  /** What this step picks up: a word of the message, or what the step before left. */
  from: string;
  /** Left out, it is told from whether the step says a word of the message. */
  kin?: Kin;
  /** A plain step forward: something found or settled, and nothing wrong with it. */
  flat?: boolean;
  /** Where its way follows a plan: how far along it is, and what it sets out with, when it does. */
  plan?: { done: number; total: number; steps?: string[] };
}

export type Way = (r: Reading, k: Kit) => Generator<Step, never>;
/** Part of a way: runs out, and then the way goes on with something else. */
export type Part = Generator<Step, void>;

/** The notes of a topic that something said leads to: the word, and whether the note says it. */
type Lead = { p: Pack; notes: { n: Note; word: string; says: boolean }[] };

type Had<A extends Use> = A extends Use ? NoteOf<A> & { kin: Kin; word: string } : never;

/** Characters that are said aloud: marks and spaces are not counted as 字. */
export const zi = (s: string) => Array.from(s).filter((c) => !/[\p{P}\p{S}\s]/u.test(c)).length;

/** A whole text in marks, closed off where it does not close itself. */
export const shown = (t: string) => `「${t}」${/[。！？～]$/.test(t) ? '' : '。'}`;

const CN = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];
/** 两句、三句: small counts as they are said. */
export const cn = (n: number) => CN[n] ?? String(n);

/** Says how many letters or marks there are, or which of them one is. */
const COUNTS =
  /[\d一二两三四五六七八九十] ?个(?:字(?![段典母体])|字符|汉字|字母|逗号|标点|停顿|句号)|第 ?\d+ ?个(?:字|字符)|(?:出现|用)了? ?\d+ ?次|print\(len|wc -[mc]\b|去重以后/;
/** A message so short that this is worth saying of it. */
const SHORT = 8;

/** Everything a choice would put on the page, as one text. */
const textIn = (x: unknown): string =>
  typeof x === 'string' ? x : typeof x === 'function' ? '' : JSON.stringify(x);

/** How long it stays with the question, in seconds. */
const STAY = 180;

export class Kit {
  readonly rng: Rng;
  /** Steps so far, as each was counted. */
  readonly log: { kin: Kin; flat: boolean }[] = [];
  /** What was found to be so, and at which step: it may be turned over later. */
  readonly settled: { at: number; say: string }[] = [];
  /** All it knows, and the topics open now. */
  readonly topics: Topics;
  packs: Pack[];
  private readonly r: Reading;
  private readonly clock: () => Date;
  private readonly start: number;
  private readonly turn: number;
  private readonly used = new Map<string, Set<number>>();
  /** What was said of earlier messages, the latest last: the list, and where each stood in it. */
  private readonly kept: number[];
  private readonly past: Map<number, number>;
  /** The words of this message that go into what is said of it, the longest first. */
  private readonly own: string[];
  /** The words that say what it is about: of those of the message, the ones in its topic. */
  private readonly main: string[];
  private readonly spent = new Set<Note>();
  /**
   * What each thing said leads to, worked out once: long into a chat everything said is looked
   * through again, and that has to be quick.
   */
  private readonly leads = new Map<readonly Use[], Map<string, readonly Lead[]>>();
  /** Steps so far that named something of the message, and those that counted its letters. */
  private named = 0;
  private counted = 0;
  /** Words the answer brought up: what is doubted of it hangs on them. */
  private brought = '';
  /** What the message is about. */
  private readonly of: string;
  /** What the last step said: away from the question, one thing leads to another. */
  private said = '';
  private told = '';
  /** Everything it has said, in order, as `last` had it. */
  private readonly all: string[] = [];
  /** Set once it has left the question: then a note needs a word of the step before. */
  private away = false;

  /**
   * `turn` is the place of this way among the others: each begins with facts of its own. `kept`
   * is what this way has said before, by number; what it says now is added to it.
   */
  constructor(
    r: Reading,
    seed: number,
    clock: () => Date,
    topics: Topics,
    turn = 0,
    kept: number[] = [],
  ) {
    this.topics = topics;
    this.turn = turn;
    this.kept = kept;
    this.past = new Map(kept.map((id, i) => [id, i]));
    this.own = [r.ask, r.claim, r.S, r.it, r.act, r.noun, r.subj, r.pred, r.a, r.b]
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    this.r = r;
    const main = r.topic ? r.words.filter((w) => r.topic.includes(w) || w.includes(r.topic)) : [];
    this.main = main.length ? main : r.words;
    this.rng = mulberry32(seed);
    this.clock = clock;
    this.start = clock().getTime();
    this.of = focus(r);
    this.packs = [...ownPacks(r), ...topicsOf(r, topics.packs)];
  }

  now = () => this.clock();
  hm = () => hhmm(this.clock());
  /** Seconds since it began. */
  secs = () => Math.round((this.clock().getTime() - this.start) / 1000);

  /** What it is about, where that can be looked at as a word. */
  word = () => (cpLen(this.r.topic) <= 10 ? this.r.topic : '');

  /** What was said last; of something known, only that, without the words around it. */
  last = () => this.said;

  /** All it has said so far, the latest first. */
  spoken = () => [...this.all].reverse();

  /** Counts a step, once it has been shown. */
  saw(s: Step): Kin {
    const kin = s.kin ?? this.kinOf(s.text);
    this.log.push({ kin, flat: s.flat ?? false });
    const all = textIn(s);
    if (this.names(all)) this.named++;
    if (COUNTS.test(all)) this.counted++;
    this.said = this.told || s.text;
    // What it goes back to later is what was shown, and not the note behind it.
    this.all.push(s.text);
    this.told = '';
    return kin;
  }

  kinOf = (text: string): Kin => (this.r.words.some((w) => text.includes(w)) ? 'ask' : 'any');

  /** Whether `x` names something of the message. */
  names = (x: unknown): boolean => {
    const text = textIn(x);
    return this.main.some((w) => text.includes(w));
  };

  /** The share of steps that are to name it; a way that names it in its own words may ask more. */
  aim = 1 / 2;

  /** Whether the next step is to name it, for `aim` of them to. */
  behind = () => this.stays() && this.named < this.aim * (this.log.length + 1);

  /**
   * Whether `x` may be said of this message: it calls nothing open that the message gives, and
   * letters are counted once at most, and only of a message that is hardly more than a word.
   */
  fits(x: unknown): boolean {
    const text = textIn(x);
    if (clashes(text, this.r.f.raw) || !suits(text, this.r)) return false;
    return !COUNTS.test(text) || !this.stays() || (!this.counted && this.r.f.n <= SHORT);
  }

  /** Whether one more step about nothing in particular would still leave it thinking of this. */
  room = () =>
    this.log.filter((x) => x.kin === 'any').length + 1 <= Math.floor((this.log.length + 1) / 3);

  /** A step about nothing in particular, when there is room for one. */
  any(make: () => Omit<Step, 'kin'> | undefined): Step | undefined {
    // When something is wrong there is little to say but about how to say it.
    const s = this.room() || !this.packs.length || this.r.grave ? make() : undefined;
    return s && this.fits(s) ? { ...s, kin: 'any' } : undefined;
  }

  /** Whether it is time for a plain step: about one in three is. */
  due = (of = 3) => this.log.filter((x) => x.flat).length < (this.log.length + 1) / of;

  /** Something true has been written down, short enough to be quoted later. */
  settle(say: string) {
    if (cpLen(say) <= 40) this.settled.push({ at: this.log.length + 1, say });
  }

  /** The first of these that has anything to say. */
  first(...makes: (() => Step | undefined)[]): Step | undefined {
    for (const make of makes) {
      const s = make();
      if (s && this.fits(s)) return s;
    }
    return undefined;
  }

  /** The same, tried in no fixed order. */
  some(...makes: (() => Step | undefined)[]): Step | undefined {
    const left = [...makes];
    while (left.length) {
      const s = left.splice(this.rng.int(left.length), 1)[0]?.();
      if (s && this.fits(s)) return s;
    }
    return undefined;
  }

  /** The number a thing to say goes by, whatever message it is said of; 0 when it is too short. */
  private idOf(x: unknown, place: string): number {
    if (typeof x === 'function') return fnv1a(place);
    let s = typeof x === 'string' ? x : JSON.stringify(x);
    for (const w of this.own) s = s.replaceAll(w, '');
    s = s.replace(/「[^」]*」|[\d\s]+/g, '');
    return s.length > 3 ? fnv1a(s) : 0;
  }

  /**
   * Which of `xs`, by its place, out of those at `open`: one that was not said of an earlier
   * message, or else the one said longest ago; and of these one that names what was asked, when
   * too few steps have.
   */
  private choose(xs: readonly unknown[], open: readonly number[], key = ''): number {
    const id = (i: number) => this.idOf(xs[i], `${key} ${i}`);
    let best = open;
    if (this.past.size) {
      const at = open.map((i) => this.past.get(id(i)) ?? -1);
      const least = Math.min(...at);
      best = open.filter((_, j) => at[j] === least);
    }
    const near = this.behind() ? best.filter((i) => this.names(xs[i])) : [];
    const i = this.rng.pick(near.length ? near : best);
    this.keep(id(i));
    return i;
  }

  private keep(id: number) {
    if (!id) return;
    const was = this.kept.lastIndexOf(id);
    if (was >= 0) this.kept.splice(was, 1);
    this.kept.push(id);
    if (this.kept.length > KEPT) this.kept.splice(0, this.kept.length - KEPT);
  }

  private pick = <T>(xs: readonly T[]) => xs[this.choose(xs, [...xs.keys()])] as T;

  /** One of `xs`, none twice until all have had a turn. */
  one<T>(key: string, xs: readonly T[]): T {
    const seen = this.used.get(key) ?? new Set<number>();
    const fit = [...xs.keys()].filter((i) => this.fits(xs[i]));
    const all = fit.length ? fit : [...xs.keys()];
    if (all.every((i) => seen.has(i))) seen.clear();
    const i = this.choose(
      xs,
      all.filter((i) => !seen.has(i)),
      key,
    );
    seen.add(i);
    this.used.set(key, seen);
    return xs[i] as T;
  }

  /** One of `xs` that has not been had yet, or nothing. */
  fresh<T>(key: string, xs: readonly T[]): T | undefined {
    const seen = this.used.get(key);
    return xs.some((x, i) => !seen?.has(i) && this.fits(x)) ? this.one(key, xs) : undefined;
  }

  /** Puts back one that was drawn and then not said. */
  back<T>(key: string, xs: readonly T[], x: T) {
    const i = xs.indexOf(x);
    this.used.get(key)?.delete(i);
    const at = this.kept.lastIndexOf(this.idOf(x, `${key} ${i}`));
    if (at >= 0) this.kept.splice(at, 1);
  }

  /** Whether all of `xs` that is left was said of an earlier message. */
  stale(key: string, xs: readonly unknown[]): boolean {
    const seen = this.used.get(key);
    return xs.every((x, i) => seen?.has(i) || this.past.has(this.idOf(x, `${key} ${i}`)));
  }

  /** `n` steps out of all these, none of them twice. */
  *few(key: string, all: readonly (() => Step)[], n: number): Part {
    for (let i = 0; i < n; ) {
      const s = this.fresh(key, all)?.();
      if (!s) return;
      if (!this.fits(s)) continue;
      yield s;
      i++;
    }
  }

  /** Which of `n` roads to go down, by number: one not gone down lately, while there is one. */
  road = (key: string, n: number): number =>
    this.one(
      key,
      Array.from({ length: n }, (_, i) => () => i),
    )();

  /** `n` of them from its own place on: no two ways begin with the same one. */
  turned<T>(xs: readonly T[], n: number): T[] {
    return [...xs.keys()].slice(0, n).map((i) => xs[(i + this.turn) % xs.length] as T);
  }

  /** Leaves what was open for the topic a word leads to. */
  visit(p: Pack, word: string) {
    this.packs = [p];
    this.away = true;
    this.said = word;
  }

  /**
   * The topics that can be come to from what was said while a note of them is unused, each with
   * the word that leads there: one the note says itself if there is one.
   */
  ways(uses: readonly Use[], said: string): [string, Pack][] {
    const out: [string, Pack][] = [];
    for (const { p, notes } of this.leadsOf(uses, said)) {
      const open = notes.filter(({ n }) => !this.spent.has(n));
      const own = new Set(open.filter((x) => x.says).map((x) => x.word));
      const found = own.size ? own : new Set(open.map((x) => x.word));
      if (found.size) out.push([this.rng.pick([...found]), p]);
    }
    return out;
  }

  /** The notes of these uses in each topic that what was said leads to, and by which word. */
  private leadsOf(uses: readonly Use[], said: string): readonly Lead[] {
    let of = this.leads.get(uses);
    if (!of) {
      of = new Map();
      this.leads.set(uses, of);
    }
    const known = of.get(said);
    if (known) return known;
    const found: Lead[] = [];
    for (const p of this.topics.packs) {
      const notes: Lead['notes'] = [];
      for (const n of p.notes) {
        const word = uses.includes(n.as) ? link(n, said, true) : '';
        if (word) notes.push({ n, word, says: textOf(n).includes(word) });
      }
      if (notes.length) found.push({ p, notes });
    }
    of.set(said, found);
    return found;
  }

  /** The last thing settled, for when there is nothing left to do but look at it. */
  held = () => this.settled.at(-1)?.say ?? '';

  /** Whether it is still time to stay with the question. */
  stays = () => this.secs() < STAY;

  /** Everything may be said again. */
  renew = () => this.spent.clear();

  /**
   * An unused note of one use. While it is with the question, only what is known of the very thing
   * asked about, and after that the everyday words of the message; what can be said of any
   * question like this one comes last, and only while there is room for it. Away from the question a
   * note hangs on the step before.
   */
  note<A extends Use>(as: A, common = true): Had<A> | undefined {
    const { r } = this;
    const unused = (notes: readonly Note[], fits: (n: Note) => boolean) =>
      notes.filter((n) => n.as === as && !this.spent.has(n) && fits(n)) as unknown as NoteOf<A>[];
    if (this.away) {
      for (const loose of [false, true]) {
        const hit = this.packs.flatMap((p) =>
          unused(p.notes, (n) => link(n, this.said, loose) !== ''),
        );
        if (hit.length) return this.take(this.pick(hit), this.said, 'topic');
      }
      return undefined;
    }
    // What is recommended goes by the sort of thing asked for, not by the words around it.
    const ask = as === 'item' ? r.form : r.zh || r.f.head;
    // 家里只有土豆和鸡蛋: what needs something else is no use.
    const only = as === 'item' ? (r.f.head.match(/只有([^，。？！,]+)/)?.[1] ?? '') : '';
    const fits = (n: Note) =>
      (!only || near(textOf(n), only)) &&
      kindly(n, r) &&
      this.fits(textOf(n)) &&
      (!n.want || n.want.includes(r.want)) &&
      (!n.sort || (n.sort.includes(r.sort) && !NO_SUBJECT.test(r.want))) &&
      !n.not?.test(ask);
    const own = (p: Pack) => p.name === 'own';
    if (as === 'fact') {
      // Of the answers there are, the one that takes in most of the question.
      const span = (n: NoteOf<A>) => ask.match(n.on)?.[0].length ?? 0;
      const [n] = this.packs
        .flatMap((p) =>
          unused(p.notes, (n) => fits(n) && (own(p) ? n.on.test(ask) : tells(n, this.of, r))),
        )
        .sort((a, b) => span(b as NoteOf<A>) - span(a as NoteOf<A>));
      return n && this.take(n as NoteOf<A>, ask, 'topic');
    }
    const said = this.brought;
    // A slip of its own answer is worth a look; what else its words bring to mind is not, yet.
    for (const [text, about] of [
      [ask, (n: Note) => tells(n, this.of, r)],
      [said, (n: Note) => follows(n, said)],
    ] as const)
      for (const p of this.packs) {
        const all = unused(p.notes, (n) => fits(n) && (own(p) ? n.on.test(text) : about(n)));
        const mine = all.filter((n) => p.notes.indexOf(n as unknown as Note) % 5 === this.turn);
        // Another way's facts are left to it while there are plain steps enough.
        const hit = as === 'more' && (mine.length || !this.due(3.3)) ? mine : all;
        if (hit.length) return this.take(this.pick(closest(hit)) as NoteOf<A>, text, 'topic');
      }
    // 对象 is nobody's in a message about a program.
    // 大学 in 交通大学附属医院 is part of a name, and no word of the question.
    const open = r.sort === 'place' ? ask.replace(r.topic, '，') : ask;
    const heard =
      this.of && !TECHNICAL.test(ask)
        ? unused(this.topics.everyday, (n) => fits(n) && n.on.test(open))
        : [];
    if (heard.length) return this.take(this.pick(heard), ask, 'ask');
    const rest =
      common && !r.grave && this.room()
        ? unused(this.topics.common, (n) => fits(n) && n.on.test(ask))
        : [];
    return rest.length ? this.take(this.pick(rest), ask, 'any') : undefined;
  }

  private take<A extends Use>(x: NoteOf<A>, text: string, kin: Kin): Had<A> {
    this.spent.add(x as unknown as Note);
    if (x.leaves) this.brought += ` ${x.leaves}`;
    const word =
      (!this.away && this.of.match(x.on)?.[0]) || text.match(x.on)?.[0] || headword(x.on);
    const out = {
      ...fill(x, word, this.r),
      ...(this.away && x.as === 'fact' ? { gist: brief(x as NoteOf<'fact'>) } : {}),
      kin,
      word: word.length <= 6 ? word : headword(x.on) || word.slice(0, 6),
    };
    this.told = textOf(out as unknown as Note);
    return out as unknown as Had<A>;
  }
}

/** Wants whose subject is no thing to say something about. */
const NO_SUBJECT = /^(?:tell|greet|noise|do|edit|code|calc|write|pick)$/;

/** Puts the word a note was hung on, and pieces of the reading, where its text names them. */
function fill<N extends object>(n: N, x: string, r: Reading): N {
  const put = (v: unknown): unknown =>
    typeof v === 'string'
      ? v.replace(/\{(x|S|a|b|it|act|form|size|ask)\}/g, (_, w: string) =>
          w === 'x' ? x : r[w as 'S'],
        )
      : Array.isArray(v)
        ? v.map(put)
        : v;
  return Object.fromEntries(Object.entries(n).map(([key, v]) => [key, put(v)])) as N;
}

/** Marks inside marks are of the other kind. */
function inner(s: string): string {
  let depth = 0;
  return [...s]
    .map((c) => {
      if (c === '「' || c === '『') return depth++ ? '『' : '「';
      if (c === '」' || c === '』') return --depth > 0 ? '』' : '」';
      return c;
    })
    .join('');
}

/** 「『…』」: marks around nothing but what has marks of its own. */
export const DOUBLED = /「[『「]([^「」『』]*)[』」]」/g;

/** Every sentence a way builds goes through here: the spacing, and doubled marks. */
export const tidyText = (s: string) =>
  spaced(s)
    .replace(/([，。；：、])\1+/g, '$1')
    .replace(/(?<=[吃穿])的的/g, '的')
    .replace(/[，；]。/g, '。')
    .replace(/。[，；]/g, '。')
    .replace(/([？])。/g, '$1')
    .replace(DOUBLED, '「$1」')
    // A piece that opens or closes with the word it is put next to: 给给文章查数的人.
    .replace(/(是|给|把|被|和)\1(?!非)/g, '$1')
    .replace(/(?<![目有])的的(?!确)/g, '的')
    // 这件事这个说法: what stands for the matter, and then the matter again.
    .replace(
      /做?(?:这个问题|这个题目|这句话|这段话|这件事|这一处)的?(这个(?:说法|需求|问题|词|动作|话题)|这件事|这句话)/g,
      '$1',
    )
    .replace(/[^。！？\n]*/g, inner);

export const is = (r: Reading, ...wants: Want[]) => wants.includes(r.want);
