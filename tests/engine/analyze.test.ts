import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine/analyze.ts';

// The prototype's regexes, which backtrack for seconds or minutes on some long messages. The
// rewrites must find exactly what they found.
const OLD = {
  quotes: (raw: string) =>
    [
      ...raw.matchAll(
        /「([^」\n]+)」|『([^』\n]+)』|“([^”\n]+)”|‘([^’\n]+)’|"([^"\n]+)"|`([^`\n]+)`/g,
      ),
    ]
      .map((m) => m.slice(1).find(Boolean))
      .filter(Boolean),
  files: (raw: string) =>
    [
      ...raw.matchAll(
        /[\w\-./\\]*[\w-]+\.(?:md|txt|jsx?|tsx?|py|json|html|css|go|rs|java|c|cpp|h|ya?ml|toml|csv|pdf|docx?|xlsx?|png|jpe?g|sh)\b/gi,
      ),
    ].map((m) => m[0]),
};

/** A small seeded generator, so a failure can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = [
  ...'「」『』“”‘’"`',
  '\n',
  ' ',
  ...'0123456789',
  ...'+-*/×÷.',
  ...'ab_-./\\',
  '.md',
  '.json',
  '.c',
  '.cpp',
  '.h',
  '.html',
  'README',
  '中',
  '，',
  '👍',
];

describe('analyze', () => {
  it('finds the same quotes and file names as the prototype', () => {
    const next = rng(20261214);
    for (let n = 0; n < 20000; n++) {
      const len = 1 + Math.floor(next() * 24);
      let raw = '';
      for (let k = 0; k < len; k++) raw += PIECES[Math.floor(next() * PIECES.length)];
      raw = raw.trim();
      const f = analyze(raw);
      expect({ raw, quotes: f.quotes, files: f.files }).toEqual({
        raw,
        quotes: OLD.quotes(raw),
        files: OLD.files(raw),
      });
    }
  });

  it.each([
    ['one long word', 'x'.repeat(100_000)],
    ['dots between letters', 'x.'.repeat(50_000)],
    ['a long number', `${'1'.repeat(100_000)}a+`],
    ['把 and 里 over and over', '把里'.repeat(50_000)],
    ['quotes never closed', '「'.repeat(100_000)],
    ['many different words', Array.from({ length: 25_000 }, (_, i) => `w${i}x`).join(' ')],
  ])('reads a 100 000-character message quickly: %s', (_name, raw) => {
    const t0 = performance.now();
    analyze(raw);
    expect(performance.now() - t0).toBeLessThan(1000);
  });

  it('picks the words a message is about, not the ones that say when or how many', () => {
    expect(analyze('我昨天买了一台新电脑').words).toEqual(['电脑']);
    expect(analyze('老板让我明天交报告').words).toEqual(['老板', '报告']);
    expect(analyze('帮我看看这个').words).toEqual([]);
    expect(analyze('今晚吃什么').words).toEqual([]);
  });

  it('takes characters the segmenter knows no word for as a name', () => {
    const f = analyze('周杰伦最近怎么样了');
    expect(f.names).toEqual(['周杰伦']);
    expect(f.words[0]).toBe('周杰伦');
    expect(analyze('Windows 更新之后蓝牙连不上了').names).toContain('Windows');
    expect(analyze('我去吃个饭').names).toEqual([]);
  });

  it('puts what somebody owns first, though it is one character', () => {
    expect(analyze('我家猫不吃饭').words).toEqual(['猫', '吃饭']);
  });
});
