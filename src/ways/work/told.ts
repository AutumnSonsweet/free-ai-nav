// Sums told in words: groups of a size, numbers within a hundred, heads and feet, a percentage.

import { cnNum } from '../../engine/moment.ts';
import { fmt, py, quot, type Solved, slip } from './solved.ts';

/** 37 个人，每桌 8 个，要几桌: things put into groups of one size. */
export function groups(t: string): Solved | undefined {
  const m = t.match(
    /(\d+)\s*(个|位|名|只|本|件|箱|袋|斤|块|颗|瓶|张|份)?\s*(人|同学|学生|客人|员工|苹果|鸡蛋|书|橘子|糖|球|[\p{Script=Han}]{1,3})?.{0,8}?每(\p{Script=Han}{1,2}?)(?:能|可以|最多|只能|要)?(?:坐|装|放|住|分|站|载|写|拿)?\s*(\d+)\s*(个|位|名|人|只|本|件|颗|瓶|张|份|斤|道|页)?/u,
  );
  if (!m || !/几|多少/.test(t)) return undefined;
  const [n, per] = [Number(m[1]), Number(m[5])];
  const unit = m[4] as string;
  if (!per || per > n || !new RegExp(`(?:几|多少)(?:个|张|辆|间)?${unit}|${unit}`).test(t))
    return undefined;
  if (/每人|每个人/.test(t)) return undefined;
  const person = /人|同学|学生|客人|员工|位|名/.test(`${m[2] ?? ''}${m[3] ?? ''}${m[6] ?? ''}`);
  const one = person ? '个人' : `${m[6] ?? m[2] ?? '个'}`;
  const [full, rest] = [Math.floor(n / per), n % per];
  const need = Math.ceil(n / per);
  const gap = need * per - n;
  const seat = /坐|桌|车|人/.test(t) ? '位子' : '空位';
  const low = Math.floor(n / need);
  const high = n % need;
  const flats = [
    rest
      ? `${n} 除以 ${per} 等于 ${full}，余 ${rest}`
      : `${n} 正好是 ${per} 的 ${full} 倍，没有余数`,
    rest
      ? `${full} ${unit}坐满是 ${full * per} ${one}，还差 ${rest} ${one}，所以再加 1 ${unit}`
      : `${need} ${unit}全部放满，一个${seat}都不空`,
    `${need} ${unit}一共有 ${need * per} 个${seat}，够 ${n} ${one}`,
  ].map((x) => (person ? x : x.replace('坐满', '放满')));
  const slips = rest
    ? [
        slip(
          `最后一${unit}`,
          `最后一${unit}只有 ${rest} ${one}，空 ${gap} 个${seat}`,
          `空着的 ${gap} 个${seat}要不要撤掉，题目没有说`,
          `前 ${full} ${unit}每${unit} ${per} ${one}，最后 1 ${unit} ${rest} ${one}`,
          `divmod(${n}, ${per})`,
          `(${full}, ${rest})`,
        ),
        slip(
          '匀开',
          high
            ? `匀开的话，${high} ${unit} ${low + 1} ${one}，${need - high} ${unit} ${low} ${one}`
            : `匀开的话，每${unit}正好 ${low} ${one}`,
          `「每${unit} ${per}」说的是坐满，还是最多，要问出题的人`,
          high
            ? `${high} ${unit} ${low + 1} ${one}，${need - high} ${unit} ${low} ${one}`
            : `每${unit} ${low} ${one}`,
          `[${n} // ${need} + (i < ${n} % ${need}) for i in range(${need})]`,
          `[${Array.from({ length: need }, (_, i) => low + (i < high ? 1 : 0)).join(', ')}]`,
        ),
        slip(
          '临时多来的',
          `再多 ${gap + 1} ${one}，就要 ${need + 1} ${unit}`,
          `题目写的是一共 ${n} ${one}，算的时候默认不会再多`,
          `留 1 ${unit}备用，一共 ${need + 1} ${unit}`,
          `-(-${n + gap + 1} // ${per})`,
          need + 1,
        ),
        slip(
          '四舍五入',
          `${n} 除以 ${per} 是 ${fmt(n / per, 3)}，四舍五入得 ${Math.round(n / per)}`,
          Math.round(n / per) === need
            ? '四舍五入也对，这一次是凑巧'
            : `四舍五入会少 1 ${unit}，有 ${rest} ${one}没有地方`,
          Math.round(n / per) === need
            ? `一律往上取整，还是 ${need} ${unit}`
            : `往上取整，${need} ${unit}`,
          `round(${n} / ${per})`,
          Math.round(n / per),
        ),
      ]
    : [
        slip(
          '正好坐满',
          `${need} ${unit}正好放满，多 1 ${one}就要再加 1 ${unit}`,
          '一个都不多，说明题目是挑过数字的',
          `多留 1 ${unit}，一共 ${need + 1} ${unit}`,
          `-(-${n + 1} // ${per})`,
          need + 1,
        ),
        slip(
          '少来一个',
          `少 1 ${one}，还是要 ${need} ${unit}`,
          `题目写的是一共 ${n} ${one}，没有说会不会有人不来`,
          `${need} ${unit}，其中 1 ${unit}可能不满`,
          `-(-${n - 1} // ${per})`,
          Math.ceil((n - 1) / per),
        ),
      ];
  return {
    name: `要几${unit}`,
    shown: `${n} ÷ ${per}`,
    code: `${n} / ${per}`,
    out: quot(n, per),
    answer: `${need} ${unit}`,
    say: rest
      ? `${n} 除以 ${per} 商 ${full} 余 ${rest}，余下的也要 1 ${unit}，一共 ${need} ${unit}`
      : `${n} 除以 ${per} 正好是 ${need}，要 ${need} ${unit}`,
    flats,
    slips,
  };
}

