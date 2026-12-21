import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { memoryStore, openStore, readSession, type Session } from '../../src/chat/store.ts';

const session = (id: string, entry: Session['entry'], updatedAt: number): Session => ({
  id,
  entry,
  title: `chat ${id}`,
  createdAt: updatedAt,
  updatedAt,
  model: 'GPT-6.2 Sol',
  turns: [
    {
      text: '你好',
      seed: 1,
      startedAt: updatedAt,
      model: 'GPT-6.2 Sol',
      nudges: [{ text: '快点', at: 9_000 }],
      stop: null,
    },
  ],
});

describe.each([
  ['IndexedDB', () => openStore(new IDBFactory())],
  ['memory', async () => memoryStore()],
])('%s store', (_name, open) => {
  it('lists one entry, newest first, and reads back what was saved', async () => {
    const store = await open();
    await store.put(session('a', 'chatgpt', 1));
    await store.put(session('b', 'chatgpt', 3));
    await store.put(session('c', 'claude', 2));
    const list = await store.list('chatgpt');
    expect(list.map((s) => s.id)).toEqual(['b', 'a']);
    expect(list[1]).toEqual({ ...session('a', 'chatgpt', 1), rev: 1 });
  });

  it('saves a copy, not the live object', async () => {
    const store = await open();
    const s = session('a', 'gemini', 1);
    await store.put(s);
    s.title = 'changed later';
    expect((await store.list('gemini'))[0]?.title).toBe('chat a');
  });

  it('removes one chat, and clears one entry only', async () => {
    const store = await open();
    for (const [id, entry] of [
      ['a', 'deepseek'],
      ['b', 'deepseek'],
      ['c', 'deepseek'],
      ['d', 'claudecode'],
    ] as const)
      await store.put(session(id, entry, 1));
    await store.remove('a');
    expect((await store.list('deepseek')).map((s) => s.id).sort()).toEqual(['b', 'c']);
    await store.clear('deepseek');
    expect(await store.list('deepseek')).toEqual([]);
    expect((await store.list('claudecode')).map((s) => s.id)).toEqual(['d']);
  });
});

describe('openStore', () => {
  it('falls back to memory without IndexedDB', async () => {
    const store = await openStore(undefined);
    await store.put(session('a', 'chatgpt', 1));
    expect(await store.list('chatgpt')).toHaveLength(1);
  });

  it('falls back to memory when IndexedDB refuses to open', async () => {
    const refusing = {
      open() {
        const req = {} as IDBOpenDBRequest;
        queueMicrotask(() => req.onerror?.(new Event('error')));
        return req;
      },
    } as unknown as IDBFactory;
    const store = await openStore(refusing);
    await store.put(session('a', 'chatgpt', 1));
    expect(await store.list('chatgpt')).toHaveLength(1);
  });

  it('leaves out records it cannot show', async () => {
    const factory = new IDBFactory();
    const store = await openStore(factory);
    await store.put(session('good', 'chatgpt', 1));
    const bad: unknown[] = [
      { ...session('no-turns', 'chatgpt', 1), turns: [] },
      { ...session('bad-entry', 'chatgpt', 1), entry: 'bing' },
      {
        ...session('bad-seed', 'chatgpt', 1),
        turns: [{ ...session('x', 'chatgpt', 1).turns[0], seed: 'x' }],
      },
    ];
    for (const b of bad) await store.put(b as Session);
    expect((await store.list('chatgpt')).map((s) => s.id)).toEqual(['good']);
    expect(bad.map(readSession)).toEqual([null, null, null]);
  });

  it('keeps a chat whose one part is bad, leaving out that part only', async () => {
    const good = session('a', 'chatgpt', 1);
    const turn = good.turns[0] as Session['turns'][number];
    const stopped = { ...turn, stop: { step: 3, ms: 9_000 } };
    // A turn still thinking that is not the last: only the last may be.
    expect(readSession({ ...good, turns: [turn, stopped] })?.turns).toEqual([stopped]);
    // A broken turn goes; the one after it stays.
    expect(readSession({ ...good, turns: [{ ...turn, seed: 'x' }, turn] })?.turns).toEqual([turn]);
    // A broken message sent while it thought goes; the turn stays.
    const nudges = [{ text: 1, at: 5 }, { text: '在吗', at: 7_000 }, null];
    expect(readSession({ ...good, turns: [{ ...turn, nudges }] })?.turns[0]?.nudges).toEqual([
      { text: '在吗', at: 7_000 },
    ]);
    // Times from a clock set back: none before the start, none before the one before.
    const back = {
      ...turn,
      nudges: [
        { text: 'a', at: -5_000 },
        { text: 'b', at: 9_000 },
        { text: 'c', at: 4_000 },
      ],
      stop: { step: 2, ms: 3_000 },
    };
    expect(readSession({ ...good, turns: [back] })?.turns[0]).toMatchObject({
      nudges: [
        { text: 'a', at: 0 },
        { text: 'b', at: 9_000 },
        { text: 'c', at: 9_000 },
      ],
      stop: { step: 2, ms: 9_000 },
    });
    // A missing title or time takes the first message's.
    const { title: _t, updatedAt: _u, ...bare } = good;
    expect(readSession(bare)).toMatchObject({ title: '你好', updatedAt: 1 });
  });

  it('fails by rejecting, not throwing, once the connection is closed', async () => {
    const factory = new IDBFactory();
    const store = await openStore(factory);
    expect(store.durable).toBe(true);
    await store.put(session('a', 'chatgpt', 1));
    // What the browser does when the site's data is cleared while the page is open.
    await new Promise<void>((resolve, reject) => {
      const del = factory.deleteDatabase('free-ai-nav');
      del.onsuccess = () => resolve();
      del.onerror = () => reject(del.error);
      del.onblocked = () => reject(new Error('blocked by the open page'));
    });
    let put: Promise<boolean> | undefined;
    expect(() => {
      put = store.put(session('b', 'chatgpt', 2));
    }).not.toThrow();
    await expect(put).rejects.toBeDefined();
    await expect(store.list('chatgpt')).rejects.toBeDefined();
  });
});
