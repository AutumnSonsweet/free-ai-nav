import { afterEach, describe, expect, it, vi } from 'vitest';
import { print } from '../../scripts/think.ts';
import { ENTRY_IDS } from '../../src/data/ids.ts';
import { keepSaid, said } from '../../src/ways/said.ts';

const run = (id: string, text: string, seed: number, kept?: number[]) =>
  print(id, text, 180, seed, false, undefined, kept);

/** Sentences, without what is quoted and counted in them. */
const told = (s: string) =>
  new Set(
    s
      .replace(/^[$>].*$/gm, '')
      .replace(/「[^」]*」/g, '「」')
      .replace(/\d+(?:[.:]\d+)*/g, '0')
      .split(/[。！？\n]/)
      .filter((x) => x.trim().length > 3),
  );
const shared = (a: string, b: string) => {
  const [x, y] = [told(a), told(b)];
  return [...x].filter((s) => y.has(s)).length / Math.min(x.size, y.size);
};

const PAIRS = [
  ['为什么海水是咸的', '为什么树叶会变黄'],
  ['出门带伞还是穿雨衣', '吃面还是吃米饭'],
  ['把「你太吵了」说得客气一点', '把「这个我不会做」说得委婉一点'],
  ['写一封道歉信', '写一条搬家通知'],
  ['我今天特别开心', '我把钱包丢了'],
  ['写一个判断奇偶的函数', '写个脚本统计文件行数'],
  ['水管漏水怎么办', '晚上睡不着怎么办'],
] as const;

describe('what was said before', () => {
  it.each(ENTRY_IDS)('%s says the same of the same message, seed and list', (id) => {
    const before: number[] = [];
    run(id, '为什么海水是咸的', 1, before);
    expect(before.length).toBeGreaterThan(10);
    const [a, b] = [[...before], [...before]];
    expect(run(id, '为什么树叶会变黄', 2, a)).toBe(run(id, '为什么树叶会变黄', 2, b));
    expect(a).toEqual(b);
  });

  it.each(ENTRY_IDS)('%s is as it was without a list', (id) => {
    expect(run(id, '水管漏水怎么办', 3, [])).toBe(run(id, '水管漏水怎么办', 3));
  });

  it.each(ENTRY_IDS)('%s hardly says a thing twice to two messages of a kind', (id) => {
    const shares = PAIRS.map(([a, b]) => {
      const kept: number[] = [];
      return shared(run(id, a, 1, kept), run(id, b, 2, kept));
    });
    expect(Math.max(...shares)).toBeLessThan(0.3);
    expect(shares.reduce((x, y) => x + y, 0) / shares.length).toBeLessThan(0.15);
  });

  it.each(ENTRY_IDS)('%s has three places to begin at', (id) => {
    const kept: number[] = [];
    const seen = [1, 2, 3].map((seed) => {
      // The message is said again: only the road can make the difference.
      const before = new Set(kept);
      run(id, '写一封道歉信', seed, kept);
      return kept.filter((x) => !before.has(x));
    });
    expect(seen.every((x) => x.length > 5)).toBe(true);
  });

  it('keeps no more than so many, the latest last', () => {
    const kept = Array.from({ length: 4000 }, (_, i) => i + 1);
    run('claude', '你好', 1, kept);
    expect(kept.length).toBe(1500);
    expect(kept.slice(-5).every((x) => x > 4000)).toBe(true);
  });
});

describe('the list in the browser', () => {
  afterEach(() => vi.unstubAllGlobals());
  const store = (init: Record<string, string> = {}) => {
    const all = new Map(Object.entries(init));
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => all.get(k) ?? null,
      setItem: (k: string, v: string) => all.set(k, v),
    });
    return all;
  };

  it('comes back as it was put away, one for each way', () => {
    store();
    keepSaid('claude', [3, 1, 2]);
    expect(said('claude')).toEqual([3, 1, 2]);
    expect(said('gemini')).toEqual([]);
  });

  it('is empty when what is there is no list of numbers, or there is nowhere to look', () => {
    const all = store();
    keepSaid('claude', [1]);
    const [k] = [...all.keys()] as [string];
    for (const bad of ['', '{', 'null', '{"a":1}', '"x"']) {
      all.set(k, bad);
      expect(said('claude')).toEqual([]);
    }
    all.set(k, '[1,"2",null,3.5,4]');
    expect(said('claude')).toEqual([1, 4]);
    vi.stubGlobal('localStorage', undefined);
    expect(said('claude')).toEqual([]);
    expect(() => keepSaid('claude', [1])).not.toThrow();
  });
});