const isPrime = (n: number) => {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return n > 1;
};

/** 100 以内有多少个质数、偶数、3 的倍数 */
export function within(t: string): Solved | undefined {
  const m = t.match(
    /(\d+)\s*(以内|以下|之内|里面?)(?:的|一共|总共|有)*(?:多少|几|哪些)?个?\s*(质数|素数|偶数|双数|奇数|单数|完全平方数|平方数|(\d+)\s*的倍数)/,
  );
  if (!m) return undefined;
  const N = Number(m[1]);
  if (N < 2 || N > 10000) return undefined;
  const what = (m[3] as string).replace(/^(?=\d)/, ' ');
  const by = Number(m[4] ?? 2);
  const test = /质|素/.test(what)
    ? isPrime
    : /偶|双/.test(what)
      ? (n: number) => n % 2 === 0
      : /奇|单/.test(what)
        ? (n: number) => n % 2 === 1
        : /平方/.test(what)
          ? (n: number) => Number.isInteger(Math.sqrt(n))
          : (n: number) => n % by === 0;
  const all = Array.from({ length: N }, (_, i) => i + 1).filter(test);
  const c = all.length;
  const head = all.slice(0, 5).join('、');
  const edge = `「${N} ${m[2]}」含不含 ${N} 本身，各地的教材写法不一样`;
  const prime = /质|素/.test(what);
  const cond = prime
    ? 'all(n % d for d in range(2, n))'
    : /偶|双/.test(what)
      ? 'n % 2 == 0'
      : /奇|单/.test(what)
        ? 'n % 2'
        : /平方/.test(what)
          ? 'int(n ** 0.5) ** 2 == n'
          : `n % ${by} == 0`;
  const count = (a: number, b: number) => `sum(1 for n in range(${a}, ${b}) if ${cond})`;
  const less = all.filter((n) => n < N).length;
  return {
    name: `${what}的个数`,
    shown: `${N} 以内的${what}`,
    code: count(prime ? 2 : 1, N + 1),
    out: String(c),
    answer: `${c} 个`,
    say: `${N} 以内的${what}有 ${c} 个，从 ${all[0]} 数到 ${all.at(-1)}`,
    flats: [
      `最前面的几个是 ${head}，最大的是 ${all.at(-1)}`,
      `从 1 到 ${N} 一个一个试，留下来的正好 ${c} 个`,
      `占 ${N} 个数的 ${fmt((100 * c) / N)}%`,
    ],
    slips: [
      ...(prime
        ? [
            slip(
              '1',
              `1 不算质数，${c} 个里面没有它`,
              '1 只有一个因数，质数要正好两个，这条规定是后来才统一的',
              `把 1 也算上，就是 ${c + 1} 个`,
              count(1, N + 1),
              c + 1,
            ),
            slip(
              '2',
              '2 是质数，也是唯一的偶数质数',
              `剩下的 ${c - 1} 个都是奇数，只有它一个是例外`,
              `只数奇数的话是 ${c - 1} 个`,
              count(3, N + 1),
              c - 1,
            ),
          ]
        : [
            slip(
              '0',
              `0 ${test(0) ? '也符合条件，从 0 数就多 1 个' : '不符合条件，从 0 数结果不变'}`,
              '「以内」从几开始数，原话没有写',
              `从 0 数起是 ${c + (test(0) ? 1 : 0)} 个`,
              count(0, N + 1),
              c + (test(0) ? 1 : 0),
            ),
          ]),
      slip(
        '以内',
        less === c
          ? `${N} 自己不符合条件，含不含它，结果都是 ${c}`
          : `${N} 自己也符合，不含它就是 ${less} 个`,
        edge,
        less === c ? `两种读法都是 ${c} 个` : `不含 ${N} 是 ${less} 个`,
        count(prime ? 2 : 1, N),
        less,
      ),
      slip(
        '间隔',
        `最后两个是 ${all.at(-2)} 和 ${all.at(-1)}，中间隔了 ${(all.at(-1) ?? 0) - (all.at(-2) ?? 0)}`,
        '越往后隔得越不整齐，漏掉一个不容易看出来',
        `再往后一个是 ${[...Array(400).keys()].map((i) => N + 1 + i).find(test)}，不算在内`,
        count(N, N + 3),
        [N, N + 1, N + 2].filter(test).length,
      ),
    ],
  };
}

