// What has been worked out, and how Python would print it.

/** Something the result leaves open. The five ways each take a different part of it. */
export interface Slip {
  /** The few words it is about: 最后一桌. */
  on: string;
  /** What is so. */
  fact: string;
  /** What that leaves unsaid. */
  open: string;
  /** The answer, taken the other way. */
  alt: string;
  /** Code that shows it, and what it prints. */
  code: string;
  out: string;
}

export interface Solved {
  /** What is worked out: 要几桌. */
  name: string;
  /** 37 ÷ 8 */
  shown: string;
  code: string;
  out: string;
  /** 5 桌 */
  answer: string;
  /** The same in a sentence. */
  say: string;
  /** Plain things found on the way. */
  flats: string[];
  slips: Slip[];
}

export const fmt = (x: number, d = 2) => String(+x.toFixed(d));

/** As Python prints it: a float keeps its point. */
export const py = (v: number, float = true) =>
  float && Number.isInteger(v) ? `${v}.0` : String(v);

export const quot = (a: number, b: number) => py(a / b);

export const pyOf = (code: string, v: number) => py(v, /[./]|sqrt/.test(code));

export const slip = (
  on: string,
  fact: string,
  open: string,
  alt: string,
  code: string,
  out: string | number,
): Slip => ({
  on,
  fact,
  open,
  alt,
  code,
  out: String(out),
});
