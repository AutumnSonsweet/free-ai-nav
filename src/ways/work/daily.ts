// Sums of every day: how long from nine to half past five, how old somebody is, how much so many
// bottles hold.
import { cnNum } from '../../engine/moment.ts';
import { fmt, py, type Solved, slip } from './solved.ts';

const NUM = '\\d+(?:\\.\\d+)?|[一二两三四五六七八九十半]+';
const value = (s: string): number => (s === '半' ? 0.5 : (cnNum(s) ?? Number(s)));

const at = (x: number) => `${Math.floor(x / 60) % 24}:${String(x % 60).padStart(2, '0')}`;
const long = (x: number) =>
  [x >= 60 && `${Math.floor(x / 60)} 小时`, x % 60 && `${x % 60} 分钟`].filter(Boolean).join(' ') ||
  '0 分钟';

/** 一小时, 一个半小时, 90 分钟, in minutes. */
function minutes(t: string): number | undefined {
  const m = t.match(new RegExp(`(${NUM})\\s*个?(半)?\\s*(小时|钟头|分钟|刻钟)(半)?`));
  if (!m) return undefined;
  const k = m[3] === '分钟' ? 1 : m[3] === '刻钟' ? 15 : 60;
  return Math.round((value(m[1] as string) + (m[2] || m[4] ? 0.5 : 0)) * k);
}

const TIME =
  /(凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|夜里|半夜)?\s*(\d{1,2}|十[一二]?|[一二两三四五六七八九])\s*(?:[:：](\d{2})|点(?!的?[东西意])\s*(?:(\d{1,2}|[一二三四五]?十[一二三四五六七八九]?)\s*分?|(半)|([一三])刻)?)/g;

/** From one time of the day to another, less the time off in between: 8:15 开，11:58 到. */
export function clock(t: string): Solved | undefined {
  if (!/多久|多长时间|[几多][少个]?个?(?:小时|钟头|分钟)/.test(t)) return undefined;
  const times = [...t.matchAll(TIME)].map(([, part = '', h = '', m, min, half, quarter]) => {
    const n = cnNum(h) ?? Number(h);
    const past = half ? 30 : quarter ? (quarter === '三' ? 45 : 15) : (cnNum(m ?? min ?? '0') ?? 0);
    const late =
      /下午|傍晚|晚上|夜里/.test(part) && n < 12 ? 12 : part === '中午' && n < 3 ? 12 : 0;
    return { said: part, x: (n + late) * 60 + Number(m ?? past) };
  });
  const [from, till, more] = times;
  if (!from || !till || more || from.x >= 1440 || till.x > 1440) return undefined;
  const a = from.x;
  // 9 点到 5 点半: the later half of the day, where nothing says which.
  const half = till.x <= a && !till.said && a < 720 && till.x < 720;
  const b = half ? till.x + 720 : till.x;
  const off = t.match(
    /(?:中间|中午|午休|休息|吃饭|扣|减|除)\S{0,8}?((?:\d|[一二两三半]).{0,4}(?:小时|钟头|分钟|刻钟)半?)/,
  );
  const rest = off ? (minutes(off[1] as string) ?? 0) : 0;
  const all = (b - a + 1440) % 1440;
  if (rest >= all) return undefined;
  const n = all - rest;
  const round = Math.ceil(a / 60) * 60;
  const late = b >= 780 && b < 1440 && (half || till.said);
  return {
    name: rest ? '扣掉休息有多久' : `从 ${at(a)} 到 ${at(b)} 有多久`,
    shown: `${at(b)} − ${at(a)}${rest ? ` − ${at(rest)}` : ''}`,
    code: `divmod(${b < a ? b + 1440 : b} - ${a}${rest ? ` - ${rest}` : ''}, 60)`,
    out: `(${Math.floor(n / 60)}, ${n % 60})`,
    answer: long(n),
    say: `从 ${at(a)} 到 ${at(b)} 是 ${long(all)}${rest ? `，减去休息的 ${long(rest)}，剩 ${long(n)}` : ''}`,
    flats: [
      round > a && round < b
        ? `先数到整点，${at(a)} 到 ${at(round)} 是 ${long(round - a)}，再到 ${at(b)} 是 ${long(b - round)}`
        : `${at(a)} 往后数 ${long(all)}，正好是 ${at(b)}`,
      `全换成分钟，${rest ? `${all} 减 ${rest}，` : ''}一共 ${n} 分钟`,
    ],
    slips: [
      ...(rest
        ? [
            slip(
              '休息的时间',
              `休息的 ${long(rest)}也算上，就是 ${long(all)}`,
              '休息的时候算不算，要看是谁在问，原话没有写',
              `算上是 ${long(all)}，不算是 ${long(n)}`,
              `divmod(${all}, 60)`,
              `(${Math.floor(all / 60)}, ${all % 60})`,
            ),
            slip(
              '一周',
              `一周五天，加起来是 ${long(n * 5)}`,
              '一周去几天，原话也没有写',
              `一周五天的话是 ${long(n * 5)}`,
              `divmod(${n} * 5, 60)`,
              `(${Math.floor((n * 5) / 60)}, ${(n * 5) % 60})`,
            ),
          ]
        : [
            slip(
              '隔天',
              `要是第二天的 ${at(b)}，是 ${long(all + 1440)}`,
              '题目没有说是不是同一天',
              '第二天才到的话，再加 24 小时',
              `${all} + 24 * 60`,
              all + 1440,
            ),
          ]),
      late
        ? slip(
            '下午的钟点',
            `下午的 ${Math.floor(b / 60) - 12} 点要先写成 ${Math.floor(b / 60)} 点，直接拿 ${Math.floor(b / 60) - 12} 去减就错了`,
            till.said ? '表格里最常见的就是这一种错' : '上午还是下午，原话没有写，我是猜的',
            `写成 24 小时制是 ${at(b)}`,
            `${Math.floor(b / 60) - 12} + 12`,
            Math.floor(b / 60),
          )
        : slip(
            '十二小时制',
            '钟面上的一个数，一天出现两次',
            from.said ? '写了时段就不会认错，不写就要猜' : '上午还是下午，题目没有写',
            '两个时间要在同一个半天',
            `${all} + 12 * 60`,
            all + 720,
          ),
      slip(
        '进位',
        `分钟满 60 才进 1，${b % 60 < a % 60 ? `${b % 60} 减 ${a % 60} 不够，要借 60` : '这一题不用借位'}`,
        '很多人会当成小数来减',
        '每 60 分钟进 1 小时',
        `${b < a ? b + 1440 : b} - ${a}`,
        all,
      ),
    ],
  };
}

