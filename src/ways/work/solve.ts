// Works out what can be worked out: the sum, what Python prints for it, what was true on the way
// there, and what its own result leaves open. Every number in it is computed here.
import type { Compare, Sum } from '../../engine/arith.ts';
import { cnValue, readStory } from '../../engine/story.ts';
import { age, clock, measure } from './daily.ts';
import { fmt, pyOf, quot, type Solved, slip } from './solved.ts';
import { cage, groups, percent, rest, series, within } from './told.ts';
import { convert, days, spans, weeks } from './units.ts';

/** A sum written out, or a comparison. */
export function ofSum(sum: Sum): Solved {
  const v = sum.exact !== null ? String(sum.exact) : String(+sum.value.toPrecision(12));
  const [a = 0, b = 0] = sum.nums;
  const two = sum.nums.length === 2 ? sum.ops[0] : '';
  const back =
    two === '+'
      ? [`${v} 减 ${b} 等于 ${fmt(sum.value - b, 8)}`, `${sum.value} - ${b}`, fmt(sum.value - b, 8)]
      : two === '*'
        ? [
            `${v} 除以 ${b} 等于 ${fmt(sum.value / b, 8)}`,
            `${sum.value} / ${b}`,
            quot(sum.value, b),
          ]
        : undefined;
  const digits = v.replace(/\D/g, '');
  const total = [...digits].reduce((n, c) => n + Number(c), 0);
  const up = sum.nums.length > 1 ? sum.shown.replace(String(b), String(b + 1)) : '';
  return {
    name: '得数',
    shown: sum.shown,
    code: sum.code,
    out: pyOf(sum.code, Number(v)),
    answer: v,
    say: `${sum.shown} 等于 ${v}`,
    flats: [
      back ? `倒过来验一遍，${back[0]}，对得上` : `${sum.shown} 再算一遍，还是 ${v}`,
      `${v} 一共 ${digits.length} 位，各位加起来是 ${total}`,
    ],
    slips: [
      slip(
        '单位',
        `${sum.shown} 里没有单位，得数 ${v} 后面也是空的`,
        `${v} 个还是 ${v} 块，原话没有写`,
        `先只写 ${v}`,
        `len('${v}')`,
        v.length,
      ),
      ...(sum.shown.startsWith('√')
        ? [
            slip(
              '另一个根',
              `${v} 的平方是 ${a}，−${v} 的平方也是 ${a}`,
              '根号规定只写正的那个，提问的人知不知道这条规定，看不出来',
              `两个都写是 ±${v}`,
              `(-${v}) ** 2`,
              a,
            ),
          ]
        : []),
      ...(two === '+'
        ? [
            slip(
              '引号',
              `数字加上引号再拼，得到 ${a}${b}`,
              '从一句话里取出来的数，本来就是文字',
              `当成文字是 ${a}${b}`,
              `'${a}' + '${b}'`,
              `${a}${b}`,
            ),
          ]
        : []),
      ...(up
        ? [
            slip(
              '抄错一个数',
              `把 ${b} 看成 ${b + 1}，得数就变了`,
              '原话要是打错了一个数字，算得再对也没有用',
              `照原话写的 ${b} 算`,
              sum.code.replace(new RegExp(`${b}(?!.*${b})`), String(b + 1)),
              evalSafe(sum.code.replace(new RegExp(`${b}(?!.*${b})`), String(b + 1))),
            ),
          ]
        : []),
    ],
  };
}

/** The four operations on plain numbers, as Python would print them; empty for anything else. */
function evalSafe(code: string): string {
  const m = code.match(/^(\d+(?:\.\d+)?) ?([-+*/]) ?(\d+(?:\.\d+)?)$/);
  if (!m) return '';
  const [x, y] = [Number(m[1]), Number(m[3])];
  const v = m[2] === '+' ? x + y : m[2] === '-' ? x - y : m[2] === '*' ? x * y : x / y;
  return pyOf(code, m[2] === '/' ? v : +v.toFixed(8));
}

