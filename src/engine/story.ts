// A sum told in words, the way people ask it: 一百块打八折再减五块、一个苹果三块买五个、三个人分 100
// 块、48 个人每车坐 12 个要几辆车、原价 120 现价 90 打了几折、时速 60 开 150 公里、每天存二十块一年.
// Each is worked out step by step, and what such a sum is really unsure about is worked out too:
// the other order, the other reading, the cent left over, the driver, the leap year.
import { readSum } from './arith.ts';
import { monthDay } from './text.ts';

interface Step {
  /** As a reply would write it: 100 × 0.8. */
  shown: string;
  /** As code would take it, for the tool call: 100*0.8. */
  code: string;
  value: number;
}

/** What is unsure about the sum: o, why, find, but. */
type Doubt = [o: string, why: string, find: string, but: string];

export interface Story {
  /** What is worked out, as a plan would list it: 打折后的价钱. */
  name: string;
  /** The numbers the sum uses, as found. */
  read: string;
  steps: Step[];
  /** The answer with its unit: 75 块. */
  answer: string;
  /** What is left open once the last step is done. */
  lastBut: string;
  doubts: Doubt[];
}

const DIGIT: Record<string, number> = {
  〇: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};
const UNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };
const ZH = '零一二三四五六七八九';

/** 一百、二十五、一千二、两万: a Chinese number, or null. */
export function cnValue(s: string): number | null {
  let total = 0;
  let section = 0;
  let num = -1;
  let last = 1;
  for (const ch of s) {
    if (ch in DIGIT) {
      if (num >= 0) return null;
      num = DIGIT[ch] as number;
    } else if (ch in UNIT) {
      const u = UNIT[ch] as number;
      section += (num < 0 ? 1 : num) * u;
      last = u;
      num = -1;
    } else if (ch === '零') {
      num = -1;
      last = 1;
    } else if (ch === '万') {
      total = (total + section + Math.max(num, 0)) * 10000;
      section = 0;
      num = -1;
      last = 10000;
    } else return null;
  }
  // 一千二 is 1200: a digit after a unit stands for the next unit down.
  if (num >= 0) section += last > 10 ? num * (last / 10) : num;
  const v = total + section;
  return v || s === '〇' ? v : null;
}

/** 两百块打七五折 → 200块打75折; 九块九 → 9.9块; 两斤半 → 2.5斤. */
function numerals(text: string): string {
  return text
    .replace(/[¥￥]\s*/g, '')
    .replace(
      /(打\s*)?([一二三四五六七八九])([一二三四五六七八九])?\s*折/g,
      (_, d = '', a: string, b?: string) => `${d}${DIGIT[a]}${b ? DIGIT[b] : ''}折`,
    )
    .replace(
      /[〇零一二两三四五六七八九十百千万]+(?![共下起样直定般些会旦切])/g,
      (m, at: number, all: string) => {
        const v = cnValue(m);
        if (v === null) return m;
        // 一件120一件95: a number written out next to digits keeps apart from them.
        const before = /\d/.test(all[at - 1] ?? '') ? ' ' : '';
        const after = /\d/.test(all[at + m.length] ?? '') ? ' ' : '';
        return `${before}${v}${after}`;
      },
    )
    .replace(/(\d+)\s*([块元])\s*(\d)(?![\d.]|\s*[块元个斤件只本瓶杯盒袋张份])/g, '$1.$3$2')
    .replace(
      /(\d+(?:\.\d+)?)\s*(斤|个|小时|块|元|公里|天|年)半/g,
      (_, n: string, u: string) => `${Number(n) + 0.5}${u}`,
    );
}

/** A number as an answer writes it: at most two decimals, no trailing zeros. */
const num = (x: number) => String(+x.toFixed(2));
const N = '(\\d+(?:\\.\\d+)?)';
const step = (shown: string, code: string, value: number): Step => ({ shown, code, value });
const moneyOf = (t: string) => (/元/.test(t) && !/块/.test(t) ? '元' : '块');

/** 80 → 八折, 75 → 七五折, 85 → 八五折 */
const zhe = (pct: number) =>
  pct % 10 === 0 ? `${ZH[pct / 10]}折` : `${ZH[Math.floor(pct / 10)]}${ZH[pct % 10]}折`;

function percentOf(t: string): Story | undefined {
  const m = t.match(new RegExp(`${N}\\s*(?:%|percent|per cent)\\s+of\\s+${N}`, 'i'));
  if (!m) return undefined;
  const a = Number(m[1]);
  const b = Number(m[2]);
  const v = (a * b) / 100;
  return {
    name: `${b} 的 ${a}%`,
    read: `题目问的是 ${b} 的 ${a}%`,
    steps: [step(`${b} × ${a}%`, `${b}*${a}/100`, v)],
    answer: num(v),
    lastBut: `反过来算 ${a} 的 ${b}%，也是 ${num(v)}，这一题怎么读都一样`,
    doubts: [
      [
        '读法',
        '换一种问法，结果就不一样了',
        `要是问的是「${a} 是 ${b} 的百分之几」，答案是 ${num((a / b) * 100)}%`,
        '原话是「what is」，问的是前一种',
      ],
      [
        '回答用哪种语言',
        '题目是用英文写的',
        '整句没有汉字',
        '页面是中文的；照着用户用英文答，还是用中文，两边都说得通',
      ],
    ],
  };
}

const PIECE = '个|斤|瓶|本|支|件|杯|盒|袋|张|只|公斤|千克|份|双|条|箱|台|部|罐|包|碗|串|把|套';
const FEE =
  '配送费|运费|邮费|快递费|服务费|包装费|打包费|机建费|燃油费|餐位费|茶位费|餐具费|茶水费';

