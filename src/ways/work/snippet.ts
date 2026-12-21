// Small programs people ask for, as they would be written, with the cases that catch them out. The
// first version of each is wrong for one real input; every printed value here is what Python prints.

/** A case the first version gets wrong. */
export interface Trap {
  on: string;
  input: string;
  got: string;
  want: string;
  why: string;
  /** The line as it was, and what it has to become, or what goes in after it. */
  old: string;
  fix: string;
  /** What is still open once it is mended. */
  open: string;
}

export interface Snippet {
  on: RegExp;
  /** 判断闰年 */
  name: string;
  fn: string;
  /** The file it goes in, less .py. */
  file: string;
  lines: string[];
  /** What it goes by, in words. */
  idea: string;
  /** Cases that pass from the start. */
  good: [input: string, out: string][];
  traps: Trap[];
  /** Written in something other than Python: the end of its file's name, and what it is called. */
  made?: [ext: string, called: string];
  /** Where its tests are, and what runs them, when that is not pytest. */
  test?: [file: string, run: string];
}

/** What it is written in, by its first line: the end of its file's name, and what to call it. */
export const madeOf = (x: Snippet): [ext: string, called: string] =>
  x.made ??
  (/^</.test(x.lines[0] ?? '')
    ? ['html', '网页']
    : /^SELECT/.test(x.lines[0] ?? '')
      ? ['sql', '查询']
      : ['py', '函数']);

/** The line where what it was given comes out: the last that says anything. */
export const lastLine = (x: Snippet) =>
  (
    x.lines.filter((l) => /[\p{L}]/u.test(l) && !/^end|^done|^<\//i.test(l.trim())).at(-1) ?? ''
  ).trim();

/** What mends a trap goes in under a line, and nothing is taken out for it. */
export const goesIn = (x: Snippet, t: Trap) =>
  Boolean(x.made) || (/^def /.test(t.old) && !/^def/.test(t.fix));

const LANG =
  /python|javascript|java|typescript|\bjs\b|\bts\b|php|c\+\+|c#|c语言|golang|\bgo\b|rust|shell|bash|\bsql\b|css|html|swift|kotlin|matlab|applescript|vba|vue|react|\bqt\b|excel/i;
/** The language a message names, as it names it. */
export const langIn = (s: string): string => s.match(LANG)?.[0] ?? '';

export const trap = (
  on: string,
  input: string,
  got: string,
  want: string,
  why: string,
  old: string,
  fix: string,
  open: string,
): Trap => ({ on, input, got, want, why, old, fix, open });
