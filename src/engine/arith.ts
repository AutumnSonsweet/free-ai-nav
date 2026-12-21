// Reads a sum out of a message and works it out: 1+1、3+5*2、一加一、2 的 10 次方、根号 2、
// 100 的 15%、7 除以 3 余几、17 times 23、9.11 和 9.9 哪个大. Integers are also done exactly, so a
// result past what a double holds can be told apart from the one a calculator shows.
import { cnNum } from './moment.ts';

type Op = '+' | '-' | '*' | '/' | '^' | '%' | '√';

export interface Sum {
  /** As the message has it. */
  said: string;
  /** In plain symbols, as code would take it: 3+5*2, 2**10. */
  code: string;
  /** As written in a reply: 3 + 5 × 2. */
  shown: string;
  ops: Op[];
  nums: number[];
  value: number;
  /** The exact value when every number is whole and no step divides. */
  exact: bigint | null;
  /** What the user says it comes to, when the message has one: 1+1=3 对吗. */
  claimed: number | null;
}

export interface Compare {
  a: string;
  b: string;
}

const NUM = '-?\\d+(?:\\.\\d+)?';
const CN_DIGIT = /[零一二两三四五六七八九十百]+/g;
const WORD_OPS: [RegExp, string][] = [
  [/\s*(?:加上|加|plus)\s*/gi, '+'],
  [/\s*(?:减去|减|minus)\s*/gi, '-'],
  [/\s*(?:乘以|乘|times|multiplied by|[x×])\s*/gi, '*'],
  [/\s*(?:除以|divided by|÷)\s*/gi, '/'],
];

/** 一加一 → 1加1: small Chinese numbers next to an operator word, as digits. */
function digitsOf(text: string): string {
  return text.replace(CN_DIGIT, (m, at: number) => {
    const n = cnNum(m.replace(/^两$/, '二'));
    const near = /加|减|乘|除|等于|的|次方|平方/.test(
      text.slice(Math.max(0, at - 2), at + m.length + 2),
    );
    return n !== null && near ? String(n) : m;
  });
}

/** Tokens of a plain expression: numbers, + - * / ^ and brackets. */
function tokens(s: string): string[] | null {
  const out = s.match(/\d+(?:\.\d+)?|\*\*|[-+*/^()]/g);
  if (!out || out.join('') !== s.replace(/\s+/g, '')) return null;
  return out.map((t) => (t === '**' ? '^' : t));
}

/** Evaluates with the usual order: brackets, powers, then * and /, then + and -. */
function evaluate(toks: string[]): { value: number; exact: bigint | null; ops: Op[] } | null {
  let i = 0;
  const ops: Op[] = [];
  let exactOk = true;
  type V = { n: number; x: bigint | null };
  const big = (s: string): bigint | null => (/^\d+$/.test(s) ? BigInt(s) : null);
  function atom(): V | null {
    const t = toks[i];
    if (t === '(') {
      i++;
      const v = sum();
      if (toks[i++] !== ')') return null;
      return v;
    }
    if (t === '-') {
      i++;
      const v = atom();
      return v && { n: -v.n, x: v.x === null ? null : -v.x };
    }
    if (t && /^\d/.test(t)) {
      i++;
      return { n: Number(t), x: big(t) };
    }
    return null;
  }
  function power(): V | null {
    const a = atom();
    if (!a || toks[i] !== '^') return a;
    i++;
    ops.push('^');
    const b = power();
    if (!b) return null;
    const x = a.x !== null && b.x !== null && b.x >= 0n && b.x < 4096n ? a.x ** b.x : null;
    if (x === null) exactOk = false;
    return { n: a.n ** b.n, x };
  }
  function product(): V | null {
    let a = power();
    while (a && (toks[i] === '*' || toks[i] === '/')) {
      const op = toks[i++] as '*' | '/';
      ops.push(op);
      const b = power();
      if (!b) return null;
      if (op === '/') exactOk = false;
      a = {
        n: op === '*' ? a.n * b.n : a.n / b.n,
        x: op === '*' && a.x !== null && b.x !== null ? a.x * b.x : null,
      };
    }
    return a;
  }
  function sum(): V | null {
    let a = product();
    while (a && (toks[i] === '+' || toks[i] === '-')) {
      const op = toks[i++] as '+' | '-';
      ops.push(op);
      const b = product();
      if (!b) return null;
      a = {
        n: op === '+' ? a.n + b.n : a.n - b.n,
        x: a.x !== null && b.x !== null ? (op === '+' ? a.x + b.x : a.x - b.x) : null,
      };
    }
    return a;
  }
  const v = sum();
  if (!v || i !== toks.length || !ops.length) return null;
  return { value: v.n, exact: exactOk ? v.x : null, ops };
}

const pretty = (code: string) =>
  code
    .replace(/\*\*/g, '^')
    .replace(/([-+*/^])/g, ' $1 ')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/\(\s/g, '(')
    .replace(/\s\)/g, ')')
    .replace(/\s+/g, ' ')
    .replace(/^ - /, '-')
    .trim();