/** One thing done to the price, where the message says it. */
type Op =
  | { kind: 'zhe'; rate: number }
  | { kind: 'full'; over: number; off: number; each: boolean }
  | { kind: 'minus'; x: number; how: string }
  | { kind: 'plus'; x: number; fee: string; head?: boolean }
  | { kind: 'ship'; over: number }
  | { kind: 'half' }
  | { kind: 'gift'; buy: number; get: number }
  | { kind: 'people'; n: number }
  | { kind: 'aa' }
  | { kind: 'pay'; x: number };
type Placed = Op & { at: number; end: number };

/** The price a message gives: one price for each of several pieces, or amounts added up. */
interface Base {
  /** The price of one piece, where there is one, and how many. */
  each?: { price: number; qty: number; piece: string };
  items: number[];
  /** What the price was called: 原价、标价. */
  label: string;
}

/** Finds what is done to the price, in the order the message says it; spans used once. */
function opsOf(t: string): { ops: Placed[]; taken: [number, number][] } {
  const ops: Placed[] = [];
  const taken: [number, number][] = [];
  const free = (a: number, b: number) => !taken.some(([x, y]) => a < y && b > x);
  const grab = (re: RegExp, make: (m: RegExpMatchArray) => Op | undefined) => {
    for (const m of t.matchAll(re)) {
      const a = m.index ?? 0;
      const b = a + m[0].length;
      if (!free(a, b)) continue;
      const op = make(m);
      if (!op) continue;
      taken.push([a, b]);
      ops.push({ ...op, at: a, end: b });
    }
  };
  grab(new RegExp(`满\\s*${N}\\s*[块元]?\\s*就?\\s*(?:包邮|免运费|免邮)`, 'g'), (m) => ({
    kind: 'ship',
    over: Number(m[1]),
  }));
  grab(new RegExp(`(每)?满\\s*${N}\\s*[块元]?\\s*就?\\s*减\\s*${N}\\s*[块元]?`, 'g'), (m) => ({
    kind: 'full',
    over: Number(m[2]),
    off: Number(m[3]),
    each: Boolean(m[1]),
  }));
  grab(new RegExp(`第\\s*2\\s*(?:${PIECE})\\s*半价`, 'g'), () => ({ kind: 'half' }));
  grab(new RegExp(`买\\s*(\\d+)\\s*(?:${PIECE})?\\s*送\\s*(\\d+)\\s*(?:${PIECE})?`, 'g'), (m) => ({
    kind: 'gift',
    buy: Number(m[1]),
    get: Number(m[2]),
  }));
  grab(/(\d+)\s*个?(?:人|位)/g, (m) =>
    Number(m[1]) > 0 ? { kind: 'people', n: Number(m[1]) } : undefined,
  );
  grab(/AA|平摊|均摊|分摊|平分/gi, () => ({ kind: 'aa' }));
  if (/找|剩/.test(t))
    grab(
      new RegExp(
        `(?:给了?|付了?|拿了?|递了?|交了?)[^\\d，,。]{0,6}?(?:1\\s*张\\s*)?${N}\\s*(?:[块元](?:钱)?)?(?:的)?`,
        'g',
      ),
      (m) => ({ kind: 'pay', x: Number(m[1]) }),
    );
  grab(new RegExp(`(?:打了?\\s*|打完\\s*)?${N}\\s*折(?!扣)`, 'g'), (m) => {
    const z = Number(m[1]);
    return z > 0 && z < 100 ? { kind: 'zhe', rate: z < 10 ? z / 10 : z / 100 } : undefined;
  });
  grab(
    new RegExp(
      `(?:用了?|使用了?|领了?|再用)?\\s*(?:1\\s*张\\s*)?${N}\\s*[块元]?\\s*(?:钱)?\\s*的?\\s*(优惠券|代金券|消费券|红包|券)`,
      'g',
    ),
    (m) => ({ kind: 'minus', x: Number(m[1]), how: m[2] as string }),
  );
  grab(
    new RegExp(
      `(?:再|又|还|另|立|直接|现在|然后)?\\s*(减|少|便宜|优惠|抵扣?|降价|降|返)\\s*了?\\s*${N}\\s*[块元]?`,
      'g',
    ),
    (m) => ({ kind: 'minus', x: Number(m[2]), how: m[1] as string }),
  );
  grab(
    new RegExp(
      `(?:再|还要?|另)?\\s*加\\s*上?\\s*(${FEE})?\\s*(每(?:人|位))?\\s*${N}(?!\\s*(?:${PIECE}|人|位))\\s*[块元]?\\s*的?\\s*(${FEE})?`,
      'g',
    ),
    (m) => ({ kind: 'plus', x: Number(m[3]), fee: m[1] ?? m[4] ?? '', head: Boolean(m[2]) }),
  );
  grab(
    new RegExp(`(${FEE})\\s*(?:是|要|还要)?\\s*(每(?:人|位))?\\s*${N}\\s*[块元]?`, 'g'),
    (m) => ({
      kind: 'plus',
      x: Number(m[3]),
      fee: m[1] as string,
      head: Boolean(m[2]),
    }),
  );
  ops.sort((a, b) => a.at - b.at);
  return { ops, taken };
}

