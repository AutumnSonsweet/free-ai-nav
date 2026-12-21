// One run of thinking about a message in English. It keeps the same time as the Chinese run
// (engine/run.ts): the same pace, the same slowing down, the same things going wrong now and then,
// and the same way of stopping, going on and being broken into. What it thinks is the English way's.
import { covers, toolRule } from '../data/project.ts';
import { hardness, quiet, timer } from '../engine/pace.ts';
import { fnv1a, mulberry32 } from '../engine/random.ts';
import type { Beat, GlitchKind, Prior, Run, RunOptions } from '../engine/run.ts';
import type { Step } from '../ways/kit.ts';
import { Deck, endQuotes } from './kit.ts';
import { readEnglish, type Want } from './read.ts';
import { type Ctx, flow, type Voice } from './ways/flow.ts';

/** Of the context, how full it gets before it is cleared, and how much is kept. */
const FULL = 0.85;
const KEPT = 0.06;
/** Nothing goes wrong in the first minutes, then on average once in this long. */
const CALM = 180_000;
const GLITCH_EVERY = 25 * 60_000;
/** When the page says it has been thinking long: at these times, then every two hours. */
const LONG = [10 * 60_000, 30 * 60_000, 60 * 60_000];
/**
 * English takes about twice the letters Chinese takes to say a thing: a step is timed as if it
 * were that much shorter, so that it comes as often as a Chinese one does.
 */
const LETTERS = 0.45;

/** The Chinese kinds the pace knows, for what each English sort of message asks. */
const KIND: Record<Want, string> = {
  greet: 'greeting',
  thanks: 'ack',
  chat: 'other',
  fact: 'fact',
  why: 'explain',
  how: 'explain',
  yesno: 'fact',
  write: 'write',
  code: 'code',
  translate: 'translate',
  math: 'math',
  advice: 'advice',
  choice: 'choice',
};

/** A message that only asks after the one before: why, another one, are you there. */
const FOLLOW =
  /^(?:another(?: one)?|one more|again|try again|why|how so|and|so|well|hello|hey|are you (?:there|done|still (?:there|thinking))|hurry(?: up)?|any (?:update|news)|still thinking|done yet|ok(?:ay)?|hmm+|huh|what|[?.!]+)[\s.!?]*$/i;

/** A step whose tool was refused: what it would have shown is not known, and it says so. */
function refused(step: Step, name: string, nth: number): Step {
  const text = [
    `${name} was denied, so this step didn’t happen. Whatever it would have shown, I don’t have it. Treating it as unknown.`,
    `${name} again, and denied again. Without it, this step stays empty.`,
    `Can’t use ${name}, so there’s no result here. The user could run it, or allow it. Which is easier is up to them.`,
  ][nth % 3] as string;
  return {
    ...step,
    text,
    tools: step.tools?.filter((x) => x.name === name).map(({ name, arg }) => ({ name, arg })),
  };
}

export function createEnglishRun(opts: RunOptions & { voice: Voice }): Run {
  const { deny = [], voice, prior } = opts;
  const startedAt = opts.startedAt ?? Date.now();
  const first = opts.seed ?? 1;
  const seed = (first ^ fnv1a(opts.text)) >>> 0;
  const rng = mulberry32(seed);
  const context = opts.context ?? 200_000;
  const rate = opts.rate ?? 55;
  const breaks: { at: number; gap: number }[] = [];
  const clockAt = (ms: number) =>
    breaks.reduce((t, b) => (b.at <= ms ? t + b.gap : t), startedAt + ms);
  let i = 0;
  let t = 0;
  let lastAt = 0;
  let saidAt = 0;
  let tokens = 0;
  let long = 0;
  let thoughts = 0;
  let refusals = 0;
  let on = '';
  let skipped = 0;
  const now = () => new Date(clockAt(t));

  // A message that only asks after the one before is about that one.
  const before = (opts.history ?? []).at(-1);
  const follows = !!before && FOLLOW.test(opts.text.trim());
  const r = readEnglish(follows ? (before as string) : opts.text);
  const k: Ctx = { r, deck: new Deck(seed), rng: mulberry32(seed ^ 0x51ed270b), n: 0, clock: now };
  const steps = flow(voice, k);
  /** Steps put in ahead of the way's own: a message to read, a stop to go on from. */
  const aside: Step[] = [];
  if (follows) aside.push(voice.read(opts.text, k));
  if (prior) aside.push(voice.again(prior, k));

  const pace = timer(
    opts.pace,
    seed,
    hardness({ n: Math.round(opts.text.length * LETTERS) }, KIND[r.want]),
  );
  t = pace.first;
  const at = (): Prior => ({ step: i + skipped, on });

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
    if (tokens >= context * FULL) tokens = Math.round(context * KEPT);
    let step = aside.shift() ?? steps.next().value;
    const bad = step.tools?.find(({ name, arg = '' }) =>
      deny.some((rule) => covers(rule, toolRule(name), arg)),
    );
    if (bad) step = refused(step, bad.name, refusals++);
    step = { ...step, text: endQuotes(step.text) };
    thoughts++;
    on = step.title ?? '';
    const chars =
      step.text.length + (step.tools ?? []).reduce((n, x) => n + (x.out?.join('').length ?? 0), 0);
    const { lag, said, dur } = pace.step(
      Math.round(chars * LETTERS),
      step.tools?.length ?? 0,
      1 + (thoughts - 1) / 16,
      quiet(t / 1000),
    );
    const wrong = glitch(dur);
    const beat: Beat = {
      type: 'thought',
      step,
      ...(bad && { denied: true as const }),
      i: i++,
      at: t,
      lag,
      dur,
      used,
      ...(wrong && { glitch: wrong }),
    };
    lastAt = t;
    saidAt = t + said;
    t += dur;
    tokens += Math.round((dur / 1000) * rate);
    return beat;
  }

  return {
    seed,
    kind: `en:${r.sober ?? r.want}`,
    next,
    until(ms) {
      const out: Beat[] = [];
      while (t <= ms && out.length < 5000) out.push(next());
      return out;
    },
    nudge(text, ms) {
      const due = t;
      t = Math.min(t, Math.max(ms, lastAt));
      const unread = aside.length > 0;
      aside.push(voice.read(text, k));
      const soon = t + pace.react();
      t = i && !unread ? Math.max(soon, Math.min(saidAt, soon + 3000)) : Math.max(due, soon);
    },
    heading: pace.heading,
    goOn(text, ms, when, made) {
      t = Math.max(ms, lastAt);
      breaks.push({ at: t, gap: Math.max(0, when - clockAt(t)) });
      if (made) skipped = made.step - i;
      aside.unshift(voice.back(text, made ?? at(), k));
      t += pace.first;
    },
    get at() {
      return at();
    },
    get t() {
      return t;
    },
  };
}
