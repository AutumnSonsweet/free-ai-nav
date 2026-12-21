// Questions that the words for a thing that is so or not do not suit: 有没有卖旧书的店 looks for
// something, and 这家医院怎么样 asks what it is worth. Each of the five ways has words of its own for
// these, in its voice.ts.
import type { Reading } from './read.ts';

/** Which of the two it is, or nothing where 是 and 不是 are answers. */
export const worthOf = (r: Reading): 'exists' | 'rate' | undefined =>
  r.want === 'is' && (r.form === 'exists' || r.form === 'rate') ? r.form : undefined;

/** The least that can be said back. */
export function leastOf(r: Reading): string | undefined {
  switch (worthOf(r)) {
    case 'exists':
      return `${r.topic || '这样的'}应该有，就是不太好找`;
    case 'rate':
      return `${r.topic || '这个'}，说好的人多一些，好在哪里，各人说的不一样`;
    default:
      return undefined;
  }
}
