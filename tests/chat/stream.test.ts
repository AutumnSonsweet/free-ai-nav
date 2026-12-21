import { describe, expect, it } from 'vitest';
import type { Cue } from '../../src/chat/skin.ts';
import { Stream } from '../../src/chat/stream.ts';
import { ENTRY_IDS, type EntryId } from '../../src/data/ids.ts';
import { analyze } from '../../src/engine/analyze.ts';
import { hardness, timer } from '../../src/engine/pace.ts';
import { mulberry32 } from '../../src/engine/random.ts';
import { PERSONAS } from '../../src/personas/registry.ts';
import { runOf } from '../page.ts';

const run = (id: EntryId, text: string, seed: number) => runOf(id, text, { seed });
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const seeds = Array.from({ length: 60 }, (_, k) => k * 7919 + 1);

const HI = '你好';
const SCRIPT =
  '帮我写一个 Python 脚本，每天凌晨把 MySQL 数据库备份到 S3，失败要重试三次并发邮件告警';

describe.each(ENTRY_IDS)('the pace of %s', (id) => {
  it('shows its heading within a second and its first words within two, later for what is harder', () => {
    const first = (text: string) =>
      seeds.map((s) => {
        const r = run(id, text, s);
        return { heading: r.heading, words: r.t + r.next().lag };
      });
    const hi = first(HI);
    const script = first(SCRIPT);
    for (const { heading, words } of [...hi, ...script]) {
      expect(heading).toBeGreaterThan(200);
      expect(heading).toBeLessThanOrEqual(1200);
      expect(words).toBeGreaterThan(heading);
      expect(words).toBeLessThanOrEqual(2000);
    }
    const mid = (xs: { words: number }[]) => mean(xs.map((x) => x.words));
    expect(mid(script)).toBeGreaterThan(mid(hi) * 1.3);
  });

  it('has steps some quicker and some slower, none of them much longer', () => {
    // Each against the middle one of its turn's first ten.
    const ratios = seeds.flatMap((s) => {
      const r = run(id, SCRIPT, s);
      const durs = Array.from({ length: 10 }, () => r.next().dur);
      const mid = [...durs].sort((a, b) => a - b)[5] as number;
      return durs.map((d) => d / mid);
    });
    expect(Math.min(...ratios)).toBeLessThan(0.85);
    expect(Math.max(...ratios)).toBeGreaterThan(1.15);
    expect(Math.max(...ratios)).toBeLessThan(3);
  });

  it('is the same every time for one seed', () => {
    const times = () =>
      run(id, SCRIPT, 99)
        .until(120_000)
        .map((b) => [b.at, b.lag, b.dur]);
    expect(times()).toEqual(times());
  });
});

describe('the five paces', () => {
  it('differ: no two products start or write alike', () => {
    // How soon the heading of a greeting comes, in tenths of a second; how fast the words come,
    // and how many at once.
    const of = (id: EntryId) => {
      const { speed, chunk } = PERSONAS[id].pace;
      return [mean(seeds.map((s) => run(id, HI, s).heading)) / 100, speed / 20, chunk / 2];
    };
    const all = ENTRY_IDS.map(of);
    for (const [k, a] of all.entries())
      for (const b of all.slice(k + 1))
        expect(a.reduce((d, x, i) => d + Math.abs(x - (b[i] as number)), 0)).toBeGreaterThan(2);
  });

  it('draw within their spans, and a message is read after a moment', () => {
    for (const id of ENTRY_IDS) {
      const { pace } = PERSONAS[id];
      const hard = hardness(analyze(HI), 'greeting');
      for (const s of seeds) {
        const t = timer(pace, s, hard);
        expect(t.heading).toBeGreaterThanOrEqual(pace.wait[0] * hard * 1000 - 1);
        expect(t.heading).toBeLessThanOrEqual(pace.wait[1] * hard * 1000 + 1);
        expect(t.react()).toBeGreaterThanOrEqual(pace.react[0] * 1000);
      }
    }
  });
});

