// When a message says a time, which moment that is by the page's clock: 明天上午十点、半小时后、
// 周五. And whether what it says is going on fits the hour: 下班了 on a Saturday morning.
import { addDays } from './text.ts';

const DIGIT: Record<string, number> = {
  零: 0,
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
const NUM = '[一二两三四五六七八九十\\d]{1,3}';

/** 7、十、十二、二十五: a small number as written, in digits or in Chinese. */
export function cnNum(s: string): number | null {
  if (/^\d+$/.test(s)) return Number(s);
  const m = s.match(/^([一二两三四五六七八九])?(十)?([一二两三四五六七八九])?$/);
  if (!m || !s) return null;
  const [, a, ten, b] = m;
  if (!ten) return a && !b ? (DIGIT[a] as number) : null;
  return (a ? (DIGIT[a] as number) : 1) * 10 + (b ? (DIGIT[b] as number) : 0);
}

const DAY_WORD: Record<string, number> = {
  大后天: 3,
  后天: 2,
  明天: 1,
  明早: 1,
  明晚: 1,
  今天: 0,
  今晚: 0,
  今早: 0,
  昨天: -1,
  昨晚: -1,
  前天: -2,
};
const DAY = /大后天|后天|明天|明早|明晚|今天|今晚|今早|昨天|昨晚|前天/;
const WEEK = /(下下|下|这|本|上)?(?:周|星期|礼拜)([一二三四五六日天末])/;
const DATE = /(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*[日号]/;
const DELAY = new RegExp(
  `(${NUM}|半)\\s*个?(分钟|小时|钟头|天|秒)(半)?(?:之后|以后|后|的?倒计时)|(?:in|after)\\s+(\\d+)\\s*(min|hour)`,
  'i',
);
const PART = '凌晨|早上|早晨|清晨|上午|中午|下午|傍晚|晚上|夜里|半夜|今晚|明晚|今早|明早';
const CLOCK = new RegExp(
  `(${PART})?\\s*(${NUM})\\s*(?:点钟?|时|[:：](?=\\d))\\s*(半|一刻|三刻|${NUM}(?=分|\\b|$))?分?|\\bat\\s+(\\d{1,2})(?::(\\d\\d))?\\s*(am|pm)?`,
  'i',
);
/** Said of a time that comes round: 每天、每周一. */
const EVERY = /每天|每晚|每早|每周|每个?月|每隔|天天|every\s?(day|week)/i;

export interface Moment {
  /** The words in the message that say when, in the order they stand. */
  said: string;
  /** The word that names a day, and that day. */
  dayWord: string;
  day: Date | null;
  /** The words that name a time of day, and that time in minutes after midnight. */
  clockWord: string;
  clock: number | null;
  /** No 上午 or 下午 with an hour up to twelve: it could be either half of the day. */
  eitherHalf: boolean;
  /** 半小时后: how many minutes on. */
  delay: number | null;
  /** The moment meant, where the words pin one down. */
  at: Date | null;
  every: string;
}

function dayOf(head: string, now: Date): { word: string; day: Date } | null {
  const d = head.match(DAY);
  if (d) return { word: d[0], day: addDays(now, DAY_WORD[d[0]] as number) };
  const w = head.match(WEEK);
  if (w) {
    const target =
      w[2] === '末' ? 6 : '日一二三四五六'.indexOf(w[2] === '天' ? '日' : (w[2] as string));
    // Weeks run Monday to Sunday here.
    const today = (now.getDay() + 6) % 7;
    const want = (target + 6) % 7;
    const weeks = { 下下: 2, 下: 1, 上: -1, 这: 0, 本: 0 }[w[1] ?? ''];
    const off = weeks === undefined ? (want - today + 7) % 7 : want - today + weeks * 7;
    return { word: w[0], day: addDays(now, off) };
  }
  const m = head.match(DATE);
  if (m) {
    const day = new Date(now);
    if (m[1]) day.setMonth(Number(m[1]) - 1, Number(m[2]));
    else day.setDate(Number(m[2]));
    if (m[1] && day.getTime() < now.getTime() - 86400000) day.setFullYear(day.getFullYear() + 1);
    return { word: m[0], day };
  }
  return null;
}

/** What the message says about when, or null when it names no time. */
export function momentIn(head: string, now: Date): Moment | null {
  const d = dayOf(head, now);
  const c = head.match(CLOCK);
  const dl = head.match(DELAY);
  let clock: number | null = null;
  let eitherHalf = false;
  let clockWord = '';
  if (c && !dl) {
    const part = c[1] ?? '';
    let h = c[4] ? Number(c[4]) : (cnNum(c[2] ?? '') ?? -1);
    const frac = c[3] ?? '';
    const min = c[5]
      ? Number(c[5])
      : frac === '半'
        ? 30
        : frac === '一刻'
          ? 15
          : frac === '三刻'
            ? 45
            : (cnNum(frac) ?? 0);
    if (h >= 0 && h <= 24 && min < 60) {
      const late = /下午|傍晚|晚上|夜里|今晚|明晚/.test(part) || /pm/i.test(c[6] ?? '');
      if (late && h < 12) h += 12;
      if (/中午/.test(part) && h < 11) h += 12;
      eitherHalf = !part && !c[6] && h >= 1 && h <= 12;
      clock = (h % 24) * 60 + min;
      clockWord = c[0].trim();
    }
  }
  let delay: number | null = null;
  if (dl) {
    const n = dl[4] ? Number(dl[4]) : dl[1] === '半' ? 0.5 : (cnNum(dl[1] ?? '') ?? 0);
    const unit = dl[5] ?? dl[2] ?? '';
    const per = /秒/.test(unit)
      ? 1 / 60
      : /天/.test(unit)
        ? 1440
        : /小时|钟头|hour/i.test(unit)
          ? 60
          : 1;
    delay = (n + (dl[3] ? 0.5 : 0)) * per;
  }
  const every = head.match(EVERY)?.[0] ?? '';
  if (!d && clock === null && delay === null && !every) return null;
  let at: Date | null = null;
  if (delay !== null) at = new Date(now.getTime() + delay * 60000);
  else if (clock !== null) {
    at = new Date(d?.day ?? now);
    at.setHours(Math.floor(clock / 60), clock % 60, 0, 0);
  }
  const pieces = [every, d?.word ?? '', clockWord, dl?.[0] ?? ''].filter(Boolean);
  const said = pieces
    .map((p) => ({ p, i: head.indexOf(p) }))
    .sort((x, y) => x.i - y.i)
    .map((x) => x.p)
    .filter((p, i, xs) => !xs.some((o, j) => j !== i && o.includes(p) && o !== p))
    .join('');
  return {
    said,
    dayWord: d?.word ?? '',
    day: d?.day ?? null,
    clockWord,
    clock,
    eitherHalf,
    delay,
    at,
    every,
  };
}

/** Words that put the matter in the present, past what a model was trained on. */
export const RECENT =
  /最近|近来|近期|这几天|这阵子|现在|目前|如今|最新|今年|刚刚|今天|昨晚|昨天|上周|这周|当前|lately|recently|now|latest|these days/i;
