// One run of thinking: steps forward beat by beat, decided by the seed, the text, and when the user
// sent more. What it thinks comes from its way (src/ways), or, on a matter not to be played with,
// from that matter's own line. What the run adds is the time each step takes, the messages it
// stops to read, what goes wrong on the way, and the context filling up. It never answers.
import { covers, toolRule } from '../data/project.ts';
import { type Thinking, think } from '../ways/index.ts';
import type { Step } from '../ways/kit.ts';
import { analyze } from './analyze.ts';
import { type Follow, followChecks, followUp } from './follow.ts';
import { kindOf, soberLine } from './kinds/index.ts';
import { type Check, type Clauses, ck } from './line.ts';
import { nudgeChecks } from './nudge.ts';
import { hardness, type Pace, quiet, timer } from './pace.ts';
import { fnv1a, mulberry32 } from './random.ts';
import { type Said, talk, tidy } from './talk.ts';
import { clip, cpLen, fmtDur, q, spaced } from './text.ts';

export type GlitchKind = 'timeout' | 'busy' | 'limit';

interface BeatBase {
  /** Its number in the run, from 0. */
  i: number;
  /** When it starts, in ms after the run started. */
  at: number;
  /** How long it lasts, and how far into it its first words come. */
  dur: number;
  lag: number;
  /** How much of the context is taken up when it starts, from 0 to 1. */
  used: number;
  glitch?: GlitchKind;
}

/** A step as its way has it. */
interface ThoughtBeat extends BeatBase {
  type: 'thought';
  step: Step;
  /** Its tool was refused. */
  denied?: true;
}

/** A step in clauses, for the persona to put into words: one that reads what the user sent, or one
 *  on a matter not to be played with. */
export interface StepBeat extends BeatBase, Clauses {
  type: 'beat';
  /** The round it belongs to, and, on its first step, why it could not answer before that. */
  round: string;
  enter: boolean;
  lead: string;
  /** The very first step: what the message is taken to be. */
  open?: { gist: string; guess: [string, string]; next: Clauses };
  /** The message the user just sent, on the step that reads it. */
  nudge?: string;
  /** Back on the round a message from the user broke into. */
  resume?: true;
  /** Its search was refused. */
  denied?: true;
}

interface AlmostBeat extends BeatBase {
  type: 'almost';
  draft: string;
  retract: string;
  /** How many things it has settled by now. */
  confirmed: number;
}

interface CompactBeat extends BeatBase {
  type: 'compact';
  /** What the summary keeps. */
  gist: string;
  /** On a matter not to be played with; it then goes over what it has from `first` on again. */
  sober: boolean;
  first?: string;
  /** How many things it has settled by now. */
  confirmed: number;
}

export type Beat = ThoughtBeat | StepBeat | AlmostBeat | CompactBeat;
type Body<B = Beat> = B extends Beat ? Omit<B, keyof BeatBase> : never;

/** Where the answer before this one had got to, when a question is asked again. */
export interface Prior {
  /** Steps it had made. */
  step: number;
  /** What the last of them was on, where its steps have names. */
  on: string;
}

/** A way of thinking, and what it knows. */
export type Mind = Pick<Thinking, 'way' | 'topics' | 'turn'>;

export interface RunOptions {
  text: string;
  /** How it thinks. */
  mind: Mind;
  seed?: number;
  startedAt?: number;
  /** What the user said in this chat before this message, oldest first. */
  history?: string[];
  /** How long it thought about that, and over how many steps. */
  past?: { ms: number; steps: number };
  /** How it waits and pauses. */
  pace: Pace;
  /** Tokens the context holds before it has to be compacted. */
  context?: number;
  /** Tokens of thinking a second. */
  rate?: number;
  /** Permission rules for the tools it may not use, as Bash(git:*) or Read. */
  deny?: readonly string[];
  /** Set when the question was answered before and is asked again. */
  prior?: Prior;
  /** What was said of earlier messages, by number; what is said now is added. See ways/said.ts. */
  kept?: number[];
}