/** The price the sum starts from, from what no step took. */
function baseOf(t: string, taken: [number, number][]): Base | undefined {
  const free = (a: number, b: number) => !taken.some(([x, y]) => a < y && b > x);
  const found = (re: RegExp) =>
    [...t.matchAll(re)].filter((m) => free(m.index ?? 0, (m.index ?? 0) + m[0].length));
  // 一件 149、每支 2.5 元、一斤苹果六块五、12 块一盒.
  const each = [
    ...found(
      new RegExp(`(?:每|各|1)\\s*(${PIECE})[^\\d，,。]{0,8}?${N}(?!\\s*(?:${PIECE}|人|折|%))`, 'g'),
    ).map((m) => ({
      price: Number(m[2]),
      piece: m[1] as string,
      at: m.index ?? 0,
    })),
    ...found(new RegExp(`${N}\\s*[块元](?:钱)?\\s*(?:1|每)\\s*(${PIECE})`, 'g')).map((m) => ({
      price: Number(m[1]),
      piece: m[2] as string,
      at: m.index ?? 0,
    })),
  ].sort((a, b) => a.at - b.at);
  const label = t.match(/原价|标价|定价|售价|单价|价格/)?.[0] ?? '';
  if (each.length === 1) {
    const e = each[0] as (typeof each)[number];
    const qty =
      t.match(new RegExp(`(?:买了?|要了?|点了?|订了?|拿了?)\\s*${N}\\s*(?:${PIECE})`))?.[1] ??
      t.match(
        new RegExp(
          `${N}\\s*(?:${PIECE})(?=[^\\d，,。]{0,4}[，,]?\\s*(?:每|各|一共|总共|共|多少|要|是))`,
        ),
      )?.[1];
    return {
      each: { price: e.price, qty: qty ? Number(qty) : 1, piece: e.piece },
      items: [],
      label,
    };
  }
  if (each.length > 1) return { items: each.map((e) => e.price), label };
  const named = found(
    new RegExp(
      `(?:原价|标价|定价|售价|单价|价格|价钱|花了|一共花了|总共花了|消费了?|账单是?|共计|合计|一共|总共)\\s*(?:是|为)?\\s*${N}(?!\\s*(?:${PIECE}|人|位|折))`,
      'g',
    ),
  ).map((m) => Number(m[1]));
  if (named.length) return { items: named, label };
  const money = found(new RegExp(`${N}\\s*[块元]`, 'g')).map((m) => Number(m[1]));
  if (money.length) return { items: money, label };
  const bare = found(new RegExp(`${N}(?!\\s*(?:${PIECE}|人|位|折|%|\\.|\\d))`, 'g')).map((m) =>
    Number(m[1]),
  );
  return bare.length ? { items: [bare[0] as number], label } : undefined;
}

const SHOP = /[块元钱]|价|折|AA|付|找|剩|费|券|红包|包邮|买|花|平摊|均摊|分摊|平分/i;
const OFF = (o: Op) => o.kind === 'minus' || o.kind === 'full';

/**
 * 原价 199 打八折再减五块、满 200 减 30、第二件半价、四个人 AA、给了 100 找多少: what is paid,
 * worked out in the order the message tells it, and what that order leaves unsure.
 */
