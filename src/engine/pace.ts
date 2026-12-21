// How long a turn takes, as a server's would: the wait before anything comes, the words coming a
// few at a time and faster than the products write, the pauses between steps. It starts sooner than
// the products themselves and is never quiet for long; how many steps come in a minute is held to
// what the ways of thinking have to say in the first minutes. It differs by product and grows with
// how hard the question looks. Everything is drawn from the turn's seed, so a saved turn shown
// again takes the same time.
import type { Facts } from './analyze.ts';
import { mulberry32 } from './random.ts';

/** From … to …, in seconds. */
type Span = readonly [number, number];

export interface Pace {
  /** From sending an ordinary question to the thinking's heading. */
  wait: Span;
  /** From the heading to the first step. */
  lead: Span;
  /** From a step's title to its first words. */
  lag: Span;
  /** Characters a second, and how many come at once at most. */
  speed: number;
  chunk: number;
  /** Seconds a character takes to think of: spent before the step's words and after them. */
  think: number;
  /** From a step's last word to the next step, early on; later steps take longer. */
  gap: Span;
  /** How often that pause is a longer one, and by how much. */
  stall: { chance: number; by: Span };
  /** From a message sent while it thinks to its being read. */
  react: Span;
}

/** How long a tool takes to answer. */
export const TOOL: Span = [0.4, 1.2];

const EASY = /^(?:greeting|hurry|probe|mood|ack)$/;
const PLAIN = /^(?:time|fact|self|limit|math|translate)$/;
const HARD = /^(?:write|code|edit|error|task|report)$/;

/** However hard the question, the heading comes by this, and the first step by this, in ms. */
const HEADING_MOST = 1200;
const FIRST_MOST = 1500;

const EARLY = 600;
const DAY = 86_400;
/**
 * The longest pause between one step and the next, in seconds: four in the first ten minutes, then
 * slowly up to eleven by the end of the first day. After that it grows faster, so that a chat left a year
 * has some twenty thousand steps to catch up on, not a million.
 */
export function quiet(secs: number): number {
  if (secs <= EARLY) return 4;
  if (secs <= DAY) return 4 + 7 * Math.sqrt((secs - EARLY) / (DAY - EARLY));
  return 11 * (1 + (12 * (secs - DAY)) / DAY);
}

/** How much longer than for an ordinary question it waits: less for a greeting, more for a script. */
export function hardness(f: Pick<Facts, 'n'>, kind: string): number {
  const by = EASY.test(kind) ? 0.7 : PLAIN.test(kind) ? 0.9 : HARD.test(kind) ? 1.5 : 1.2;
  return by + Math.min(0.6, Math.log2(1 + f.n / 24) * 0.2);
}

/** A time within a span, in ms; more often near its start than its end. */
export const draw = (rng: { next(): number }, [from, to]: Span, bend = 1.5) =>
  Math.round((from + (to - from) * rng.next() ** bend) * 1000);

/** The times of one turn, drawn in the order they are asked for. */
export function timer(pace: Pace, seed: number, hard: number) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const heading = Math.min(HEADING_MOST, Math.round(draw(rng, pace.wait, 1) * hard));
  return {
    /** When the thinking's heading shows, and when the first step starts, in ms. */
    heading,
    first: Math.min(FIRST_MOST, heading + Math.round(draw(rng, pace.lead, 1) * hard)),
    /**
     * A step of about `chars` characters: when its words start, when the last of them has come,
     * and when the next step starts, in ms from its own start. `grown` is how much longer than
     * the first ones its pause is, and `most` the longest it may be, in seconds.
     */
    step(chars: number, tools: number, grown: number, most: number) {
      const lag = draw(rng, pace.lag);
      let said = lag + Math.round(chars * (1250 / pace.speed + pace.think * 1000)) + 300;
      for (let k = 0; k < tools; k++) said += draw(rng, TOOL);
      const stall = rng.chance(pace.stall.chance) ? draw(rng, pace.stall.by) : 0;
      const pause = draw(rng, pace.gap) * Math.min(grown, most / pace.gap[1]) + stall;
      return { lag, said, dur: said + Math.round(Math.min(pause, most * 1000)) };
    },
    /** How long after a message comes while it thinks it is read, in ms. */
    react: () => draw(rng, pace.react),
  };
}
