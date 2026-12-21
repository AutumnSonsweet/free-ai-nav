// A chat left thinking for a long time must not make the page slower and slower: a step costs as
// much after a day as at the start, and a very long message costs little more than a short one.
import { describe, expect, it } from 'vitest';
import { Stream } from '../../src/chat/stream.ts';
import { ENTRY_IDS, type EntryId } from '../../src/data/ids.ts';
import { clip } from '../../src/engine/text.ts';
import { PERSONAS } from '../../src/personas/registry.ts';
import { runOf } from '../page.ts';

const DAY = 86_400_000;

/** How long `n` steps take to make, in ms, and when the last of them starts. */
function timed(run: ReturnType<typeof runOf>, n: number) {
  const t0 = performance.now();
  for (let k = 0; k < n; k++) run.next();
  return performance.now() - t0;
}

describe('a chat left thinking', () => {
  it.each(ENTRY_IDS)('%s: a step late on costs about what an early one did', (id: EntryId) => {
    const run = runOf(id, '为什么天是蓝的');
    // The quickest of a few stretches: a busy machine slows one of them, not all.
    const quickest = () => Math.min(timed(run, 150), timed(run, 150), timed(run, 150));
    timed(run, 200);
    const early = quickest();
    timed(run, 2000);
    const late = quickest();
    expect(late).toBeLessThan(early * 3 + 20);
  });

  // Steps come more often than they did, so the first day has more of them; after it they come
  // less and less often, and a chat left a year still has a number to catch up on that a page
  // gets through in seconds.
  it('a year of it is under twenty thousand steps, the first day some seven thousand', () => {
    const run = runOf('chatgpt', '你好');
    let steps = 0;
    for (; run.t < DAY; steps++) run.next();
    expect(steps).toBeGreaterThan(5000);
    expect(steps).toBeLessThan(10_000);
    for (; run.t < 365 * DAY && steps < 40_000; steps++) run.next();
    expect(steps).toBeLessThan(20_000);
  });

  /** The longest time with nothing new on the page from `from` to `to`, as its words come. */
  function quietest(id: EntryId, seed: number, from: number, to: number, every: number) {
    const run = runOf(id, '为什么天是蓝的', { seed });
    const node = { textContent: '' };
    let last = run.heading;
    let longest = 0;
    for (const b of run.until(to)) {
      const text = b.type === 'thought' ? b.step.text : '用户问的是这一句，我先想一想，再往下写。';
      const words = new Stream([{ node: node as Node, text }], b, PERSONAS[id].pace, b.i);
      for (let ms = b.at; ms < b.at + b.dur; ms += every)
        if (words.paint(ms)) {
          if (ms >= from) longest = Math.max(longest, ms - last);
          last = ms;
        }
    }
    return longest;
  }

  // A step's words come in one go, so the page waits between steps instead: some ten seconds at
  // the most early on, a little longer later in the day.
  it.each(ENTRY_IDS)(
    '%s: never thirteen seconds with nothing new in the first ten minutes',
    (id) => {
      for (const seed of [3, 7, 11])
        expect(quietest(id, seed, 0, 600_000, 50)).toBeLessThan(13_000);
    },
  );

  it('never eighteen seconds with nothing new in the first day', () => {
    expect(quietest('chatgpt', 3, 600_000, DAY, 200)).toBeLessThan(18_000);
  });

  it('a very long message costs little more per step than a short one', () => {
    const line = '把 README.md 里的 Hello 改成小写 ';
    // The first step reads the message; both are warmed up before they are timed.
    const of = (text: string) => {
      const run = runOf('gemini', text);
      timed(run, 50);
      return timed(run, 600);
    };
    of(line);
    expect(of(line.repeat(5000))).toBeLessThan(of(line) * 4 + 200);
  });
});

describe('clip', () => {
  it('reads only the start of a long text, with the same result', () => {
    const cases = [
      'a'.repeat(10_000),
      `${'好'.repeat(30)}\n  \n${'b'.repeat(9_000)}`,
      `${' '.repeat(500)}\n${' '.repeat(500)}x`,
      `${'😀'.repeat(200)}`,
      `${'x'.repeat(100)}${' \n '.repeat(2000)}y`,
    ];
    // The whole text cut the way clip cuts: at a word break near n, as the first n + 4
    // characters are split into words, else at n.
    const seg = new Intl.Segmenter('zh', { granularity: 'word' });
    const whole = (s: string, n: number) => {
      const cps = Array.from(s);
      if (cps.length <= n) return s;
      const breaks = new Set([0]);
      let cp = 0;
      for (const x of seg.segment(cps.slice(0, n + 4).join(''))) {
        cp += Array.from(x.segment).length;
        breaks.add(cp);
      }
      let at = n;
      for (let b = n; b >= Math.ceil(n / 2); b--)
        if (breaks.has(b)) {
          at = b;
          break;
        }
      if (at === n && !breaks.has(n))
        for (let b = n + 1; b <= Math.min(cps.length, n + 3); b++)
          if (breaks.has(b)) {
            at = b;
            break;
          }
      return at >= cps.length ? s : `${cps.slice(0, at).join('').trimEnd()}…`;
    };
    for (const text of cases)
      for (const n of [1, 10, 24, 40])
        expect(clip(text, n)).toBe(whole(text.replace(/\s*\n\s*/g, ' '), n));
  });
});
