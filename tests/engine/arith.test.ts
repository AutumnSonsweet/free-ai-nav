import { describe, expect, it } from 'vitest';
import { readCompare, readSum, shownNum } from '../../src/engine/arith.ts';

describe('arith', () => {
  it.each([
    ['1+1等于几', '1 + 1', 2],
    ['3+5*2=?', '3 + 5 × 2', 13],
    ['2^10', '2 ^ 10', 1024],
    ['17 除以 5 余几', '17 mod 5', 2],
    ['200 的 15% 是多少', '200 × 15%', 30],
    ['根号 16', '√16', 4],
    ['what is 7 times 8', '7 × 8', 56],
  ])('reads %s', (text, shown, value) => {
    const s = readSum(text);
    expect(s?.shown).toBe(shown);
    expect(s?.value).toBe(value);
  });

  it('keeps big products exact where a float cannot', () => {
    const s = readSum('99999999 乘以 99999999');
    expect(s?.value).toBe(9999999800000000);
    expect(s?.exact).toBe(9999999800000001n);
  });

  it('gives no number where there is none', () => {
    expect(shownNum(readSum('1/0等于几')?.value ?? 0)).toBe('Infinity');
    expect(Number.isNaN(readSum('-1 的平方根')?.value)).toBe(true);
  });

  it('notes the result the user wrote down', () => {
    expect(readSum('1+1=3 对吗')?.claimed).toBe(3);
  });

  it('leaves dates, versions and plain words alone', () => {
    expect(readSum('2026-03-14 是星期几')).toBeUndefined();
    expect(readSum('今天天气不错')).toBeUndefined();
    expect(readCompare('9.11 和 9.9 哪个大')).toEqual({ a: '9.11', b: '9.9' });
  });

  it.each([
    ['a long number', `${'1'.repeat(100_000)}+1`],
    ['operators over and over', '1+'.repeat(50_000)],
    ['brackets never closed', '('.repeat(100_000)],
  ])('reads a 100 000-character message quickly: %s', (_name, raw) => {
    const t0 = performance.now();
    readSum(raw);
    readCompare(raw);
    expect(performance.now() - t0).toBeLessThan(1000);
  });
});