function shop(t: string): Story | undefined {
  // 50 减 17 再乘 2 is a sum with no shop in it.
  if (!SHOP.test(t) || /乘|除以|[×÷*/]/.test(t)) return undefined;
  const { ops, taken } = opsOf(t);
  const done = ops.filter((o) => o.kind !== 'people' && o.kind !== 'ship');
  const stated = Number(t.match(new RegExp(`${N}\\s*(?:${PIECE})`))?.[1] ?? 0);
  if (!done.length && !(/平均/.test(t) && stated > 1)) return undefined;
  const people = ops.find((o) => o.kind === 'people') as { n: number } | undefined;
  const aa = ops.some((o) => o.kind === 'aa') && people ? people.n : 0;
  if (ops.some((o) => o.kind === 'aa') && !aa) return undefined;
  const pay = ops.find((o) => o.kind === 'pay') as { x: number } | undefined;
  const half = ops.some((o) => o.kind === 'half');
  const gift = ops.find((o) => o.kind === 'gift') as { buy: number; get: number } | undefined;
  const ship = ops.find((o) => o.kind === 'ship') as { over: number } | undefined;
  const base = baseOf(t, taken);
  if (!base) return undefined;
  const u = moneyOf(t);
  const asks = {
    saved: /便宜了?多少|省了?多少|优惠了?多少|少花了?多少|少了多少/.test(t),
    average: /平均/.test(t),
    // 打完八折是 160，原价多少: the price is what is asked, the end of the sum is given.
    before:
      /原价|原来/.test(t.slice(Math.max(0, t.search(/多少|几/) - 8))) &&
      !new RegExp(`原价\\s*${N}(?!\\s*(?:${PIECE}))`).test(t),
  };
  const piece = base.each?.piece ?? '件';
  // 两杯奶茶一共 36，第二杯半价: how many, when no one price is given.
  const qty = gift
    ? gift.buy
    : base.each
      ? half && base.each.qty < 2
        ? 2
        : base.each.qty
      : half
        ? Math.max(2, stated)
        : 1;
  const count = gift ? gift.buy + gift.get : !base.each && asks.average ? stated : qty;

  /** Money off whose threshold the price does not reach: 280 买满 300 减 50. */
  const short: { at: number; over: number; off: number }[] = [];
  /** The sum from a price `p` for one piece, or the items added up; with the steps. */
  const run = (p: number | null, order: Placed[]) => {
    const steps: Step[] = [];
    let v: number;
    if (p !== null && half) {
      const pairs = Math.floor(qty / 2);
      v = p * pairs * 1.5 + p * (qty % 2);
      steps.push(
        step(
          `${p} + ${p} × 0.5${pairs > 1 || qty % 2 ? `（${qty} ${piece}）` : ''}`,
          `${p}*${pairs}*1.5+${p}*${qty % 2}`,
          v,
        ),
      );
    } else if (p !== null && qty !== 1) {
      v = p * qty;
      steps.push(step(`${p} × ${qty}`, `${p}*${qty}`, v));
    } else if (p !== null) v = p;
    else {
      v = base.items.reduce((a, b) => a + b, 0);
      if (base.items.length > 1) steps.push(step(base.items.join(' + '), base.items.join('+'), v));
    }
    const shipFree = ship && v >= ship.over;
    for (const o of order) {
      const before = v;
      if (o.kind === 'zhe') {
        v *= o.rate;
        steps.push(step(`${num(before)} × ${o.rate}`, `${num(before)}*${o.rate}`, v));
      } else if (o.kind === 'full') {
        const off = o.each ? Math.floor(v / o.over) * o.off : v >= o.over ? o.off : 0;
        if (!off) {
          short.push({ at: before, over: o.over, off: o.off });
          continue;
        }
        v -= off;
        steps.push(step(`${num(before)} - ${num(off)}`, `${num(before)}-${num(off)}`, v));
      } else if (o.kind === 'minus') {
        v -= o.x;
        steps.push(step(`${num(before)} - ${o.x}`, `${num(before)}-${o.x}`, v));
      } else if (o.kind === 'plus') {
        if (shipFree && /运费|邮费|快递费/.test(o.fee)) continue;
        const heads = o.head && people ? people.n : 1;
        v += o.x * heads;
        steps.push(
          heads > 1
            ? step(`${num(before)} + ${o.x} × ${heads}`, `${num(before)}+${o.x}*${heads}`, v)
            : step(`${num(before)} + ${o.x}`, `${num(before)}+${o.x}`, v),
        );
      }
    }
    return { v, steps };
  };
  const order = ops.filter(
    (o) => o.kind === 'zhe' || o.kind === 'full' || o.kind === 'minus' || o.kind === 'plus',
  );
  const price = base.each ? base.each.price : null;

  let steps: Step[];
  let paid: number;
  let p0 = price;
  if (asks.before) {
    // The sum is straight in the price, so two prices tell what one is.
    const given = base.items.at(-1) ?? price;
    if (given === undefined || given === null) return undefined;
    const at0 = run(0, order).v;
    const at1 = run(1, order).v;
    if (at1 === at0) return undefined;
    p0 = (given - at0) / (at1 - at0);
    const back = run(p0, order);
    steps = [
      step(
        `(${given} - ${num(at0)}) ÷ ${num(at1 - at0)}`,
        `(${given}-${num(at0)})/${num(at1 - at0)}`,
        p0,
      ),
    ];
    paid = back.v;
  } else {
    const r = run(price, order);
    steps = r.steps;
    paid = r.v;
  }
  const full =
    price !== null
      ? half || gift
        ? price * count
        : price * qty
      : base.items.reduce((a, b) => a + b, 0);
  let answer: string;
  let name: string;
  if (asks.before) {
    answer = `原价 ${num(p0 ?? 0)} ${u}`;
    name = '原价是多少';
  } else if (pay) {
    const back = pay.x - paid;
    steps.push(step(`${pay.x} - ${num(paid)}`, `${pay.x}-${num(paid)}`, back));
    const left = /剩/.test(t) && !/找/.test(t);
    answer = back >= 0 ? `${left ? '还剩' : '找回'} ${num(back)} ${u}` : `还差 ${num(-back)} ${u}`;
    name = left ? '还剩多少钱' : '找回多少钱';
  } else if (aa) {
    steps.push(step(`${num(paid)} ÷ ${aa}`, `${num(paid)}/${aa}`, paid / aa));
    answer = `每人 ${num(Math.round(Math.round(paid * 100) / aa) / 100)} ${u}`;
    name = '每人出多少';
  } else if (asks.saved) {
    steps.push(step(`${num(full)} - ${num(paid)}`, `${num(full)}-${num(paid)}`, full - paid));
    answer = `便宜了 ${num(full - paid)} ${u}`;
    name = '便宜了多少';
  } else if (asks.average && count > 1) {
    steps.push(step(`${num(paid)} ÷ ${count}`, `${num(paid)}/${count}`, paid / count));
    answer = `平均每${piece} ${num(paid / count)} ${u}`;
    name = `平均一${piece}多少钱`;
  } else {
    answer = `${num(paid)} ${u}`;
    name = '最后要付多少';
  }
  if (!steps.length && !short.length) return undefined;

  // What is read, in the order the message says it.
  const told = [
    price !== null
      ? `${base.label || `一${piece}`} ${price} ${u}${qty !== 1 ? `，买 ${qty} ${piece}` : ''}`
      : asks.before
        ? `最后是 ${base.items.at(-1)} ${u}`
        : `${base.label || '一共'} ${base.items.map((x) => `${x} ${u}`).join('加 ')}`,
    ...ops.map((o) => {
      switch (o.kind) {
        case 'zhe':
          return zhe(Math.round(o.rate * 100));
        case 'full':
          return `${o.each ? '每' : ''}满 ${o.over} 减 ${o.off}`;
        case 'minus':
          return `${o.how === '券' || /券|红包/.test(o.how) ? `${o.x} ${u}的${o.how}` : `${o.how} ${o.x} ${u}`}`;
        case 'plus':
          return `${o.fee || '加'}${o.head ? '每人' : ''} ${o.x} ${u}`;
        case 'ship':
          return `满 ${o.over} 包邮`;
        case 'half':
          return '第二件半价';
        case 'gift':
          return `买 ${o.buy} 送 ${o.get}`;
        case 'people':
          return `${o.n} 个人`;
        case 'aa':
          return 'AA';
        case 'pay':
          return `给了 ${o.x} ${u}`;
        default:
          return '';
      }
    }),
  ].filter(Boolean);

  const doubts: Doubt[] = [];
  const miss = short[0];
  if (miss)
    doubts.push([
      `满 ${miss.over} 减 ${miss.off}`,
      `满减要先够得着 ${miss.over}`,
      `${num(miss.at)} 不到 ${miss.over}，这一条用不上，还是 ${num(miss.at)} ${u}`,
      `再买 ${num(miss.over - miss.at)} ${u}就能减 ${miss.off}；凑单的那件要是用不上，就不算省`,
    ]);
  const zheOp = ops.find((o) => o.kind === 'zhe') as { rate: number } | undefined;
  if (zheOp) {
    const pct = Math.round(zheOp.rate * 100);
    doubts.push([
      `「${zhe(pct)}」`,
      '「打几折」说的是付几成',
      `${zhe(pct)}是付原价的 ${pct}%，不是减掉 ${pct}%`,
      '有人会把「打八折」听成「减八成」，可标价牌上的意思只有前一种',
    ]);
    // The money off before the discount instead of after it.
    const offFirst = [...order.filter(OFF), ...order.filter((o) => !OFF(o))];
    if (order.some(OFF) && !asks.before) {
      const other = run(price, offFirst).v;
      if (Math.abs(other - paid) > 1e-9)
        doubts.push([
          '先后顺序',
          '打折和减钱，先做哪一样，结果不一样',
          `照原话的顺序是 ${num(paid)} ${u}，先减再打折是 ${num(other)} ${u}`,
          `两种算法差 ${num(Math.abs(paid - other))} ${u}；店里实际怎么算，要看收银台`,
        ]);
    }
  }
  if (half)
    doubts.push([
      '第二件半价',
      '半价的是第二件，不是两件都半价',
      `两件都按 ${price ?? '?'} ${u}算，半价的那件少付 ${num((price ?? 0) / 2)} ${u}`,
      '两件价钱不一样的时候，半价的多半是便宜的那件',
    ]);
  if (gift)
    doubts.push([
      `买 ${gift.buy} 送 ${gift.get}`,
      `付的是 ${gift.buy} ${piece}的钱，拿到 ${count} ${piece}`,
      `平均下来一${piece}比原价便宜 ${num((price ?? 0) - paid / count)} ${u}`,
      '送的那一份要是不想要，这一份便宜就是白占的',
    ]);
  if (ship) {
    const fee = ops.find((o) => o.kind === 'plus' && /运费|邮费|快递费/.test(o.fee)) as
      | { x: number }
      | undefined;
    const goods = price !== null ? price * qty : base.items.reduce((a, b) => a + b, 0);
    if (goods < ship.over)
      doubts.push([
        '包邮',
        `满 ${ship.over} 才包邮`,
        `差 ${num(ship.over - goods)} ${u}就包邮${fee ? `，比运费 ${fee.x} ${u}${ship.over - goods > fee.x ? '多' : '少'}` : ''}`,
        '凑单要买一件用不上的东西，省下的运费不一定划算',
      ]);
  }
  if (aa) {
    const cents = Math.round(paid * 100);
    const each = Math.round(cents / aa);
    const over = each * aa - cents;
    doubts.push(
      over
        ? [
            '分不尽的零头',
            `${num(paid)} 不能被 ${aa} 整除`,
            `每人 ${num(each / 100)}，${aa} 个人合起来${over > 0 ? '多出' : '还差'} ${num(Math.abs(over) / 100)} ${u}`,
            over > 0
              ? '多出的这一点归谁，题目没有说；真 AA 的时候，多半是付账的人收下'
              : '差的这一点谁补，题目没有说；真 AA 的时候，多半是付账的人自己吃下',
          ]
        : [
            '分得匀不匀',
            `${num(paid)} 正好能被 ${aa} 整除`,
            `每人 ${num(paid / aa)} ${u}，一分不差`,
            '钱是分匀了，谁吃得多，题目没有说',
          ],
    );
  }
  if (pay) {
    const back = pay.x - paid;
    doubts.push(
      back >= 0
        ? [
            '找零',
            `给了 ${pay.x} ${u}，要付 ${num(paid)} ${u}`,
            `找回 ${num(back)} ${u}`,
            Number.isInteger(back)
              ? '找整钱不难，难的是店里有没有零钱'
              : '有零有整，现在不少店会把几毛钱抹掉',
          ]
        : [
            '钱够不够',
            `给了 ${pay.x} ${u}，要付 ${num(paid)} ${u}`,
            `给的钱不够，还差 ${num(-back)} ${u}`,
            '题目问的是找多少，可这一笔找不出钱来',
          ],
    );
  }
  if (asks.before)
    doubts.push([
      '验算',
      '倒推出来的数要再顺着算一遍',
      `${num(p0 ?? 0)} ${u}照原话算一遍，是 ${num(paid)} ${u}`,
      '顺着算对上了，可题目里的数要是本来就四舍五入过，原价也只是个大概',
    ]);
  doubts.push([
    '单位',
    `题目里写的是「${u}」`,
    '「块」和「元」说的是一回事',
    '回答照用户的说法写，还是写正式的「元」，两边都说得通',
  ]);

  return {
    name,
    read: told.join('，'),
    steps,
    answer,
    lastBut: asks.before
      ? '这是倒推出来的，照原话的顺序顺着算回去也对得上'
      : '这是照原话的先后顺序算的；店里的规则要是不一样，结果也会不一样',
    doubts,
  };
}