describe('a step over time', () => {
  const pace = PERSONAS.chatgpt.pace;
  const beat = { at: 1000, lag: 300, dur: 6000 };
  const build = (dur = beat.dur) => {
    const log: string[] = [];
    const node = { textContent: '' } as { textContent: string };
    const cues: Cue[] = [
      {
        show: () => log.push('title'),
        node: node as Node,
        text: '我在看这条消息：用户想知道 1 + 1 等于多少。',
      },
      { show: () => log.push('tool'), wait: 'moment' },
      { show: () => log.push('out'), wait: 'tool', after: () => log.push('done') },
    ];
    return { log, node, stream: new Stream(cues, { ...beat, dur }, pace, 42) };
  };

  it('writes the words a few at a time, then shows the other parts one after another', () => {
    const { log, node, stream } = build();
    const seen: string[] = [];
    stream.paint(1200);
    expect(log).toEqual([]);
    for (let ms = 1300; ms < 7000; ms += 16)
      if (stream.paint(ms) && seen.at(-1) !== node.textContent) seen.push(node.textContent);
    expect(seen.length).toBeGreaterThan(4);
    for (const [k, s] of seen.entries()) expect(s.startsWith(seen[k - 1] ?? '')).toBe(true);
    expect(seen.at(-1)).toContain('等于多少。');
    expect(log).toEqual(['title', 'tool', 'out', 'done']);
  });

  it('stops for breath where an English sentence or clause ends, not inside 3.14 or notes.txt', () => {
    const text = 'Pi is 3.14, not more. I wrote it to notes.txt and checked it.';
    const node = { textContent: '' } as { textContent: string };
    // Words that take no time, so that what time passes is the breaths.
    const quick = { ...pace, speed: 1e6, chunk: 1 };
    const stream = new Stream(
      [{ node: node as Node, text }],
      { at: 0, lag: 0, dur: 7000 },
      quick,
      7,
    );
    // What is on the page when the words stop for longer than a moment.
    const stopped: string[] = [];
    let since = 0;
    for (let ms = 0; ms <= 7000; ms += 1) {
      const before = node.textContent;
      stream.paint(ms);
      if (node.textContent === before) continue;
      if (ms - since > 8) stopped.push(before);
      since = ms;
    }
    expect(node.textContent).toBe(text);
    expect(stopped).toEqual(['Pi is 3.14,', 'Pi is 3.14, not more.']);
  });

  it('never stops for long halfway through a sentence, on any page', () => {
    const END = /[。；？！：.;?!:]["”’')]?$/;
    for (const id of ENTRY_IDS)
      for (const seed of [1, 2, 3]) {
        const r = run(id, SCRIPT, seed);
        for (const b of r.until(180_000)) {
          if (b.type !== 'thought') continue;
          const node = { textContent: '' } as { textContent: string };
          const words = new Stream(
            [{ node: node as Node, text: b.step.text }],
            b,
            PERSONAS[id].pace,
            b.i,
          );
          let since = -1;
          for (let ms = b.at; ms < b.at + b.dur; ms += 10) {
            const before = node.textContent;
            if (!words.paint(ms) || node.textContent === before) continue;
            if (since >= 0 && !END.test(before))
              expect(ms - since, `${id} ${before}`).toBeLessThan(250);
            since = ms;
          }
        }
      }
  });

  it('is all there before the next step, however short the time', () => {
    for (const dur of [6000, 900, 350]) {
      const { log, stream } = build(dur);
      stream.paint(1000 + dur);
      expect(log.at(-1)).toBe('done');
    }
  });

  it('shows the same at one moment however it got there, and the rest on finish', () => {
    const rng = mulberry32(5);
    for (let k = 0; k < 20; k++) {
      const ms = 1000 + Math.floor(rng.next() * 6000);
      const a = build();
      const b = build();
      for (let t = 1000; t < ms; t += 37) a.stream.paint(t);
      a.stream.paint(ms);
      b.stream.paint(ms);
      expect([a.log, a.node.textContent]).toEqual([b.log, b.node.textContent]);
    }
    const c = build();
    c.stream.finish();
    expect(c.log).toEqual(['title', 'tool', 'out', 'done']);
  });
});