const make = (
  said: string,
  code: string,
  value: number,
  exact: bigint | null,
  ops: Op[],
  nums: number[],
  claimed: number | null,
): Sum => ({
  said: said.trim(),
  code,
  shown: pretty(code),
  ops,
  nums,
  value,
  exact,
  claimed,
});

/** The sum a message asks about, or undefined. Reads only the start of a long message. */
export function readSum(head: string): Sum | undefined {
  const text = digitsOf(head.slice(0, 200)).replace(/（/g, '(').replace(/）/g, ')');
  const claimedOf = (rest: string) => {
    const m = rest.match(/^\s*(?:=|等于)\s*(-?\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  };
  // 100 的 15%
  const pct = text.match(new RegExp(`(${NUM})\\s*的\\s*(${NUM})\\s*%`));
  if (pct) {
    const a = Number(pct[1]);
    const b = Number(pct[2]);
    return {
      ...make(pct[0], `${a}*${b}/100`, (a * b) / 100, null, ['*', '/'], [a, b], null),
      shown: `${a} × ${b}%`,
    };
  }
  // 根号 2、-1 的平方根、sqrt(2)
  const root = text.match(
    new RegExp(`根号\\s*(${NUM})|(${NUM})\\s*的(?:算术)?平方根|sqrt\\s*\\(?\\s*(${NUM})`, 'i'),
  );
  if (root) {
    const a = Number(root[1] ?? root[2] ?? root[3]);
    return {
      ...make(root[0], `math.sqrt(${a})`, Math.sqrt(a), null, ['√'], [a], null),
      shown: `√${a < 0 ? `(${a})` : a}`,
    };
  }
  // 2 的 10 次方、3 的平方
  const pow = text.match(new RegExp(`(${NUM})\\s*的\\s*(${NUM}|平|立)\\s*次?方`));
  if (pow) {
    const a = Number(pow[1]);
    const b = pow[2] === '平' ? 2 : pow[2] === '立' ? 3 : Number(pow[2]);
    const exact =
      Number.isInteger(a) && Number.isInteger(b) && b >= 0 && b < 4096
        ? BigInt(a) ** BigInt(b)
        : null;
    return make(pow[0], `${a}**${b}`, a ** b, exact, ['^'], [a, b], null);
  }
  // 7 除以 3 余几、7 % 3
  const mod = text.match(
    new RegExp(
      `(${NUM})\\s*(?:除以|÷|/)\\s*(${NUM})\\s*(?:余|的余数)|(${NUM})\\s*(?:%|mod)\\s*(${NUM})`,
      'i',
    ),
  );
  if (mod) {
    const a = Number(mod[1] ?? mod[3]);
    const b = Number(mod[2] ?? mod[4]);
    return {
      ...make(mod[0], `${a}%${b}`, a % b, null, ['%'], [a, b], null),
      shown: `${a} mod ${b}`,
    };
  }
  let plain = text;
  for (const [re, op] of WORD_OPS) plain = plain.replace(re, op);
  // The longest stretch made only of numbers, operators and brackets that has an operator in it.
  let best: RegExpMatchArray | undefined;
  for (const m of plain.matchAll(/[\d.\s()+\-*/^]+/g)) {
    const s = m[0].trim();
    // S7-200PLC, p16x16 and [1-8] are names and ranges.
    const at = (m.index as number) + m[0].indexOf(s);
    if (/[A-Za-z_[]/.test(plain.charAt(at - 1)) || /[A-Za-z_\]]/.test(plain.charAt(at + s.length)))
      continue;
    if (
      /\d/.test(s) &&
      /\d\s*(?:\*\*|[-+*/^])\s*[\d(-]/.test(s) &&
      (!best || s.length > best[0].trim().length)
    )
      best = m;
  }
  if (!best || /^\d{4}-\d{1,2}-\d{1,2}$/.test(best[0].trim())) return undefined;
  const code = best[0].trim().replace(/\s+/g, '');
  const toks = tokens(code);
  if (!toks) return undefined;
  const r = evaluate(toks);
  if (!r) return undefined;
  const nums = (code.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const after = plain.slice((best.index ?? 0) + best[0].length);
  return make(best[0], code.replace(/\^/g, '**'), r.value, r.exact, r.ops, nums, claimedOf(after));
}

/** 9.11 和 9.9 哪个大: two numbers held against each other. Reads only the start of a long message. */
export function readCompare(head: string): Compare | undefined {
  const m = head
    .slice(0, 200)
    .match(
      new RegExp(
        `(${NUM})\\s*(?:和|与|跟|还是|vs\\.?|or|,|，)\\s*(${NUM})\\s*(?:哪个|谁|which|比较)?\\s*(?:更)?(?:大|小|多|少|bigger|larger|greater|smaller)`,
        'i',
      ),
    );
  if (!m) return undefined;
  return { a: m[1] as string, b: m[2] as string };
}

/** A number as a reply would print it: 13, 0.30000000000000004, Infinity, NaN. */
export const shownNum = (x: number) =>
  Number.isNaN(x) ? 'NaN' : Number.isFinite(x) ? String(x) : x > 0 ? 'Infinity' : '-Infinity';