function whatZhe(t: string): Story | undefined {
  if (!/几折|多少折|打了?几/.test(t)) return undefined;
  const m = t.match(
    new RegExp(`原价\\s*${N}\\s*[块元]?[^\\d]{0,6}?(?:现价|现在|卖|只要|打完折|折后)\\D{0,3}?${N}`),
  );
  if (!m) return undefined;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (!a || b > a) return undefined;
  const r = b / a;
  const pct = Math.round(r * 100);
  const clean = Math.abs(r * 100 - pct) < 1e-9;
  const u = moneyOf(t);
  return {
    name: '打了几折',
    read: `原价 ${a} ${u}，现价 ${b} ${u}`,
    steps: [step(`${b} ÷ ${a}`, `${b}/${a}`, r)],
    answer: clean ? zhe(pct) : `约 ${num(r * 10)} 折`,
    lastBut: clean
      ? `${num(r)} 就是${zhe(pct)}，也可以写成 ${num(r * 10)} 折`
      : `${num(r)} 不是整成数，写成几折要四舍五入`,
    doubts: [
      [
        '省了多少',
        '问折扣的人往往也想知道省了多少',
        `省了 ${num(a - b)} ${u}，是原价的 ${num((1 - r) * 100)}%`,
        '用户只问了几折，省多少要不要一起说，原话里没有依据',
      ],
      [
        '写法',
        `${clean ? zhe(pct) : '这个折扣'}有两种写法`,
        `可以写「${clean ? zhe(pct) : `${num(r * 10)} 折`}」，也可以写「${num(r * 10)} 折」`,
        '一种是口头的，一种是标价牌上的，用户看哪一种习惯，看不出来',
      ],
    ],
  };
}

