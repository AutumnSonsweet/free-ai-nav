// The commands Claude Code runs, and the names it gives things.
import { cpLen } from '../../engine/text.ts';
import type { Tool } from '../kit.ts';

export const tool = (name: string, arg: string, ...out: string[]): Tool => ({ name, arg, out });
export const bash = (cmd: string, ...out: string[]) => tool('Bash', cmd, ...out);
export const py = (code: string, ...out: string[]) => bash(`python3 -c "${code}"`, ...out);
export const bool = (v: boolean) => (v ? 'True' : 'False');

/** A name Python would take, Chinese ones included. */
export const ident = (s: string) => {
  const w = s
    .trim()
    .replace(/[「」\s'-]+/g, '_')
    .replace(/^_|_$/g, '');
  // 这件事 stands in for a name that could not be found, and is none itself.
  if (STANDS_IN.test(w)) return '';
  return /^[\p{L}_][\p{L}\p{N}_]*$/u.test(w) && cpLen(w) <= 12 ? w : '';
};

/** 这件事, 解决这个问题: words that stand for what could not be named. */
export const STANDS_IN = /这件事|这个问题|这个题目|这句话|这段话|这一处/;

/** 是圆的 → 圆: a predicate as the name of an attribute. */
export const attrOf = (pred: string) => ident(pred.replace(/^是/, '').replace(/的$/, ''));
