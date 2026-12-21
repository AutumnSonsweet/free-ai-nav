// Reads the user's message for facts the thinking can use, whatever kind of message it is: how
// long it is, what it is made of, its quotes, file names, marks and words. All of it is counted
// from the message itself; nothing here is made up.

import { COMMON } from './names.ts';
import { clip, isWide, utf8Len } from './text.ts';

interface Mark {
  ch: string;
  /** Its place in the message, counting characters from 1. */
  at: number;
}

export interface Facts {
  raw: string;
  /** The start of the message, where the kinds look for what is asked; all of it when short. */
  head: string;
  /** Code points. */
  n: number;
  bytes: number;
  /** The first characters, one code point each; all of them when the message is short. */
  chars: string[];
  last: string;
  han: number;
  latin: number;
  upper: number;
  digit: number;
  space: number;
  /** Punctuation marks of any kind. */
  punct: number;
  /** Those of them that are full-width. */
  wide: number;
  emoji: number;
  /** The first punctuation marks and where they are. */
  marks: Mark[];
  lines: number;
  quotes: string[];
  files: string[];
  /** Runs of Latin letters, as written. */
  latinWords: string[];
  numbers: string[];
  /** Characters that come up more than once, most frequent first; spaces and marks left out. */
  repeats: { ch: string; count: number }[];
  /** 今天、明天 … in the order they appear. */
  timeWords: string[];
  question: boolean;
  noPunct: boolean;
  only: string[];
  dont: string[];
  words: string[];
  /** Words that look like names: ones the segmenter does not know, and capitalised Latin ones. */
  names: string[];
  /** The word that stands out most. */
  topic: string;
}

/** How much of a message the kinds read to tell what is asked. */
const HEAD = 500;
/** How many characters are kept one by one. */
const CHARS = 64;
const PATH_RUN = /[\w\-./\\]+/g;
const FILE =
  /^[\w\-./\\]*[\w-]\.(?:md|txt|jsx?|tsx?|py|json|html|css|go|rs|java|c|cpp|h|ya?ml|toml|csv|pdf|docx?|xlsx?|png|jpe?g|sh)\b/i;
const TIME_WORD =
  /今天|明天|后天|昨天|前天|今晚|明晚|今早|明早|现在|刚才|周末|下周|上周|今年|明年|去年/g;

const IS_HAN = /\p{Script=Han}/u;
const IS_PUNCT = /[\p{P}~～]/u;
const IS_EMOJI = /\p{Extended_Pictographic}/u;

const STOP = new Set(
  '的 了 吗 呢 吧 啊 我 你 他 她 它 我们 你们 他们 是 在 有 和 与 或 就 都 也 还 很 好 太 又 再 才 刚 把 被 给 让 请 不 没 这 那 哪 谁 几 一个 这个 那个 这些 那些 什么 怎么 怎么样 如何 为什么 多少 可以 能 会 要 想 我想 不想 我家 帮 帮我 一下 看看 觉得 知道 没有 不是 就是 还是 但是 因为 所以 如果 只 别 不要 最近 之后 之前 以后 以前 我有 问问 不错 段话 这段 一段 the a an is are to of and or in on for me my you your please what how why i need some'.split(
    ' ',
  ),
);
/** 昨天、一台、3个、第二: words that say when, how many or which, not what. */
const WHEN_OR_COUNT = new RegExp(
  `^(?:${TIME_WORD.source}|第?[一二两三四五六七八九十几半\\d]+\\p{Script=Han}?)$`,
  'u',
);
/** Characters that stand alone as words; a run holding one of them is not a name cut in pieces. */
const PLAIN = new Set('去来到说做看吃喝买卖用找问写读听走跑开关学玩发交搬住等个些点新旧大小多少一');

/** 我家猫、我的车: what stands after these is the thing spoken of, though one character long. */
const OWNER = new Set(['的', '我家', '你家', '他家', '她家', '我们', '咱家']);

/**
 * Up to four words that say what the message is about: what somebody is said to own first, then
 * the longest, earlier first among equals. Two or three single characters in a row that the
 * segmenter knows no word for are taken as one, and as a name: 周/杰/伦.
 */
/** Characters that end a common noun rather than a given name. */
const THING = /[剧价钱车家店区路市省国们子头面上下里中外后前费税票卡]/;
/** Capitalised words that start an English sentence or name a language, not who the sentence is about. */
const NOT_NAME =
  /^(?:Can|Could|Would|Will|Should|Is|Are|Was|Do|Does|Did|What|Why|How|When|Where|Who|Which|Please|The|This|That|My|Your|Our|Hello|Hey|Thanks|French|English|Chinese|Japanese|German|Spanish|Korean)$/;

function topicWords(raw: string): { words: string[]; names: string[] } {
  const owned = new Set<string>();
  const out = new Set<string>();
  const names = new Set<string>();
  if (typeof Intl === 'undefined' || !Intl.Segmenter) return { words: [], names: [] };
  let run: string[] = [];
  let before = '';
  const flush = () => {
    const plain = run.some((ch) => PLAIN.has(ch));
    // A run is a name only when it starts with a family name: 周杰伦 is, 变差 and 薪资 are not.
    const name = run.length >= 2 && run.length <= 3 && !plain && COMMON.includes(run[0] as string);
    // 韩剧、金价: two characters whose second says what kind of thing it is.
    if (name && !(run.length === 2 && THING.test(run[1] as string))) names.add(run.join(''));
    else if (run.length === 1 && !plain && OWNER.has(before)) owned.add(run[0] as string);
    run = [];
  };
  let last = '';
  for (const s of new Intl.Segmenter('zh', { granularity: 'word' }).segment(raw)) {
    const w = s.segment;
    const single = s.isWordLike && IS_HAN.test(w) && Array.from(w).length === 1;
    if (single && !STOP.has(w)) {
      if (!run.length) before = last;
      run.push(w);
      last = w;
      continue;
    }
    flush();
    last = w;
    if (!s.isWordLike || STOP.has(w.toLowerCase()) || WHEN_OR_COUNT.test(w)) continue;
    if (Array.from(w).length < 2) continue;
    out.add(w);
    if (/^[A-Z][a-z]{2,}$/.test(w) && !NOT_NAME.test(w)) names.add(w);
  }
  flush();
  for (const n of names) out.add(n);
  const byLength = [...out].sort((x, y) => Array.from(y).length - Array.from(x).length);
  return { words: [...owned, ...byLength].slice(0, 4), names: [...names] };
}