function unitPrice(t: string): Story | undefined {
  const buy = t.match(new RegExp(`买了?\\s*${N}\\s*(${PIECE})`));
  if (!buy) return undefined;
  const qty = Number(buy[1]);
  const piece = buy[2] as string;
  const per =
    t.match(new RegExp(`1\\s*(?:${PIECE})[^\\d，,。]{0,8}?${N}\\s*([块元])`)) ??
    t.match(new RegExp(`${N}\\s*([块元])(?:钱)?\\s*1\\s*(?:${PIECE})`));
  // 九块九买三件: a price with no 一件 to it may be for each, or for all of them.
  const hit = per ?? t.match(new RegExp(`${N}\\s*([块元])(?:钱)?\\s*买\\s*\\d`));
  if (!hit) return undefined;
  const bare = !per;
  const price = Number(hit[1]);
  const u = hit[2] ?? moneyOf(t);
  const v = price * qty;
  const doubts: Doubt[] = [];
  if (bare)
    doubts.push([
      `「${price} ${u}买 ${qty} ${piece}」的读法`,
      '价钱后面没有说是一件的还是一共的',
      `一${piece} ${price} ${u}，${qty} ${piece}是 ${num(v)} ${u}；${qty} ${piece}一共 ${price} ${u}，一${piece}合 ${num(price / qty)} ${u}`,
      '店里写「几块几买几件」，多半是后一种；题目问「一共多少」，又像前一种',
    ]);
  if (piece === '斤')
    doubts.push([
      '斤和公斤',
      '一斤是 500 克',
      `${qty} 斤是 ${num(qty * 500)} 克`,
      '要是标价按公斤算，同样的钱只能买一半',
    ]);
  if (!Number.isInteger(qty))
    doubts.push([
      '零头',
      `${qty} ${piece}不是整数`,
      `${price} × ${qty} = ${num(v)}，${Number.isInteger(v) ? '刚好是整数' : '有小数'}`,
      '真去称的时候，秤上的数很少正好停在这里',
    ]);
  doubts.push([
    '优惠',
    '买得多，店里常常抹零或者打折',
    `照单价算是 ${num(v)} ${u}`,
    '题目里没有说有没有优惠，我只能按原价算',
  ]);
  return {
    name: `${qty} ${piece}的价钱`,
    read: bare
      ? `${price} ${u}，买 ${qty} ${piece}`
      : `一${piece} ${price} ${u}，买 ${qty} ${piece}`,
    steps: [step(`${price} × ${qty}`, `${price}*${qty}`, v)],
    answer: `${num(v)} ${u}`,
    lastBut: bare ? `这是按一${piece} ${price} ${u}算的` : `算式简单，难的是题目有没有别的读法`,
    doubts,
  };
}

function share(t: string): Story | undefined {
  const byN = t.match(new RegExp(`(\\d+)\\s*个?人\\s*(?:平)?分\\s*${N}\\s*([块元])?`));
  const byTotal = t.match(
    new RegExp(`${N}\\s*([块元])\\s*(?:给)?\\s*(\\d+)\\s*个?人\\s*(?:平)?分`),
  );
  const [n, total, unit] = byN
    ? [Number(byN[1]), Number(byN[2]), byN[3]]
    : byTotal
      ? [Number(byTotal[3]), Number(byTotal[1]), byTotal[2]]
      : [0, 0, undefined];
  if (!n || !total) return undefined;
  const u = unit ?? moneyOf(t);
  const cents = Math.round(total * 100);
  const each = Math.floor(cents / n);
  const rest = cents - each * n;
  const doubts: Doubt[] = rest
    ? [
        [
          '分不尽的零头',
          `${total} 不能被 ${n} 整除`,
          `每人 ${num(each / 100)}，${n} 个人合起来是 ${num((each * n) / 100)}，还差 ${num(rest / 100)} ${u}`,
          `差的这 ${num(rest / 100)} ${u}给谁，题目没有说；真分钱的时候，多半是有人多出一点`,
        ],
        [
          '写到第几位',
          `${total} ÷ ${n} 是一个除不尽的小数`,
          `写到分是 ${num(each / 100)}，写到角是 ${num(Math.floor(cents / n / 10) / 10)}`,
          '钱一般写到分，可现在很多人连角都不用了',
        ],
      ]
    : [
        [
          '分得匀不匀',
          `${total} 正好能被 ${n} 整除`,
          `每人 ${num(each / 100)} ${u}，一分不差`,
          '钱是分匀了，谁出得多、谁用得多，题目没有说',
        ],
      ];
  return {
    name: '每人分多少',
    read: `${total} ${u}，${n} 个人分`,
    steps: [step(`${total} ÷ ${n}`, `${total}/${n}`, total / n)],
    answer: `每人 ${num(each / 100)} ${u}`,
    lastBut: rest
      ? `${num(each / 100)} 是往下取到分的，${n} 个人加起来不够 ${total}`
      : '分得正好，没有零头',
    doubts,
  };
}