/** 我 1998 年出生，今年多大: by this year, or by the other one the message names. */
export function age(t: string, now: Date): Solved | undefined {
  if (!/多大|几岁|多少岁|年龄|周岁|虚岁/.test(t)) return undefined;
  const born = t.match(/((?:19|20)\d{2}|[0-9]\d)\s*年(?:的|\S{0,6}(?:出?生|生人))/);
  if (!born) return undefined;
  const other = [...t.matchAll(/((?:19|20)\d{2})\s*年/g)].find((m) => m.index !== born.index);
  const short = Number(born[1]);
  const year = other ? Number(other[1]) : now.getFullYear();
  const b = short > 99 ? short : short + (short > year % 100 ? 1900 : 2000);
  const n = year - b;
  if (n < 1 || n > 120) return undefined;
  const when = other ? `${year} 年` : '今年';
  return {
    name: `${when}多大`,
    shown: `${year} − ${b}`,
    code: `${year} - ${b}`,
    out: String(n),
    answer: `${n} 岁`,
    say: `${year} 减 ${b} 等于 ${n}，${when}过了生日就是 ${n} 岁`,
    flats: [
      `生日还没过的话是 ${n - 1} 岁`,
      `${b} 年到 ${year} 年，跨了 ${n} 个年头，${short > 99 ? '' : `${born[1]} 年是 ${b} 年，`}一年长一岁`,
    ],
    slips: [
      slip(
        '生日',
        `生日过了是 ${n} 岁，没过是 ${n - 1} 岁`,
        '原话只写了年份，没有写几月',
        `没过生日是 ${n - 1} 岁`,
        `${year} - ${b} - 1`,
        n - 1,
      ),
      slip(
        '虚岁',
        `按虚岁算是 ${n + 1} 岁`,
        '家里的长辈问起来，说的多半是虚岁，原话没有写是哪一种',
        `虚岁是 ${n + 1} 岁`,
        `${year} - ${b} + 1`,
        n + 1,
      ),
      slip(
        '明年再问',
        `明年再问，就是 ${n + 1} 岁`,
        '这个得数只能用一年，写的时候要不要注明年份',
        `${year} 年的得数是 ${n} 岁`,
        `${year + 1} - ${b}`,
        n + 1,
      ),
    ],
  };
}

/** Measures of one sort, each as so many of the smallest. */
const MEASURES: Record<string, number>[] = [
  { 毫升: 1, ml: 1, 升: 1000, l: 1000 },
  { 克: 1, g: 1, 两: 50, 斤: 500, 公斤: 1000, 千克: 1000, kg: 1000, 吨: 1e6 },
  { 毫米: 1, mm: 1, 厘米: 10, cm: 10, 公分: 10, 米: 1000, 公里: 1e6, 千米: 1e6, km: 1e6 },
  { 秒: 1, 秒钟: 1, 分钟: 60, 小时: 3600, 钟头: 3600, 天: 86400 },
  { 角: 1, 元: 10, 块: 10, 块钱: 10, 万: 1e5, 万元: 1e5, 万块: 1e5 },
];
const UNITS = MEASURES.flatMap((m) => Object.keys(m))
  .sort((a, b) => b.length - a.length)
  .join('|');