/** 从 1 加到 100 */
export function series(t: string): Solved | undefined {
  const m = t.match(/从?\s*(\d+)\s*(?:开始)?\s*(?:一直)?\s*(?:加|累加)到\s*(\d+)/);
  if (!m) return undefined;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (b <= a || b > 1e7) return undefined;
  const n = b - a + 1;
  const v = ((a + b) * n) / 2;
  return {
    name: '和',
    shown: `${a} + … + ${b}`,
    code: `sum(range(${a}, ${b + 1}))`,
    out: String(v),
    answer: String(v),
    say: `首尾相加是 ${a + b}，一共 ${n} 个数，${a + b} × ${n} ÷ 2 等于 ${v}`,
    flats: [
      `头尾配对，每一对都是 ${a + b}`,
      `一共 ${n} 个数，${n % 2 ? `配成 ${(n - 1) / 2} 对，中间剩一个 ${(a + b) / 2}` : `正好配成 ${n / 2} 对`}`,
    ],
    slips: [
      slip(
        `加到 ${b}`,
        `${b} 自己也要加进去，漏掉就是 ${v - b}`,
        '「加到」含不含最后那个数，原话没有写',
        `不含 ${b} 是 ${v - b}`,
        `sum(range(${a}, ${b}))`,
        v - b,
      ),
      slip(
        '从几开始',
        `从 0 开始加，结果还是${a === 1 ? `${v}` : '不一样'}`,
        '多一个 0 不影响结果，只影响一共有几个数',
        `从 0 数是 ${b + 1} 个数`,
        `len(range(0, ${b + 1}))`,
        b + 1,
      ),
      slip(
        '配对',
        `${a} 和 ${b} 配，${a + 1} 和 ${b - 1} 配`,
        '这个办法据说是高斯小时候想出来的，是不是这道题，各种记载写的数字不一样',
        `一个一个加也是 ${v}`,
        `(${a} + ${b}) * ${n} // 2`,
        v,
      ),
    ],
  };
}