function ceil(t: string): Story | undefined {
  const asked = t.match(/(?:几|多少)\s*(辆|条|桌|间|组|趟|个|台|艘)/);
  if (!asked) return undefined;
  const m = t.match(
    /(\d+)\s*个?人[^\d]{0,8}?每\s*(?:辆|台|条|个|桌|间|组|趟)?\s*(?:车|船|桌|房|间|组)?[^\d]{0,4}?(?:坐|能坐|可以坐|载|住|放|装)\s*(\d+)\s*个?/,
  );
  if (!m) return undefined;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (!a || !b) return undefined;
  const v = Math.ceil(a / b);
  const mw = asked[1] as string;
  const steps = [step(`${a} ÷ ${b}`, `${a}/${b}`, a / b)];
  const doubts: Doubt[] = [];
  if (a % b === 0)
    doubts.push([
      '正好坐满',
      `${a} 正好是 ${b} 的 ${a / b} 倍`,
      `${v} ${mw}每${mw}都坐满，一个空位都没有`,
      `只要多来一个人，就得再加一${mw}`,
    ]);
  else
    doubts.push([
      `最后一${mw}`,
      `${a} 除以 ${b} 不是整数`,
      `${Math.floor(a / b)} ${mw}坐满，还剩 ${a % b} 个人，所以要 ${v} ${mw}`,
      `最后一${mw}只坐 ${a % b} 个人；要不要把人匀开坐，题目没有说`,
    ]);
  const driven = Math.ceil(a / (b - 1));
  if (/车/.test(t) && b > 1)
    doubts.push(
      driven === v
        ? [
            '司机算不算',
            `每车坐 ${b} 个，说的可能是乘客，也可能连司机`,
            `司机也占一个座的话，每车坐 ${b - 1} 个人，也是 ${v} ${mw}`,
            `这一次碰巧一样；人再多 ${v * (b - 1) - a + 1} 个就不一样了`,
          ]
        : [
            '司机算不算',
            `每车坐 ${b} 个，说的可能是乘客，也可能连司机`,
            `不算司机是 ${v} ${mw}；司机也占一个座的话，每车只坐得下 ${b - 1} 个人，要 ${driven} ${mw}`,
            '题目里没有提司机，真去订车的时候这一条要问清楚',
          ],
    );
  return {
    name: `要几${mw}`,
    read: `一共 ${a} 个人，每${mw === '辆' ? '车' : mw} ${b} 个`,
    steps,
    answer: `${v} ${mw}`,
    lastBut: `要 ${v} ${mw}，这是按每${mw}都坐满 ${b} 个算的`,
    doubts,
  };
}

function chain(t: string): Story | undefined {
  if (!/再/.test(t)) return undefined;
  const parts = t.split('再');
  const head = readSum(parts[0] ?? '');
  if (!head || !Number.isFinite(head.value)) return undefined;
  const steps = [step(head.shown, head.code, head.value)];
  let v = head.value;
  for (const p of parts.slice(1)) {
    const m = p.match(new RegExp(`^\\s*(加上?|减去?|乘以?|除以|[-+*/×÷])\\s*${N}`));
    if (!m) return undefined;
    const b = Number(m[2]);
    const op = /加|\+/.test(m[1] ?? '')
      ? '+'
      : /减|-/.test(m[1] ?? '')
        ? '-'
        : /乘|\*|×/.test(m[1] ?? '')
          ? '*'
          : '/';
    const before = v;
    v = op === '+' ? v + b : op === '-' ? v - b : op === '*' ? v * b : v / b;
    steps.push(
      step(
        `${num(before)} ${op === '*' ? '×' : op === '/' ? '÷' : op} ${b}`,
        `${num(before)}${op}${b}`,
        v,
      ),
    );
  }
  if (steps.length < 2 || !Number.isFinite(v)) return undefined;
  const flat = readSum(t.replace(/再/g, ''));
  const doubts: Doubt[] = [];
  if (flat && Number.isFinite(flat.value) && flat.value !== v)
    doubts.push([
      '「再」字',
      '「再」说的是先把前面的算完',
      `照「再」字一步一步算是 ${num(v)}；当成一个式子先乘除后加减，${flat.shown} 是 ${num(flat.value)}`,
      `两种算法差 ${num(Math.abs(v - flat.value))}；题目是口头的说法，我照「再」字的顺序算`,
    ]);
  return {
    name: '按顺序算出结果',
    read: `题目分 ${steps.length} 步说：${parts.map((x) => x.trim()).join('，再')}`,
    steps,
    answer: num(v),
    lastBut: '这是一步接一步算的，没有按先乘除后加减',
    doubts,
  };
}

