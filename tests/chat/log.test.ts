// What a turn showed is kept as it was shown, so that a chat opened again is word for word what
// was read, whatever the page has been taught to say since.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { type Log, mend, readLog, tailOf } from '../../src/chat/log.ts';
import { memoryStore, openStore, type Session } from '../../src/chat/store.ts';
import type { TurnRecord } from '../../src/chat/turn.ts';
import { playerOf, runOf } from '../page.ts';

const START = Date.UTC(2026, 11, 13, 15, 41);
const turn = (text: string, more: Partial<TurnRecord> = {}): TurnRecord => ({
  text,
  seed: 3,
  startedAt: START,
  model: 'm',
  nudges: [],
  stop: null,
  ...more,
});
const chat = (id: string, ...turns: TurnRecord[]): Session => ({
  id,
  entry: 'claude',
  title: '问题',
  createdAt: START,
  updatedAt: START,
  model: 'm',
  turns,
});
/** A turn thought about for so long, with its log. */
const thought = (text: string, ms: number, more?: Partial<TurnRecord>) => {
  const t = turn(text, more);
  const p = playerOf('claude', [t]);
  p.advance(ms, () => {});
  p.stop(ms);
  return t as TurnRecord & { log: Log };
};

describe('a log', () => {
  it('reads back as it was written', () => {
    const { log } = thought('怎么学会早睡', 90_000);
    expect(readLog(JSON.parse(JSON.stringify(log)))).toEqual(JSON.parse(JSON.stringify(log)));
  });

  it('is none when it cannot be shown', () => {
    const { log } = thought('你好', 30_000);
    for (const bad of [
      undefined,
      null,
      'x',
      {},
      { ...log, ops: 'x' },
      { ...log, ops: [{ kind: 'beat', r: {}, at: 1 }] },
      { ...log, ops: [{ kind: 'user' }] },
      { ...log, seq: Number.NaN },
      { ...log, last: {} },
      { ...log, made: null },
    ])
      expect(readLog(bad)).toBeUndefined();
  });

  it('saved some steps too early is brought up to the last one shown', () => {
    const t = turn('怎么学会早睡');
    const p = playerOf('claude', [t]);
    p.advance(60_000, () => {});
    const saved = structuredClone(p.log);
    let more = 0;
    while (more < 2) {
      p.advance((p.log.last?.at ?? 0) + (p.log.last?.dur ?? 0) + 1, () => {
        more++;
      });
    }
    const tail = JSON.parse(JSON.stringify(tailOf(p.log)));
    const whole = JSON.parse(JSON.stringify(p.log));
    expect(mend(saved, tail)).toEqual(whole);
    // What was saved later than the mark is left alone.
    expect(mend(p.log, tail)).toBe(p.log);
    expect(mend(saved, null)).toBe(saved);
  });
});

describe.each([
  ['IndexedDB', () => openStore(new IDBFactory())],
  ['memory', async () => memoryStore()],
])('what the %s store keeps', (_name, open) => {
  it('comes back with the chat, each turn its own', async () => {
    const store = await open();
    const s = chat('a', thought('怎么学会早睡', 60_000), thought('你好', 30_000, { seed: 8 }));
    await store.put(s);
    const [back] = await store.list('claude');
    expect(back).toBeDefined();
    await store.recall(back as Session);
    expect(back?.turns.map((t) => JSON.stringify(t.log))).toEqual(
      s.turns.map((t) => JSON.stringify(t.log)),
    );
  });

  it('goes with the chat', async () => {
    const store = await open();
    const s = chat('a', thought('你好', 30_000));
    await store.put(s);
    await store.remove('a');
    const again = chat('a', turn('你好'));
    await store.recall(again);
    expect(again.turns[0]?.log).toBeUndefined();
  });
});

describe('a chat saved before its steps were kept', () => {
  it('opens all the same, in the list and by itself', async () => {
    const store = await openStore(new IDBFactory());
    await store.put(chat('old', turn('你好', { stop: { step: 5, ms: 30_000 } })));
    const [back] = await store.list('claude');
    await store.recall(back as Session);
    expect(back?.turns[0]?.log).toBeUndefined();
    expect(back?.turns[0]?.stop).toEqual({ step: 5, ms: 30_000 });
  });
});

describe('what was said before', () => {
  it('is not said again to a message much like it, in the same browser', () => {
    const kept: number[] = [];
    const all = ['怎么学会早睡', '怎么学会做饭', '怎么学会游泳'].map((text, k) => {
      const run = runOf('deepseek', text, { seed: k + 1, kept });
      return run.until(180_000).flatMap((b) => (b.type === 'thought' ? [b.step.text] : []));
    });
    const bare = (s: string) => s.replace(/「[^」]*」/g, '').replace(/早睡|做饭|游泳|\d/g, '');
    const [a = [], b = [], c = []] = all.map((x) => x.map(bare));
    expect(a.length).toBeGreaterThan(15);
    expect(b.filter((x) => a.includes(x))).toHaveLength(0);
    // By the third, what there is to say of such a message begins to run out.
    expect(c.filter((x) => a.includes(x) || b.includes(x)).length).toBeLessThan(c.length * 0.15);
  });
});