export function ofCompare({ a, b }: Compare): Solved {
  const [x, y] = [Number(a), Number(b)];
  const big = x > y ? a : b;
  const ver = (s: string) => s.split('.').map(Number);
  const [p, o] = [ver(a), ver(b)];
  const newer = (p[0] ?? 0) - (o[0] ?? 0) || (p[1] ?? 0) - (o[1] ?? 0);
  const dots = /\./.test(a + b);
  return {
    name: '哪个大',
    shown: `${a} 和 ${b}`,
    code: `max(${a}, ${b})`,
    out: String(Number(big)),
    answer: `${big} 大`,
    say: `${big} 大，两个数相差 ${fmt(Math.abs(x - y), 6)}`,
    flats: [
      `${a} 减 ${b} 等于 ${fmt(x - y, 6)}`,
      dots
        ? `补齐小数位是 ${x.toFixed(2)} 和 ${y.toFixed(2)}`
        : `两个数差 ${fmt(Math.abs(x - y), 6)}`,
    ],
    slips: [
      ...(dots
        ? [
            slip(
              '版本号',
              `按版本号比，${newer > 0 ? a : b} 更新${(newer > 0 ? a : b) === big ? '，结果一样' : '，和按数比正好相反'}`,
              '原话没有说这是数，还是版本',
              `按版本号是 ${newer > 0 ? a : b}`,
              `(${p.join(', ')}) > (${o.join(', ')})`,
              newer > 0 ? 'True' : 'False',
            ),
            slip(
              '日期',
              `当成日期，是 ${a.replace('.', ' 月 ')} 日和 ${b.replace('.', ' 月 ')} 日`,
              '日期只有先后，没有大小',
              '当成日期就不能说哪个大',
              `'${a}' > '${b}'`,
              a > b ? 'True' : 'False',
            ),
          ]
        : []),
      slip(
        '位数',
        `${a} 写出来 ${a.length} 个字符，${b} 写出来 ${b.length} 个`,
        '看着长的不一定大，很多人是在这里选错的',
        `按长短比是 ${a.length === b.length ? '一样' : a.length > b.length ? a : b}`,
        `(len('${a}'), len('${b}'))`,
        `(${a.length}, ${b.length})`,
      ),
    ],
  };
}

/** Any other sum told in words, from the engine. */
function story(t: string, now: Date): Solved | undefined {
  const s = readStory(t, now);
  const last = s?.steps.at(-1);
  if (!s || !last) return undefined;
  return {
    name: s.name,
    shown: last.shown,
    code: last.code.replace(/([-+*/])/g, ' $1 ').replace(/\s+/g, ' '),
    out: pyOf(last.code, last.value),
    answer: s.answer,
    say: `${last.shown} 等于 ${fmt(last.value)}，答案是 ${s.answer}`,
    flats: [
      s.read,
      s.lastBut,
      ...s.steps.slice(0, -1).map((x) => `${x.shown} 等于 ${fmt(x.value)}`),
    ],
    slips: [
      ...s.doubts.map(([o, why, find, but]) =>
        slip(o.replace(/[「」]/g, ''), find, but, why, last.code, pyOf(last.code, last.value)),
      ),
    ],
  };
}

/** What is taken off or left out, in words: a sum that says nothing of it has not read it. */
const LEFT_OUT = /不算|不含|不包括|除去|扣除|扣掉|排除|刨掉/;

/**
 * Whether every number of the message went into the sum. 一瓶 and 每天 name a thing, 一小时 is a
 * number; one that is nowhere in the working was not understood.
 */
function allUsed(t: string, x: Solved): boolean {
  const worked = [x.name, x.shown, x.code, x.say, x.answer, ...x.flats].join(' ');
  const has = new Set((worked.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
  // A clock's 5 may stand as 17, an hour as 60 minutes, 75 of a discount as 0.75 or 7.5.
  const used = (n: number) =>
    [n, n + 12, n * 60, n / 100, n / 10, n * 10, n + 1900, n + 2000].some((v) =>
      has.has(+v.toFixed(4)),
    );
  const said = [
    ...(t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number),
    ...[
      ...t.matchAll(
        /(?<![第每])([一二两三四五六七八九十百千万]+|半)个?半?\s*(小时|钟头|分钟|[天年月周岁折倍成斤块元瓶本张件杯个人只])/g,
      ),
    ]
      .filter((m) => (m[1] !== '一' && m[1] !== '半') || /小时|钟头|分钟/.test(m[2] as string))
      .map((m) =>
        m[1] === '半'
          ? 0.5
          : m[2] === '折'
            ? digits(m[1] as string)
            : (cnValue(m[1] as string) ?? -1),
      ),
  ];
  return said.every(used) && (!LEFT_OUT.test(t) || LEFT_OUT.test(worked));
}

/** 七五 of 七五折 is 75. */
const digits = (s: string) => Number([...s].map((c) => '零一二三四五六七八九'.indexOf(c)).join(''));

export const solve = (head: string, now: Date): Solved | undefined => {
  const ways = [
    within,
    series,
    cage,
    days,
    weeks,
    clock,
    age,
    percent,
    spans,
    convert,
    measure,
    groups,
    rest,
    story,
  ];
  for (const way of ways) {
    const x = way(head, now);
    if (x && allUsed(head, x)) return x;
  }
  return undefined;
};
