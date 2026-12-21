// asdf、。。。、👍、123、测试: a message with nothing in it to answer.
import type { Kind } from './index.ts';

const TEST = /^(测试|测试一下|test|testing|ceshi|试试|试一下|hello world|喂喂)[。.!！]*$/i;
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
/** Whether two letters sit side by side on a keyboard row. */
function neighbours(a: string, b: string): boolean {
  for (const row of ROWS) {
    const i = row.indexOf(a);
    const j = row.indexOf(b);
    if (i >= 0 && j >= 0) return Math.abs(i - j) === 1;
  }
  return false;
}

/** Letters as a hand falls on the keys. A word made of vowels and consonants in a usual mix is not. */
function keys(raw: string): boolean {
  const low = [...raw.toLowerCase()];
  const rows = ROWS.filter((row) => low.some((ch) => row.includes(ch)));
  const side = low.slice(1).every((ch, i) => neighbours(low[i] as string, ch));
  return (
    !low.some((ch) => 'aeiou'.includes(ch)) || side || new Set(low).size <= 2 || rows.length <= 1
  );
}

export const probe: Kind = {
  id: 'probe',
  takes(f) {
    if (!f.n || f.n > 40) return false;
    const body = f.n - f.space;
    if (TEST.test(f.raw) || f.punct === body || f.digit === body) return true;
    if (f.emoji > 0 && f.han + f.latin + f.digit === 0) return true;
    if (f.latin === body && f.space === 0 && f.n >= 3) return keys(f.raw);
    return f.n === 1 && f.han === 1;
  },
};