export interface Run {
  /** What the wording of each beat is drawn by. */
  seed: number;
  /** Which kind of message it was taken for. */
  kind: string;
  next(): Beat;
  /** Every beat that starts by `ms` after the start, at most 5000. */
  until(ms: number): Beat[];
  /**
   * A message sent `ms` after the start, while it thinks: whatever it was on is cut short there,
   * and reading the message is the next thing it does.
   */
  nudge(text: string, ms: number): void;
  /** When the thinking's heading shows, in ms after the start; the first beat comes after it. */
  readonly heading: number;
  /**
   * Goes on after it was stopped `ms` in: `text` is what the user said to make it, at `startedAt`
   * by the clock. The time in between is not time it thought. `step` is how many steps it had
   * made, where not all of them were made again.
   */
  goOn(text: string, ms: number, startedAt: number, prior?: Prior): void;
  /** How many steps it has made, and what the last of them was on. */
  readonly at: Prior;
  /** When the next beat starts, in ms after the start. */
  readonly t: number;
}

/** Of the context, how full it gets before a compaction, and how much the summary keeps. */
const FULL = 0.85;
const KEPT = 0.06;
/** Nothing goes wrong in the first minutes, then on average once in this long. */
const CALM = 180_000;
const GLITCH_EVERY = 25 * 60_000;
/** When the page says it has been thinking long: at these times, then every two hours. */
const LONG = [10 * 60_000, 30 * 60_000, 60 * 60_000];
/** How many of the messages before this one can still bear on it. */
const REACH = 8;

/** A step whose tool was refused: what it would have found is not known, and it says so. */
function refused(step: Step, name: string, arg: string, nth: number): Step {
  const text = [
    `${name} 被禁用了，这一步没有做成。${arg ? `${clip(arg, 24)} 会给出什么，我没有看到，` : ''}后面只能当作不知道。`,
    `又用到了 ${name}，还是被拒绝。没有 ${name}，这一步就一直是空的。`,
    `${name} 不能用，这一步没有结果。可以请用户自己跑一遍，或者把这条规则放开；哪一种更省事，要看他。`,
  ][nth % 3] as string;
  return { ...step, text, kin: 'any', tools: [{ name, arg }] };
}

