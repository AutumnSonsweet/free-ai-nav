// What one step shows, over the time it lasts: its words a few at a time and at the product's own
// speed, with a short breath at the end of a sentence and at a comma, then its other parts one
// after another. What time the step has over is spent around its parts, and at most a little at
// the end of a sentence, so the words never stop halfway through one. When each comes is drawn
// from the turn's seed, so a turn stopped halfway through a step shows the same half when it is
// opened again.
import { draw, type Pace, TOOL } from '../engine/pace.ts';
import { mulberry32 } from '../engine/random.ts';
import type { Beat } from '../engine/run.ts';
import type { Cue } from './skin.ts';

interface Part {
  cue: Cue;
  chars: string[];
  /** When it comes, and then when each piece of its text has come and how much is there by then. */
  at: number;
  marks: { at: number; n: number }[];
  /** How many marks have passed; -1 before it has come. */
  passed: number;
}

/**
 * Where the words stop for breath: the end of a sentence, a comma, and between parts. An English
 * mark stops them only where a space or the end comes next, so that 3.14 and notes.txt go on.
 */
const STOP = /[。；？！：]/;
const COMMA = /[，、]/;
const EN_STOP = /[.;?!:]/;
const SHUT = /["”’')]/;
/** The longest of those breaths, in ms; at a comma, less than half of it. */
const BREATH = 80;
const COMMA_BREATH = 30;
/** The most of the time a step has over that the end of a sentence may take, in ms. */
const REST = 0;

/** The most the words may stop for breath after character `i`. */
function breathAt(chars: readonly string[], i: number): number {
  const c = chars[i] ?? '';
  if (STOP.test(c)) return BREATH;
  if (COMMA.test(c)) return COMMA_BREATH;
  const next = chars[i + 1];
  if (next !== undefined && !/\s/.test(next)) return 0;
  // A closing quote or bracket stops them as the mark inside it would.
  const mark = SHUT.test(c) ? (chars[i - 1] ?? '') : c;
  if (EN_STOP.test(mark)) return BREATH;
  return mark === ',' ? COMMA_BREATH : 0;
}

/** Shows a step's parts whole, at once. */
export function fill(cues: readonly Cue[]): void {
  for (const c of cues) {
    c.show?.();
    if (c.node) c.node.textContent = c.text ?? '';
    c.after?.();
  }
}

/** A piece of a part's text, or, where `n` is -1, the wait before the part: how long it takes, the
 *  most it may stop for breath after it, and whether a sentence ends there with more to come. */
interface Piece {
  part: Part;
  n: number;
  ms: number;
  breath: number;
  end?: boolean;
}

export class Stream {
  private readonly parts: Part[] = [];
  /** The first part not all there yet. */
  private k = 0;

  constructor(
    cues: readonly Cue[],
    beat: Pick<Beat, 'at' | 'lag' | 'dur'> & { i?: number },
    pace: Pace,
    seed: number,
  ) {
    const rng = mulberry32(seed);
    const pieces: Piece[] = [];
    for (const cue of cues) {
      const wait = cue.wait ? (cue.wait === 'tool' ? draw(rng, TOOL) : 120 + rng.next() * 380) : 0;
      const chars = Array.from<string>(cue.text ?? '');
      const part: Part = { cue, chars, at: 0, marks: [], passed: -1 };
      pieces.push({ part, n: -1, ms: wait, breath: 0 });
      for (let n = 0; n < chars.length; ) {
        // A piece goes no further than where the words stop for breath.
        let size = 1 + Math.floor(rng.next() ** 1.6 * pace.chunk);
        const end = chars.slice(n, n + size).findIndex((_, j) => breathAt(chars, n + j) > 0);
        if (end >= 0) size = end + 1;
        n = Math.min(chars.length, n + size);
        const most = n === chars.length ? BREATH : breathAt(chars, n - 1);
        const breath = most * (0.55 + rng.next() * 0.45);
        const ms = (size / pace.speed) * 1000 * (0.7 + rng.next() * 0.6);
        pieces.push({ part, n, ms, breath, end: n < chars.length && most === BREATH });
      }
      this.parts.push(part);
    }
    // It is all there a little before the next step comes. Where there is too little time the
    // breaths go first, then the words come faster; they never come more slowly than the product
    // writes. What is left over is shared out between the pauses around the words: after the
    // step's title, before each part that waits for something, after the last part, and, up to
    // REST each, at the end of a sentence. The first step has no pause after its title, so that
    // its words come as soon as they can.
    const room = Math.max(beat.lag, beat.dur * 0.92) - beat.lag;
    const busy = pieces.reduce((t, p) => t + p.ms, 0);
    const breaths = pieces.reduce((t, p) => t + p.breath, 0);
    const share = breaths ? Math.min(1, Math.max(0, room - busy) / breaths) : 0;
    const slow = busy > room ? room / busy : 1;
    const spare = Math.max(0, room - busy * slow - breaths * share);
    const waits = (p: Piece, k: number) => k > 0 && p.n < 0 && p.part.cue.wait !== undefined;
    const slots = (beat.i ? 1 : 0) + pieces.filter(waits).length + 1;
    const ends = pieces.filter((p) => p.end).length;
    const rest = Math.min(REST, spare / (slots + ends));
    const pause = (spare - rest * ends) / slots;
    let t = beat.at + beat.lag + (beat.i ? pause : 0);
    for (const [k, p] of pieces.entries()) {
      if (waits(p, k)) t += pause;
      t += p.ms * slow;
      if (p.n < 0) p.part.at = Math.round(t);
      else {
        p.part.marks.push({ at: Math.round(t), n: p.n });
        t += p.breath * share + (p.end ? rest : 0);
      }
    }
  }

  /** Shows what has come by `ms` after the turn started; whether that is more than before. */
  paint(ms: number): boolean {
    let more = false;
    for (; this.k < this.parts.length; this.k++) {
      const p = this.parts[this.k] as Part;
      if (p.at > ms) return more;
      if (p.passed < 0) {
        p.passed = 0;
        p.cue.show?.();
        more = true;
      }
      const before = p.passed;
      while (p.passed < p.marks.length && (p.marks[p.passed]?.at ?? 0) <= ms) p.passed++;
      if (p.passed > before) {
        more = true;
        if (p.cue.node)
          p.cue.node.textContent = p.chars.slice(0, p.marks[p.passed - 1]?.n).join('');
      }
      if (p.passed < p.marks.length) return more;
      p.cue.after?.();
    }
    return more;
  }

  /** Shows all of it. */
  finish(): void {
    this.paint(Number.POSITIVE_INFINITY);
  }
}
