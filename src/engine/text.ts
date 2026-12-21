// Small text and time helpers shared by the engine and the personas.

/** Length in code points, so an emoji counts as one. */
export const cpLen = (s: string) => Array.from(s).length;

export const utf8Len = (s: string) => new TextEncoder().encode(s).length;

export function isWide(ch: string): boolean {
  const c = ch.codePointAt(0) ?? 0;
  return (
    (c >= 0x1100 && c <= 0x115f) ||
    (c >= 0x2e80 && c <= 0xa4cf) ||
    (c >= 0xac00 && c <= 0xd7a3) ||
    (c >= 0xf900 && c <= 0xfaff) ||
    (c >= 0xfe30 && c <= 0xfe4f) ||
    (c >= 0xff00 && c <= 0xff60) ||
    (c >= 0xffe0 && c <= 0xffe6) ||
    c >= 0x1f300
  );
}

/** U+597D */
export const hex = (ch: string) =>
  `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;

const oneLine = (s: string) => s.replace(/\s*\n\s*/g, ' ');

const HAN_LATIN = /(\p{Script=Han})([A-Za-z0-9])/gu;
const LATIN_HAN = /([A-Za-z0-9%])(?![万亿])(\p{Script=Han})/gu;
const HAN_HAN = /(\p{Script=Han}) +(?=\p{Script=Han})/gu;

/**
 * A space where a Chinese character and a Latin letter or a digit touch, as a template that puts
 * a number after 不到 leaves them: 不到1 个字 → 不到 1 个字; none between two characters, as a
 * slot meant for Python leaves 正则表达式 的. What is quoted in 「」 or “” is left alone; 8689万
 * keeps its 万.
 */
export const spaced = (s: string) =>
  s
    .split(/(「[^」]*」|“[^”]*”)/)
    .map((part, k) =>
      k % 2
        ? part
        : part.replace(HAN_LATIN, '$1 $2').replace(LATIN_HAN, '$1 $2').replace(HAN_HAN, '$1'),
    )
    .join('');

const SEGMENTER =
  typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('zh', { granularity: 'word' })
    : null;

/** Where words start and end in `s`, as code point offsets. Without a segmenter, at spaces and
 *  marks, and between any two Chinese characters. */
function wordBreaks(s: string): Set<number> {
  const out = new Set<number>([0]);
  if (SEGMENTER) {
    let cp = 0;
    for (const x of SEGMENTER.segment(s)) {
      out.add(cp);
      cp += cpLen(x.segment);
      out.add(cp);
    }
    return out;
  }
  const cps = Array.from(s);
  cps.forEach((ch, i) => {
    if (!/[A-Za-z0-9_]/.test(ch) || !/[A-Za-z0-9_]/.test(cps[i + 1] ?? ' ')) out.add(i + 1);
  });
  return out;
}

/**
 * Where to cut `cps` near `n` without splitting a word: the last break at or before n that keeps
 * at least half, else the first after it within three, else n.
 */
function cutAt(cps: string[], n: number): number {
  const breaks = wordBreaks(cps.slice(0, n + 4).join(''));
  for (let b = n; b >= Math.ceil(n / 2); b--) if (breaks.has(b)) return b;
  for (let b = n + 1; b <= Math.min(cps.length, n + 3); b++) if (breaks.has(b)) return b;
  return n;
}

/** The first n code points or so, on one line, with an ellipsis when cut. A word is not cut in two
 *  where a break lies near enough. */
export function clip(text: string, n: number): string {
  // A long message is clipped on every step: read only as much of it as the clip can show. Cut
  // where no run of white space is split, so it joins up the same as in the whole text.
  const head = text.length > 4 * n + 64 ? text.slice(0, 4 * n + 64).replace(/\s+$/, '') : text;
  const s = oneLine(head);
  const cps = Array.from(s);
  if (cps.length > n) return cut(cps, n);
  return head === text ? s : clipWhole(text, n);
}

function cut(cps: string[], n: number): string {
  const at = cutAt(cps, n);
  return at >= cps.length ? cps.join('') : `${cps.slice(0, at).join('').trimEnd()}…`;
}

function clipWhole(text: string, n: number): string {
  const s = oneLine(text);
  return cpLen(s) <= n ? s : cut(Array.from(s), n);
}

/** 「好」 */
/** A quotation; one that holds a corner bracket itself takes the curly quotes. */
export const q = (s: string) => (/[「」]/.test(s) ? `“${s}”` : `「${s}」`);

/** 12 秒 · 3 分 5 秒 · 4 分钟 · 13 小时 26 分钟 · 2 天 4 小时 */
export function fmtDur(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s} 秒`;
  const m = Math.floor(s / 60);
  if (m < 60) return s % 60 ? `${m} 分 ${s % 60} 秒` : `${m} 分钟`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小时 ${m % 60} 分钟`;
  return `${Math.floor(h / 24)} 天 ${h % 24} 小时`;
}

const two = (n: number) => String(n).padStart(2, '0');

export const hhmm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;

/** 12 月 14 日 */
export const monthDay = (d: Date) => `${d.getMonth() + 1} 月 ${d.getDate()} 日`;

/** 星期一 */
export const weekday = (d: Date) => `星期${'日一二三四五六'[d.getDay()]}`;

/** The same time of day, `n` days on. */
export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}
