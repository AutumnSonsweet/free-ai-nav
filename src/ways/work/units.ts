// Sums of time and measures: how many weeks a year has, how long from 8:15 to 11:58.
import { fmt, py, type Solved, slip } from './solved.ts';

const SPAN: Record<string, number> = {
  分钟: 60,
  秒钟: 1,
  秒: 1,
  分: 60,
  小时: 3600,
  钟头: 3600,
  天: 86400,
  星期: 604800,
  周: 604800,
  年: 31536000,
};

/** 一年有多少周、多少个周末: it does not come out even, so what is left over is said too. */
export function weeks(t: string): Solved | undefined {
  const m = t.match(/(一|\d+)\s*年(?:有|等于|是|里|一共|总共)*(?:多少|几)个?(周末|周|星期)/);
  if (!m) return undefined;
  const n = m[1] === '一' ? 1 : Number(m[1]);
  const unit = m[2] === '周' ? ' 周' : ` 个${m[2]}`;
  const all = 365 * n;
  const [v, left] = [Math.floor(all / 7), all % 7];
  const say = (days: number) =>
    `${Math.floor(days / 7)}${unit}${days % 7 ? `，多 ${days % 7} 天` : ''}`;
  return {
    name: `一共多少${unit.trim()}`,
    shown: `${all} ÷ 7`,
    code: `divmod(${all}, 7)`,
    out: `(${v}, ${left})`,
    answer: say(all),
    say: `${all} 除以 7，得 ${v}，余 ${left}，也就是 ${say(all)}`,
    flats: [
      `7 乘 ${v} 得 ${7 * v}，加上余下的 ${left}，正好 ${all}`,
      `一年按 365 天算，${n} 年是 ${all} 天`,
    ],
    slips: [
      slip(
        '闰年',
        `闰年多一天，那就是 ${say(all + 1)}`,
        '问的是平年还是闰年，原话没有写',
        '闰年再多 1 天',
        `divmod(${all + 1}, 7)`,
        Math.floor((all + 1) / 7),
      ),
      slip(
        '从哪天算起',
        `1 月 1 日要是正好星期六，这一年就有 53 个星期六`,
        '多出来的那一天落在星期几，每年都不一样',
        '有的年份会多一个星期六或者星期日',
        `${v} + 1`,
        v + 1,
      ),
    ],
  };
}

/** 一年有多少分钟、一天多少秒 */
export function spans(t: string): Solved | undefined {
  const m = t.match(
    /(一|\d+)\s*个?(年|天|周|星期|小时)(?:有|等于|是|里|一共|总共)*(?:多少|几)个?(秒钟|秒|分钟|小时|钟头|天)/,
  );
  if (!m) return undefined;
  const n = m[1] === '一' ? 1 : Number(m[1]);
  const [big, small] = [SPAN[m[2] as string] as number, SPAN[m[3] as string] as number];
  if (big <= small) return undefined;
  const v = (n * big) / small;
  const year = m[2] === '年';
  const chain = [
    ...(year ? [365] : []),
    ...(/年|天/.test(m[2] as string) && small < 86400 ? [24] : []),
    ...(/周|星期/.test(m[2] as string) ? [7, ...(small < 86400 ? [24] : [])] : []),
    ...(small < 3600 ? [60] : []),
    ...(small === 1 ? [60] : []),
  ];
  const leap = year ? (n * 366 * 86400) / small : 0;
  return {
    name: `一共多少${m[3]}`,
    shown: [...(n > 1 ? [n] : []), ...chain].join(' × '),
    code: [...(n > 1 ? [n] : []), ...chain].join(' * '),
    out: String(v),
    answer: `${v} ${m[3]}`,
    say: `${[...(n > 1 ? [n] : []), ...chain].join(' 乘 ')}，等于 ${v}，也就是 ${v} ${m[3]}`,
    flats: [
      `${chain[0]} 先乘 ${chain[1] ?? 1}，得 ${(chain[0] ?? 1) * (chain[1] ?? 1)}`,
      `换算只用到 ${chain.length + (n > 1 ? 1 : 0)} 个数，都是整数，没有四舍五入`,
    ],
    slips: [
      ...(year
        ? [
            slip(
              '闰年',
              `闰年有 366 天，那就是 ${leap} ${m[3]}`,
              '问的是平年还是闰年，原话没有写',
              `闰年多 ${leap - v} ${m[3]}`,
              [...(n > 1 ? [n] : []), 366, ...chain.slice(1)].join(' * '),
              leap,
            ),
            slip(
              '平均',
              `按公历平均一年 365.2425 天算，是 ${fmt((n * 365.2425 * 86400) / small)} ${m[3]}`,
              '平均的那一年，日历上找不到',
              `平均是 ${fmt((n * 365.2425 * 86400) / small)} ${m[3]}`,
              `round(365.2425 * ${86400 / small}${n > 1 ? ` * ${n}` : ''}, 2)`,
              fmt((n * 365.2425 * 86400) / small),
            ),
          ]
        : []),
      slip(
        '从几点算起',
        `从现在数起，数完要等到${year ? '明年的今天' : '那时候'}`,
        `等数到 ${v}，已经是另一${m[2]}了`,
        `剩下的部分不足一${m[2]}`,
        `${v} - 1`,
        v - 1,
      ),
    ],
  };
}