/** 鸡兔同笼 */
export function cage(t: string): Solved | undefined {
  if (!/鸡兔|兔.*鸡|鸡.*兔/.test(t)) return undefined;
  const h = Number(
    t
      .match(/头\D{0,4}(\d+)|(\d+)\s*个?头/)
      ?.slice(1)
      .find(Boolean),
  );
  const l = Number(
    t
      .match(/[脚腿足]\D{0,4}(\d+)|(\d+)\s*[只条个]?[脚腿足]/)
      ?.slice(1)
      .find(Boolean),
  );
  if (!h || !l) return undefined;
  const rabbits = (l - 2 * h) / 2;
  const hens = h - rabbits;
  const ok = Number.isInteger(rabbits) && rabbits >= 0 && hens >= 0;
  return {
    name: '鸡和兔各几只',
    shown: `(${l} − ${h} × 2) ÷ 2`,
    code: `(${l} - ${h} * 2) // 2`,
    out: String(Math.floor(rabbits)),
    answer: ok ? `鸡 ${hens} 只，兔 ${rabbits} 只` : '凑不出整数',
    say: ok
      ? `假设全是鸡，应该有 ${2 * h} 只脚，多出 ${l - 2 * h} 只，每只兔多 2 只，所以兔 ${rabbits} 只、鸡 ${hens} 只`
      : `按 ${h} 个头、${l} 只脚算，兔是 ${rabbits} 只，凑不出来`,
    flats: [
      `${h} 个头，全是鸡的话有 ${2 * h} 只脚`,
      ok
        ? `${hens} 只鸡 ${2 * hens} 只脚，${rabbits} 只兔 ${4 * rabbits} 只脚，合起来 ${2 * hens + 4 * rabbits}，对得上`
        : '结果不是整数，题目里有一个数抄错了',
    ],
    slips: [
      slip(
        '全是鸡',
        `假设全是鸡，脚会少 ${l - 2 * h} 只`,
        '先假设笼子里没有兔，再把兔找回来，笼子里的它们不知道这件事',
        `假设全是兔，脚会多 ${4 * h - l} 只`,
        `${h} * 4 - ${l}`,
        4 * h - l,
      ),
      slip(
        '头和脚',
        `题目数了 ${h} 个头和 ${l} 只脚`,
        '能把头和脚都数清楚的人，直接数鸡和兔更快',
        `${ok ? `鸡 ${hens}、兔 ${rabbits}，` : ''}和直接数一样`,
        `${h} + ${l}`,
        h + l,
      ),
      slip(
        '抬脚',
        `让它们都抬起两只脚，地上还剩 ${l - 2 * h} 只，都是兔的`,
        '这个办法算得最快，前提是它们都听话',
        `${l - 2 * h} 除以 2 是 ${rabbits}`,
        `${l} - ${h} * 2`,
        l - 2 * h,
      ),
    ],
  };
}