function travel(t: string): Story | undefined {
  const speed = t.match(new RegExp(`(?:时速|每小时|速度)\\s*${N}\\s*(公里|千米|km)?`, 'i'));
  const dists = [...t.matchAll(new RegExp(`${N}\\s*(公里|千米|km)`, 'gi'))];
  if (speed && /多久|多长时间|几个?小时|要多少时间/.test(t)) {
    const s = Number(speed[1]);
    const d = dists.find(
      (x) =>
        x.index !== (speed.index ?? 0) + speed[0].indexOf(speed[1] as string) && Number(x[1]) !== s,
    );
    if (!d || !s) return undefined;
    const km = Number(d[1]);
    const h = km / s;
    const mins = Math.round(h * 60);
    const shown =
      mins % 60 ? `${Math.floor(mins / 60)} 小时 ${mins % 60} 分钟` : `${mins / 60} 小时`;
    return {
      name: '路上要多久',
      read: `时速 ${s} 公里，路程 ${km} 公里`,
      steps: [step(`${km} ÷ ${s}`, `${km}/${s}`, h)],
      answer: shown,
      lastBut: `${num(h)} 小时就是 ${shown}`,
      doubts: [
        [
          '路上会不会停',
          `时速 ${s} 是说一直开 ${s}`,
          `照匀速算是 ${shown}`,
          `真开起来有红灯、有堵车，平均时速往往到不了 ${s}`,
        ],
        [
          '中途休息',
          '交规说连续开车超过 4 小时要停下来歇至少 20 分钟',
          h > 4
            ? `${shown}超过了 4 小时，中间要停一次，到的时间至少再晚 20 分钟`
            : `${shown}不到 4 小时，可以一口气开到`,
          '可以不停，不等于用户不会停',
        ],
      ],
    };
  }
  const hours = t.match(new RegExp(`${N}\\s*个?小时`));
  if (dists[0] && hours && /速度|时速|多快|每小时/.test(t)) {
    const km = Number(dists[0][1]);
    const h = Number(hours[1]);
    if (!h) return undefined;
    const v = km / h;
    return {
      name: '平均速度',
      read: `${km} 公里，用了 ${h} 小时`,
      steps: [step(`${km} ÷ ${h}`, `${km}/${h}`, v)],
      answer: `每小时 ${num(v)} 公里`,
      lastBut: '这是平均下来的速度，路上有快有慢',
      doubts: [
        [
          '平均和最快',
          '平均速度不是一直开这么快',
          `平均每小时 ${num(v)} 公里`,
          '中间停过的话，开着的时候比这个快',
        ],
      ],
    };
  }
  return undefined;
}

/** 每天存二十块，一年能存多少. */
function yearly(t: string, now: Date): Story | undefined {
  if (!/(?:1|一)\s*年|一整年/.test(t)) return undefined;
  const m = t.match(
    new RegExp(
      `每\\s*[天日]\\s*(?:存|花|喝|跑|省|赚|吃|抽|走|背|看|写|练)?\\s*${N}\\s*(块|元|杯|公里|个|支|包|页|分钟|小时|步|次)?`,
    ),
  );
  if (!m) return undefined;
  const x = Number(m[1]);
  const u = m[2] ?? '';
  const y = now.getFullYear();
  const leap = (n: number) => (n % 4 === 0 && n % 100 !== 0) || n % 400 === 0;
  // The year from today: does it take in a 29 February?
  const feb29 =
    now.getMonth() < 2 ? leap(y) && !(now.getMonth() === 1 && now.getDate() > 29) : leap(y + 1);
  const days = feb29 ? 366 : 365;
  const v = x * days;
  return {
    name: '一年下来是多少',
    read: `每天 ${x}${u ? ` ${u}` : ''}，一年`,
    steps: [step(`${x} × ${days}`, `${x}*${days}`, v)],
    answer: `${num(v)}${u ? ` ${u}` : ''}`,
    lastBut: `这是按一年 ${days} 天、一天不落算的`,
    doubts: [
      [
        '一年有几天',
        `从今天 ${monthDay(now)}往后数一年`,
        feb29 ? '中间会经过 2 月 29 日，是 366 天' : '中间不经过 2 月 29 日，是 365 天',
        `要是说的是 ${y} 这一个自然年，${y} 年${leap(y) ? '是' : '不是'}闰年，有 ${leap(y) ? 366 : 365} 天`,
      ],
      [
        '一天不落',
        '一年里总有几天会忘',
        `一天不落是 ${num(v)}${u ? ` ${u}` : ''}`,
        `少一周就少 ${num(x * 7)}${u ? ` ${u}` : ''}`,
      ],
      ...(/存/.test(t)
        ? [
            [
              '利息',
              '存在银行里会有利息',
              '题目没有说存在哪里，我按不算利息算',
              '算上利息会多一点，多多少要看利率，我这里没有利率',
            ] as Doubt,
          ]
        : []),
    ],
  };
}

/**
 * 两个人看电影，票一张 35，爆米花 20，一共花多少: a sum of money that the readers above cannot put
 * together, so it is still a sum and not a question to look up.
 */
export function isBill(head: string): boolean {
  const t = numerals(head.slice(0, 200));
  if (!/多少|几/.test(t) || !/[块元钱花]|价|折|AA|付|找|剩|费/i.test(t)) return false;
  let amounts = 0;
  let counts = 0;
  for (const m of t.matchAll(new RegExp(`${N}\\s*(${PIECE}|人|位|趟|次)?`, 'g'))) {
    const rest = t.slice((m.index ?? 0) + m[0].length);
    if (/^\s*(?:年|月|日|号|岁|届|世纪|点|分钟|小时|%|\d)/.test(rest)) continue;
    // 一张、一瓶: one of a thing, said before its price.
    if (m[2] && m[1] === '1') continue;
    if (m[2]) counts++;
    else amounts++;
  }
  return amounts > 0 && amounts + counts >= 2;
}

/** The sum a message tells in words, worked out, or undefined. Reads only the start of it. */
export function readStory(head: string, now: Date): Story | undefined {
  const t = numerals(head.slice(0, 200));
  return (
    percentOf(t) ??
    whatZhe(t) ??
    shop(t) ??
    ceil(t) ??
    share(t) ??
    unitPrice(t) ??
    travel(t) ??
    yearly(t, now) ??
    chain(t)
  );
}