const COUNTED =
  '瓶|箱|袋|盒|桶|杯|罐|包|个|本|份|块|片|根|条|只|次|节|集|圈|趟|页|人|张|件|天|月|周';

/** 一瓶 550 毫升，24 瓶一共多少升; 3 升是多少毫升. */
export function measure(t: string): Solved | undefined {
  const size = t.match(
    new RegExp(
      `(?:(?:一|每|单)(?:个)?\\s*(${COUNTED})\\S{0,6}?\\s*)?(\\d+(?:\\.\\d+)?)\\s*(${UNITS})(?![\\p{Script=Han}]?钱)`,
      'iu',
    ),
  );
  const asked = t.match(new RegExp(`(?:多少|几)个?\\s*(${UNITS})`, 'i'));
  if (!size || !asked || (asked.index ?? 0) < (size.index ?? 0)) return undefined;
  const [, one, each = '', small = ''] = size;
  const big = asked[1] as string;
  const table = MEASURES.find((m) => small.toLowerCase() in m && big.toLowerCase() in m);
  if (!table) return undefined;
  const [s, b] = [table[small.toLowerCase()] as number, table[big.toLowerCase()] as number];
  const rest =
    t.slice(0, size.index) +
    ' '.repeat(size[0].length) +
    t.slice((size.index ?? 0) + size[0].length);
  const count = rest.match(new RegExp(`(\\d+)\\s*个?\\s*(${one ?? COUNTED})`));
  if (one && !count) return undefined;
  const [x, n] = [Number(each), count ? Number(count[1]) : 1];
  if (!count && s === b) return undefined;
  const u = count?.[2] ?? '';
  const [sum, v] = [x * n, (x * n * s) / b];
  const [k, up] = s < b ? [b / s, true] : [s / b, false];
  const turned = s === b ? '' : `，${up ? `除以 ${k}` : `乘 ${k}`}，也就是 ${fmt(v, 4)} ${big}`;
  const total = `${fmt(sum, 4)} ${small}`;
  return {
    name: count ? '一共多少' : '换算结果',
    shown: [x, ...(count ? [n] : [])].join(' × ') + (s === b ? '' : up ? ` ÷ ${k}` : ` × ${k}`),
    code: [x, ...(count ? [n] : [])].join(' * ') + (s === b ? '' : up ? ` / ${k}` : ` * ${k}`),
    out: up && s !== b ? py(+v.toPrecision(12)) : py(+v.toPrecision(12), !Number.isInteger(x)),
    answer: `${fmt(v, 4)} ${big}`,
    say: count ? `${x} 乘 ${n} 等于 ${total}${turned}` : `${x} ${small}${turned}`,
    flats: [
      ...(s === b
        ? []
        : [up ? `1 ${big}是 ${k} ${small}，这是固定的` : `1 ${small}是 ${k} ${big}，这是固定的`]),
      count
        ? `倒过来验一遍，${total}分成 ${n} ${u}，每${u} ${x} ${small}，对得上`
        : `倒过来算，${fmt(v, 4)} ${big}还是 ${x} ${small}`,
    ],
    slips: [
      ...(count
        ? [
            slip(
              `少一${u}`,
              `少 1 ${u}，是 ${fmt(((sum - x) * s) / b, 4)} ${big}`,
              `${n} ${u}是不是都算，题目没有写`,
              `${n - 1} ${u}是 ${fmt(((sum - x) * s) / b, 4)} ${big}`,
              `${x} * ${n - 1}`,
              py(x * (n - 1), !Number.isInteger(x)),
            ),
          ]
        : []),
      ...(s === b
        ? []
        : [
            slip(
              '单位',
              `题目里写的是${small}，问的是${big}，不换的话得数是 ${fmt(sum, 4)}`,
              '看漏了单位，数字会差很多，看着却很像对的',
              `用${small}写是 ${total}`,
              `${x} * ${n}`,
              py(sum, !Number.isInteger(x)),
            ),
          ]),
      slip(
        '取整',
        Number.isInteger(v) ? '得数正好是整数' : `取整是 ${Math.round(v)} ${big}`,
        '要写到第几位，题目没有说',
        `写整数是 ${Math.round(v)} ${big}`,
        `round(${fmt(v, 4)})`,
        Math.round(v),
      ),
    ],
  };
}