const QUOTE_PAIRS: Record<string, string> = {
  '「': '」',
  '『': '』',
  '“': '”',
  '‘': '’',
  '"': '"',
  '`': '`',
};

/**
 * Quoted text, each from an opening mark to the first closing one on the same line, leftmost
 * first, as /「([^」\n]+)」|…/g finds them. Done by hand to stay linear: that regex rescans the
 * line from every opening mark that is never closed.
 */
function quotesIn(raw: string): string[] {
  const out: string[] = [];
  for (const line of raw.split('\n')) {
    /** Where each closing mark next appears, from where it was last looked for. */
    const next = new Map<string, number>();
    for (let i = 0; i < line.length; i++) {
      const close = QUOTE_PAIRS[line[i] as string];
      if (!close) continue;
      let end = next.get(close) ?? -2;
      if (end !== -1 && end <= i) {
        end = line.indexOf(close, i + 1);
        next.set(close, end);
      }
      if (end > i + 1) {
        out.push(line.slice(i + 1, end));
        i = end;
      }
    }
  }
  return out;
}

/** One pass over the characters: what the message is made of. */
function census(raw: string) {
  const c = { n: 0, han: 0, latin: 0, upper: 0, digit: 0, space: 0, punct: 0, wide: 0, emoji: 0 };
  const chars: string[] = [];
  const marks: Mark[] = [];
  const seen = new Map<string, number>();
  let last = '';
  for (const ch of raw) {
    c.n++;
    last = ch;
    if (chars.length < CHARS) chars.push(ch);
    const code = ch.charCodeAt(0);
    if (code < 0x80) {
      if (code >= 0x30 && code <= 0x39) c.digit++;
      else if ((code | 0x20) >= 0x61 && (code | 0x20) <= 0x7a) {
        c.latin++;
        if (code < 0x61) c.upper++;
      } else if (code === 0x20 || (code >= 0x09 && code <= 0x0d)) c.space++;
      else if (IS_PUNCT.test(ch)) {
        c.punct++;
        if (marks.length < 16) marks.push({ ch, at: c.n });
      }
    } else if (IS_HAN.test(ch)) c.han++;
    else if (IS_PUNCT.test(ch)) {
      c.punct++;
      if (isWide(ch)) c.wide++;
      if (marks.length < 16) marks.push({ ch, at: c.n });
    } else if (IS_EMOJI.test(ch)) c.emoji++;
    else if (/\s/.test(ch)) c.space++;
    if (code >= 0x80 ? !IS_PUNCT.test(ch) && !/\s/.test(ch) : /[A-Za-z0-9]/.test(ch))
      seen.set(ch, (seen.get(ch) ?? 0) + 1);
  }
  const repeats = [...seen]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([ch, count]) => ({ ch, count }));
  return { ...c, chars, marks, last, repeats };
}

export function analyze(text: string): Facts {
  const raw = text.replace(/\r\n?/g, '\n').trim();
  const quotes = quotesIn(raw);
  // A file name is a run of path characters up to its last extension. Taking the runs first keeps
  // this linear; one regex over the whole text backtracks for seconds on a long word.
  const files = [...raw.matchAll(PATH_RUN)].flatMap((m) => m[0].match(FILE) ?? []);
  const c = census(raw);
  const head = raw.length <= HEAD ? raw : raw.slice(0, HEAD);
  const { words, names } = topicWords(head);
  return {
    raw,
    head,
    n: c.n,
    bytes: utf8Len(raw),
    chars: c.chars,
    last: c.last,
    han: c.han,
    latin: c.latin,
    upper: c.upper,
    digit: c.digit,
    space: c.space,
    punct: c.punct,
    wide: c.wide,
    emoji: c.emoji,
    marks: c.marks,
    lines: raw ? raw.split('\n').length : 0,
    quotes,
    files,
    latinWords: (head.match(/[A-Za-z]+/g) ?? []).slice(0, 8),
    numbers: (head.match(/\d+(?:\.\d+)?/g) ?? []).slice(0, 8),
    repeats: c.repeats,
    timeWords: [...new Set(head.match(TIME_WORD) ?? [])],
    question: /[？?؟⸮]\s*$/.test(raw) || /^¿/.test(raw) || /(吗|呢|么)[\s。.]*$/.test(raw),
    noPunct: /(别|不要|不用|不加|无需|不能|不许)(加|带|用|有)?(任何)?标点/.test(head),
    only: [...head.matchAll(/(只|仅|只要|只需)([^，。,.!！?？\n]{1,14})/g)].map((m) => m[0]),
    dont: [
      ...head.matchAll(
        /((?<![特区分级性类辨鉴识个])别(?![人的墅名称处致])|不要|不用|不许|禁止|无需|勿)([^，。,.!！?？\n]{1,14})/g,
      ),
    ].map((m) => m[0]),
    words,
    names,
    topic: quotes[0] || files[0] || words[0] || clip(raw, 6),
  };
}