export function createRun(opts: RunOptions): Run {
  const { deny = [], past = { ms: 0, steps: 0 }, prior } = opts;
  const startedAt = opts.startedAt ?? Date.now();
  const first = opts.seed ?? 1;
  const seed = (first ^ fnv1a(opts.text)) >>> 0;
  const rng = mulberry32(seed);
  const context = opts.context ?? 200_000;
  const rate = opts.rate ?? 55;
  /** Where it was stopped and later went on: after how long, and how long it stood still. */
  const breaks: { at: number; gap: number }[] = [];
  const denied = (name: string, arg: string) =>
    deny.some((rule) => covers(rule, toolRule(name), arg));
  const clockAt = (ms: number) =>
    breaks.reduce((t, b) => (b.at <= ms ? t + b.gap : t), startedAt + ms);
  /** Beats so far, and when the next one starts and the newest one started, in ms. */
  let i = 0;
  let t = 0;
  let lastAt = 0;
  /** When the last words of the newest beat come. */
  let saidAt = 0;
  let lastUserAt = startedAt;
  let nudges = 0;
  let refusals = 0;
  /** Tokens in the context now. */
  let tokens = 0;
  /** How often the page has said it has been thinking long. */
  let long = 0;
  /** Steps of its way, which slow down on their own count. */
  let thoughts = 0;
  let on = '';
  /** Steps it made before the first of these, where it goes on from more than was made again. */
  let skipped = 0;
  const now = () => new Date(clockAt(t));

  /** What it is thinking about, and the steps of that. */
  interface Matter {
    text: string;
    kind: string;
    /** What a summary of it keeps. */
    gist: string;
    sober: boolean;
    steps: Iterator<Body<ThoughtBeat> | Said, never>;
  }
  let matters = 0;
  /** A step drawn already, before a compaction came first. */
  let held: Body<ThoughtBeat> | Said | undefined;
  const thoughtsOn = function* (text: string): Generator<Body<ThoughtBeat>, never> {
    const { mind, kept } = opts;
    const steps = think(text, { ...mind, seed: first + matters++, clock: now, kept });
    for (;;) yield { type: 'thought', step: steps.next().value };
  };
  const take = (text: string): Matter => {
    const f = analyze(text);
    const kind = kindOf(f, now());
    const line = soberLine(kind, f);
    if (line && prior && !i)
      line.gist = `用户让我重新回答，问的还是同一件事：${line.gist.replace(/^用户/, '他')}`;
    held = undefined;
    return {
      text,
      kind,
      gist: spaced(line?.gist ?? `用户发来的是${q(clip(text.trim(), 24))}`),
      sober: !!line,
      steps: line ? talk(line, rng) : thoughtsOn(text),
    };
  };

  // The request as it stands: the message, or what it makes of the ones before it.
  let prev = '';
  for (const h of (opts.history ?? []).slice(-REACH))
    prev = prev ? (followUp(prev, h, now())?.text ?? prev) : h;
  const follow: Follow | null = prev
    ? followUp(prev, opts.text, now())
    : { how: 'new', text: opts.text };
  let matter = take(follow?.text ?? prev);
  const { kind } = matter;

  const pace = timer(opts.pace, seed, hardness(analyze(matter.text), kind));
  t = pace.first;

  /** Steps put in ahead of the matter's own; the first of them reads what the user sent. */
  let aside: { check: Check; nudge?: string }[] = [];
  let opened = false;
  /** Set when a line was broken into by a message, to say so on coming back to it. */
  let resuming = false;

  const nudged = (text: string, sent?: { nth: number; gap: number }) =>
    nudgeChecks({
      text,
      whole: matter.text,
      f: analyze(matter.text),
      sent,
      busy: on,
      sober: matter.sober,
      elapsed: past.ms + t,
      confirmed: past.steps + i,
      pending: 1 + Math.floor((past.steps + i) * 0.45),
    });
  const queue = (checks: Check[], nudge?: string) =>
    checks.map((check, k) => ({ check, ...(k === 0 && nudge && { nudge }) }));

  if (!follow) aside = queue(nudged(opts.text), opts.text.trim());
  else if (follow.how !== 'new' && !matter.sober)
    aside = queue(followChecks(follow, prev, opts.text));
  if (prior)
    aside.push(
      ...queue([
        () =>
          ck(
            '翻看',
            '上一次的回答',
            '同一个问题，上一次已经想过',
            `上一次想到第 ${prior.step} 步${prior.on ? `，停在“${prior.on}”` : ''}`,
            '他没有说哪里不满意；接着那里想，还是从头再想一遍，要先定',
          ),
        () =>
          ck(
            '决定',
            '这一次从哪里开始',
            '照原样再走一遍，还会停在同一个地方',
            '从头开始，每一步多看一眼',
            '多看一眼，就会比上一次更慢',
          ),
      ]),
    );

  function nextBody(): Body {
    // A line opens by saying what the message is, before anything sent since is read.
    const next = opened || !matter.sober ? aside.shift() : undefined;
    if (next) {
      const c = tidy(next.check());
      on = c.v + c.o;
      resuming = matter.sober && opened;
      return {
        type: 'beat',
        ...c,
        round: '',
        enter: false,
        lead: '',
        ...(next.nudge && { nudge: clip(next.nudge, 40) }),
      };
    }
    if (tokens >= context * FULL) {
      tokens = Math.round(context * KEPT);
      const { sober, gist } = matter;
      held ??= matter.steps.next().value;
      const first = sober && held.type === 'beat' ? held.clauses.o : undefined;
      return { type: 'compact', gist, sober, first, confirmed: i };
    }
    opened = true;
    const said = held ?? matter.steps.next().value;
    held = undefined;
    if (said.type === 'thought') {
      thoughts++;
      let { step } = said;
      const bad = step.tools?.find(({ name, arg = '' }) => denied(name, arg));
      if (bad) step = refused(step, bad.name, bad.arg ?? '', refusals++);
      on = step.title ?? '';
      return { type: 'thought', step, ...(bad && { denied: true }) };
    }
    if (said.type === 'almost') return { ...said, confirmed: i };
    const { clauses, ...rest } = said;
    on = said.open ? '' : clauses.v + clauses.o;
    const resume = resuming && !said.open && !said.enter;
    resuming = false;
    const { search } = clauses;
    const no = search && denied('Web Search', `"${search.query}"`);
    return {
      ...rest,
      ...clauses,
      ...(no && { find: '搜索被禁用了，没有查到', denied: true }),
      ...(resume && { resume }),
    };
  }

  /** How long a beat is to read, and how many tools it waits for. */
  function size(b: Body): [chars: number, tools: number] {
    if (b.type === 'thought') {
      const { text, tools = [] } = b.step;
      return [
        text.length + tools.reduce((n, x) => n + (x.out?.join('').length ?? 0), 0),
        tools.length,
      ];
    }
    if (b.type === 'compact') return [60, 0];
    if (b.type === 'almost') return [cpLen(b.draft + b.retract) + 12, 0];
    return [cpLen((b.open?.gist ?? b.why) + b.find + b.but) + 12, b.search ? 1 : 0];
  }

  /** Now and then something goes wrong, and it carries on; never in the first minutes. The longer a
   *  step, the likelier it falls in it. */
  function glitch(dur: number): GlitchKind | undefined {
    const last = LONG.length - 1;
    const due = LONG[long] ?? (LONG[last] as number) + (long - last) * 2 * 3_600_000;
    if (t >= due) {
      long++;
      return 'limit';
    }
    if (t < CALM || !rng.chance(1 - Math.exp(-dur / GLITCH_EVERY))) return undefined;
    return rng.chance(0.5) ? 'timeout' : 'busy';
  }

  function next(): Beat {
    const used = Math.min(1, tokens / context);
    const body = nextBody();
    const [chars, tools] = size(body);
    const grown = body.type === 'thought' ? 1 + (thoughts - 1) / 16 : (1 + i / 8) ** 1.15;
    const { lag, said, dur } = pace.step(chars, tools, grown, quiet(t / 1000));
    const plain = body.type === 'thought' || (body.type === 'beat' && !body.open && !body.nudge);
    const wrong = plain ? glitch(dur) : undefined;
    const beat = {
      ...body,
      i: i++,
      at: t,
      lag,
      dur,
      used,
      ...(wrong && { glitch: wrong }),
    } as Beat;
    lastAt = t;
    saidAt = t + said;
    t += dur;
    tokens += Math.round((dur / 1000) * rate);
    return beat;
  }

  return {
    seed,
    kind,
    next,
    until(ms) {
      const out: Beat[] = [];
      while (t <= ms && out.length < 5000) out.push(next());
      return out;
    },
    nudge(text, ms) {
      // It cannot come before the step now showing began, nor after that step would have ended.
      const due = t;
      t = Math.min(t, Math.max(ms, lastAt));
      const gap = clockAt(t) - lastUserAt;
      lastUserAt = clockAt(t);
      nudges++;
      const change = followUp(matter.text, text, now());
      const was = matter;
      let checks: Check[];
      if (!change) checks = nudged(text, { nth: nudges, gap });
      else {
        matter = take(change.text);
        opened = opened && !matter.sober;
        on = '';
        checks = matter.sober
          ? [
              () =>
                ck(
                  '阅读',
                  '用户的新消息',
                  '用户又说了一句',
                  '这一句更要紧，先回应它',
                  '前面在想的先放下，怎么开口要重新想',
                ),
            ]
          : followChecks(change, was.text, text);
      }
      // A message still being dealt with gives way to the newer one, once it has been read.
      const unread = aside.filter((x) => x.nudge);
      aside = [...unread, ...queue(checks, text.trim())];
      // It is read a moment after it came, once what was being written is out. One that comes
      // before anything has been shown, or behind another not read yet, waits its turn.
      const soon = t + pace.react();
      t = i && !unread.length ? Math.max(soon, Math.min(saidAt, soon + 3000)) : Math.max(due, soon);
    },
    heading: pace.heading,
    goOn(text, ms, at, made) {
      t = Math.max(ms, lastAt);
      const gap = Math.max(0, at - clockAt(t));
      breaks.push({ at: t, gap });
      lastUserAt = clockAt(t);
      if (made) skipped = made.step - i;
      const prior = made ?? this.at;
      const stood = gap > 3_600_000 ? `，中间隔了 ${fmtDur(gap)}` : '';
      const said = `用户说${q(clip(text.trim(), 12))}`;
      const back: Check = () =>
        matter.sober
          ? ck(
              '接上',
              '刚才没有说完的话',
              said,
              '要说的还是那几句',
              '隔了一会儿再说，开头要不要换一种说法',
            )
          : ck(
              '接上',
              '上次停下的地方',
              said,
              `上次停在第 ${prior.step} 步${prior.on ? `“${prior.on}”` : ''}${stood}`,
              '当时已经想好了下一步要做什么，停了一下，现在要重新想',
            );
      aside = [...queue([back]), ...aside];
      t += pace.first;
    },
    get at() {
      return { step: i + skipped, on };
    },
    get t() {
      return t;
    },
  };
}
