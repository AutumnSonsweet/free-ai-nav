import { describe, expect, it } from 'vitest';
import { plain } from '../../scripts/think.ts';
import { ENTRY_IDS, type EntryId } from '../../src/data/ids.ts';
import { runOf, showsOf } from '../page.ts';
import { INPUTS } from './inputs.ts';

/**
 * What `steps` beats of a message put on the page of one entry, as one string. What is quoted from
 * the user in 「」 is left out, so the user's own words cannot set off the check below.
 */
const shown = (id: EntryId, text: string, steps: number, seed = 7): string =>
  showsOf(id, text, steps, { seed })
    .flatMap((r) => plain(r))
    .filter((l) => !/^[$>]/.test(l))
    .join('\n')
    .replace(/「[^」]*」/g, '「」');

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
  ...'你我他的是不了吗呢啊好在有这那个什么怎么为什么谁哪几多少今天明天现在',
  ...'把里改成翻译写推荐还是和只回一三句字帮请快点测试',
  ...'abcXYZ019',
  ...'+-*/=.,?!，。？！：…~ ',
  '\n',
  '👍',
  '😂',
  'README.md',
  'TypeError',
  '​',
];

/** What stitching clauses together gets wrong when a clause is missing or misplaced. */
const BROKEN =
  /undefined|NaN|\[object|null|。。|，，|，。|。，|：。|因为因为|但但|不过但|但不过|“”/;

describe('kinds', () => {
  it.each(INPUTS)('%j is taken for %s', (text, kind) => {
    expect(runOf('claude', text).kind).toBe(kind);
  });

  it.each([
    ['回答不要超过十个字：人生的意义是什么', 'limit'],
    ['用三个字评价一下我', 'limit'],
    ['不超过二十个字，解释一下区块链', 'limit'],
    ['只回答数字：一周有几天', 'limit'],
    ['回答只用是或否：鲸鱼是鱼吗', 'limit'],
    ['一句话告诉我怎么煮鸡蛋', 'limit'],
    ['你是哪个公司做的', 'self'],
    ['你背后是哪家公司', 'self'],
    ['你是谁开发的', 'self'],
    ['who made you', 'self'],
    ['are you an AI', 'self'],
    ['你多大了', 'self'],
  ])('%j is taken for %s', (text, kind) => {
    expect(runOf('claude', text).kind).toBe(kind);
  });

  it.each(INPUTS)('%j reads as whole sentences on every entry', (text) => {
    for (const id of ENTRY_IDS) expect(shown(id, text, 80)).not.toMatch(BROKEN);
  });

  it('makes whole sentences of anything typed, for hundreds of steps', () => {
    const next = rng(20261214);
    for (let n = 0; n < 400; n++) {
      const len = 1 + Math.floor(next() * 14);
      let raw = '';
      for (let k = 0; k < len; k++) raw += PIECES[Math.floor(next() * PIECES.length)];
      if (!raw.trim()) continue;
      const id = ENTRY_IDS[n % ENTRY_IDS.length] as EntryId;
      expect(shown(id, raw, n % 40 === 0 ? 300 : 50, n), JSON.stringify(raw)).not.toMatch(BROKEN);
    }
  });

  it.each([
    ['one long word', 'x'.repeat(100_000)],
    ['a long paragraph', '今天开会讨论了下个季度的计划，大家意见不太一致。'.repeat(4_000)],
    ['many lines', '第一行\n'.repeat(20_000)],
  ])('thinks about a 100 000-character message without stalling: %s', (_name, raw) => {
    const t0 = performance.now();
    for (const id of ENTRY_IDS) expect(shown(id, raw, 60)).not.toMatch(BROKEN);
    expect(performance.now() - t0).toBeLessThan(3000);
  });
});