/** 有 5 个，给了 2 个，还剩几个 */
export function rest(t: string): Solved | undefined {
  const m = t.match(
    /(\d+)\s*(个|只|支|本|块|颗|张|件|条|瓶|元|朵|辆)\s*(\p{Script=Han}{1,4}?)?[，,\s].*?(?:给|吃|送|拿走|用|卖|借|丢|飞走|花|扔|喝|摔坏|坏|走)\D{0,8}(\d+)\s*(?:个|只|支|本|块|颗|张|件|条|瓶|元|朵|辆)?.*?(?:剩|还有|剩下)/u,
  );
  if (!m) return undefined;
  const [a, b] = [Number(m[1]), Number(m[4])];
  if (b > a) return undefined;
  const u = m[2] as string;
  const thing = m[3] ?? '';
  return {
    name: '还剩几个',
    shown: `${a} − ${b}`,
    code: `${a} - ${b}`,
    out: String(a - b),
    answer: `${a - b} ${u}`,
    say: `${a} 减 ${b} 等于 ${a - b}，还剩 ${a - b} ${u}${thing}`,
    flats: [
      `拿走的 ${b} ${u}加上剩下的 ${a - b} ${u}，还是 ${a} ${u}`,
      `题目里只有 ${a} 和 ${b} 两个数，都用上了`,
    ],
    slips: [
      slip(
        '谁手里',
        `拿走的 ${b} ${u}没有消失，是换了地方`,
        '「还剩」问的是原来那个人手里的，还是一共的，原话没有写',
        `一共的话还是 ${a} ${u}`,
        `(${a} - ${b}) + ${b}`,
        a,
      ),
      slip(
        '还没有拿走',
        `在拿走之前数，是 ${a} ${u}`,
        '题目没有说数的是哪一刻',
        `之前 ${a} ${u}，之后 ${a - b} ${u}`,
        `[${a}, ${a} - ${b}]`,
        `[${a}, ${a - b}]`,
      ),
      slip(
        '再来一次',
        a - b >= b
          ? `再拿走 ${b} ${u}，就剩 ${a - 2 * b} ${u}`
          : `再拿走 ${b} ${u}就不够了，还差 ${2 * b - a} ${u}`,
        '同样的事会不会再发生一次，题目停在了这里',
        `能这样拿 ${Math.floor(a / b)} 次`,
        `${a} // ${b}`,
        Math.floor(a / b),
      ),
    ],
  };
}

/** 350 的百分之十二, 80 的 15%, 200 的三成. */
export function percent(t: string): Solved | undefined {
  const m = t.match(
    /(\d+(?:\.\d+)?)\s*[块元个人]?的\s*(?:百分之\s*([\d.]+|[一二三四五六七八九十]+)|([\d.]+)\s*%|([一二三四五六七八九\d])成)/,
  );
  if (!m) return undefined;
  const all = Number(m[1]);
  const part = m[4]
    ? (cnNum(m[4]) ?? Number(m[4])) * 10
    : Number(m[3] ?? m[2]) || (cnNum(m[2] ?? '') ?? 0);
  const v = fmt((all * part) / 100);
  return {
    name: `${all} 的 ${part}%`,
    shown: `${all} × ${part}%`,
    code: `${all} * ${part} / 100`,
    out: py((all * part) / 100),
    answer: v,
    say: `${all} 乘 ${fmt(part / 100, 4)}，等于 ${v}`,
    flats: [
      `${all} 的 1% 是 ${fmt(all / 100, 4)}，乘 ${part} 得 ${v}`,
      `反过来算 ${part} 的 ${all}%，也是 ${v}`,
    ],
    slips: [
      slip(
        '剩下的部分',
        `去掉这 ${part}%，还剩 ${fmt(all - (all * part) / 100)}`,
        '有人问百分之几，想知道的是去掉以后还有多少',
        `剩下的是 ${fmt(all - (all * part) / 100)}`,
        `${all} - ${all} * ${part} / 100`,
        py(all - (all * part) / 100),
      ),
      slip(
        '口算的办法',
        `先按 10% 估，是 ${fmt(all / 10)}`,
        '心里有个大概，算错了自己就能看出来',
        `${part}% 大约是 10% 的 ${fmt(part / 10, 1)} 倍`,
        `${all} / 10`,
        py(all / 10),
      ),
      slip(
        '加上以后',
        `涨了 ${part}% 的话，是 ${fmt(all + (all * part) / 100)}`,
        '原话没有写是拿出来还是加上去',
        `加上去是 ${fmt(all + (all * part) / 100)}`,
        `${all} + ${all} * ${part} / 100`,
        py(all + (all * part) / 100),
      ),
    ],
  };
}