/** 2024 年有多少天 */
export function days(t: string): Solved | undefined {
  const m = t.match(/(\d{4})\s*年(?:的)?(?:(\d{1,2})\s*月)?(?:有|一共|总共)*(?:多少|几)天/);
  if (!m) return undefined;
  const y = Number(m[1]);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const mo = m[2] ? Number(m[2]) : 0;
  const v = mo ? new Date(y, mo, 0).getDate() : leap ? 366 : 365;
  return {
    name: '天数',
    shown: mo ? `${y} 年 ${mo} 月` : `${y} 年`,
    code: mo ? `calendar.monthrange(${y}, ${mo})[1]` : `365 + calendar.isleap(${y})`,
    out: String(v),
    answer: `${v} 天`,
    say: mo
      ? `${y} 年 ${mo} 月有 ${v} 天`
      : `${y} ${leap ? '能被 4 整除' : '不是闰年'}，${leap ? '是闰年，' : ''}有 ${v} 天`,
    flats: [
      `${y} 除以 4 余 ${y % 4}，${leap ? '是' : '不是'}闰年`,
      `${y} 年的 2 月有 ${leap ? 29 : 28} 天`,
    ],
    slips: [
      slip(
        '闰年的规则',
        `能被 100 整除的年份要能被 400 整除才算，${y} ${y % 100 ? '不在此列' : y % 400 ? '就不算' : '正好算'}`,
        '很多人只记得「四年一闰」',
        `${y - 1} 年有 ${((y - 1) % 4 === 0 && (y - 1) % 100 !== 0) || (y - 1) % 400 === 0 ? 366 : 365} 天`,
        `[n for n in range(${y - 4}, ${y + 5}) if n % 4 == 0 and (n % 100 or n % 400 == 0)]`,
        `[${Array.from({ length: 9 }, (_, i) => y - 4 + i)
          .filter((n) => (n % 4 === 0 && n % 100 !== 0) || n % 400 === 0)
          .join(', ')}]`,
      ),
      slip(
        '哪一种年',
        '农历的一年是 354 天左右，有闰月的年份是 384 天左右',
        '原话写的是年份数字，多半是公历',
        '按农历算是另一个数',
        '29.53 * 12',
        '354.36',
      ),
    ],
  };
}

type Conv = [from: RegExp, to: RegExp, k: number, a: string, b: string, also: string];

const CONV: Conv[] = [
  [/(?<!公)斤/, /公斤|千克|kg/i, 0.5, '斤', '公斤', '台湾的一斤是 600 克'],
  [/公斤|千克|kg/i, /(?<!公)斤/, 2, '公斤', '斤', '台湾的一斤是 600 克'],
  [/(?<!公)斤/, /克|g$/i, 500, '斤', '克', '台湾的一斤是 600 克'],
  [/公斤|千克|kg/i, /磅/, 2.20462, '公斤', '磅', '英国人称体重习惯用英石，一英石是 14 磅'],
  [
    /厘米|cm|公分/i,
    /英寸|寸/,
    1 / 2.54,
    '厘米',
    '英寸',
    '市制的一寸是 3.33 厘米，和英寸不是一回事',
  ],
  [/英寸|寸/, /厘米|cm|公分/i, 2.54, '英寸', '厘米', '市制的一寸是 3.33 厘米，和英寸不是一回事'],
  [/公里|千米|km/i, /英里/, 0.621371, '公里', '英里', '海里比英里长，是 1.852 公里'],
  [/英里/, /公里|千米|km/i, 1.609344, '英里', '公里', '海里比英里长，是 1.852 公里'],
  [/公里|千米|km/i, /里/, 2, '公里', '里', '华里是 500 米，古代的里更短'],
  [/亩/, /平方米|平米|㎡/, 666.6667, '亩', '平方米', '台湾用甲和坪，和亩对不上'],
];

/** 180 斤是多少公斤 */
export function convert(t: string): Solved | undefined {
  const m = t.match(
    /(\d+(?:\.\d+)?)\s*([\p{Script=Han}A-Za-z㎡]{1,4}?)\s*(?:等于|换算成|换成|是|有|合|转换成)+\s*(?:多少|几)\s*([\p{Script=Han}A-Za-z㎡]{1,4})/u,
  );
  if (!m) return undefined;
  const c = CONV.find((x) => x[0].test(m[2] as string) && x[1].test(m[3] as string));
  if (!c) return undefined;
  const n = Number(m[1]);
  const [, , k, a, b, also] = c;
  const v = n * k;
  const r = fmt(v);
  const whole = Number.isInteger(+v.toFixed(6));
  return {
    name: '换算结果',
    shown: `${n} × ${fmt(k, 4)}`,
    code: `round(${n} * ${+k.toFixed(6)}, 2)`,
    out: whole ? `${r}${/\./.test(String(+k.toFixed(6))) ? '.0' : ''}` : r,
    answer: `${r} ${b}`,
    say: `1 ${a}是 ${fmt(k, 4)} ${b}，${n} ${a}就是 ${r} ${b}`,
    flats: [`1 ${a}等于 ${fmt(k, 4)} ${b}，这是固定的`, `倒过来算，1 ${b}是 ${fmt(1 / k, 4)} ${a}`],
    slips: [
      slip(
        '单位',
        also,
        `原话只写了「${a}」，没有写是哪里的${a}`,
        `按大陆的${a}算是 ${r} ${b}`,
        `round(${r} / ${+k.toFixed(6)}, 2)`,
        py(Number(fmt(Number(r) / +k.toFixed(6)))),
      ),
      slip(
        '小数',
        whole ? `结果正好是整数，${r}` : `不取整是 ${fmt(v, 5)}，我写的是两位小数`,
        '要写到第几位，原话没有说',
        `取整是 ${Math.round(v)} ${b}`,
        `round(${n} * ${+k.toFixed(6)})`,
        Math.round(v),
      ),
    ],
  };
}
