// A finished sentence taken to pieces, for looking at it word by word.
import { namesIn } from '../engine/names.ts';
import { wordsIn } from '../engine/segment.ts';
import { cpLen } from '../engine/text.ts';
import { joins } from './gate.ts';
import { is, type Kit, type Part, type Step } from './kit.ts';
import type { Reading } from './read.ts';
import { ill } from './suits.ts';
import { small, takes } from './topic.ts';
import { leastOf } from './voices.ts';
import { EMPTY, POINTING } from './words.ts';

export interface Parts {
  /** Characters that are said aloud. */
  n: number;
  /** Words that carry something, in order. */
  words: string[];
  /** What stands between the marks. */
  clauses: string[];
  first: string;
  last: string;
  commas: number;
  /** The character that comes most, and how often. */
  top: [string, number];
  /** Lines it takes on a phone, and how many characters are left on the last one. */
  lines: number;
  rest: number;
}

/** Words that only say what is to be done, and how much of it: nothing to look at in a message. */
const ASKING =
  /^(?:[说改写做弄变翻]得|[改说写换变翻]成|[写做起要来发想][个份段篇条首句封]|帮忙?|帮我|麻烦|谢谢|生成|这[句段篇条份]话?|[一二两三四五六七八九十百几\d]+[个份段篇条首句封种]|问题|题目|标题|意思|使用|了解|介绍|解释|说明|提供|列出|分析)$/;
/** 问题, 帮: words that only stand in for something, or that any message is asked with. */
const HOLLOW = /^(?:问题|题目|事情|东西|到底|方面|情况|内容|这件事|帮|请|给|一下|麻烦)$/;

const ROW = 18;

function parts(t: string): Parts {
  // Nobody's name is looked at word by word.
  const names = namesIn(t);
  const free = names.reduce((s, name) => s.replaceAll(name, '、'), t);
  const said = wordsIn(free)
    .filter((x) => x.isWordLike)
    .map((x) => x.segment);
  const all = [...t].filter((c) => !/[\p{P}\p{S}\s]/u.test(c));
  const count = new Map<string, number>();
  for (const c of all) count.set(c, (count.get(c) ?? 0) + 1);
  const clauses = t
    .split(/[，。；：？！、,!?\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
  const long = [...t].length;
  return {
    n: all.length,
    words: [
      ...new Set(
        said.filter(
          (w) =>
            w.length > 1 &&
            w.length < 7 &&
            !EMPTY.test(w) &&
            !HOLLOW.test(w) &&
            !joins(w) &&
            !small(w) &&
            !/.[得的了着过在于及给]$/.test(w) &&
            !/^[我你您他要不有是]/.test(w) &&
            !POINTING.test(w),
        ),
      ),
    ],
    clauses,
    first: said[0] ?? t,
    last: said.at(-1) ?? t,
    commas: (t.match(/[，,、；]/g) ?? []).length,
    top: [...count].sort((a, b) => b[1] - a[1])[0] ?? ['', 0],
    lines: Math.ceil(long / ROW),
    rest: long % ROW || ROW,
  };
}

/** 智能手表 is one word to whoever wrote it, though it is cut in two: names side by side are put together. */
function joined(words: string[], t: string): string[] {
  const out: string[] = [];
  for (const w of words) {
    const last = out.at(-1);
    const both = `${last}${w}`;
    if (last && [...both].length < 7 && t.includes(both) && !takes(last) && !takes(w))
      out[out.length - 1] = both;
    else out.push(w);
  }
  return out;
}

/** The clause of `t` with `w` left out, where something that can stand is left. */
export function without(t: string, w: string): string | undefined {
  for (const c of t.split(/[，。；：]/)) {
    const after = c.slice(c.indexOf(w) + w.length);
    if (c.includes(w) && c.length > w.length + 2 && !/^[了的着过]/.test(after))
      return c.replace(w, '');
  }
  return undefined;
}

/** What can be said of a sentence, one thing at a time, each once; `w` is a word of it. */
export type Look<T> = (p: Parts, w: string, t: string) => T | undefined;

/**
 * Looks a text over: each way of looking at it has one turn. `key` says what is looked at: the
 * sentence it has written, the message itself, or the shape the answer is to have. `most` is how
 * many such looks are enough. `strict` weighs only words as words: no phrase, and in a sentence of
 * its own, none of the words he wrote.
 */
export const looking = <T>(
  k: Kit,
  looks: readonly Look<T>[],
  put: (said: T) => Omit<Step, 'from'>,
  key: 'draft' | 'ask' | 'shape' | 'given' = 'draft',
  most = looks.length,
  strict = false,
) => {
  let had = 0;
  return (t: string): Step | undefined => {
    const p = parts(t);
    if (/^(?:ask|shape)$/.test(key) && p.words.some((w) => !ASKING.test(w)))
      p.words = p.words.filter((w) => !ASKING.test(w));
    p.words = joined(p.words, t);
    // What it is about is one thing: 木地板起泡 is looked at whole, and never as 木.
    // Looked at strictly, a phrase is no word: 一元二次方程的练习题 is weighed by its words.
    const word = k.word();
    const about = strict && (/的/.test(word) || cpLen(word) > 6) ? '' : word;
    if (about && t.includes(about)) {
      p.words = [about, ...p.words.filter((w) => !about.includes(w) && !w.includes(about))];
      if (t.startsWith(about)) p.first = about;
      if (t.endsWith(about)) p.last = about;
    }
    // Of what it wrote itself, it weighs the words it chose: his are his, and nobody chose a topic.
    const own = strict && key === 'draft';
    if (own) p.words = p.words.filter((w) => cpLen(w) > 1 && k.kinOf(w) === 'any');
    // 开头就是「每」: one letter at either end is no word to weigh.
    if (strict) for (const end of ['first', 'last'] as const) if (cpLen(p[end]) < 2) p[end] = '';
    // Nothing but marks: there is no word of it to be looked at.
    if (!p.clauses.length || had >= most) return undefined;
    // Where too few steps have named what was asked, what is said of it is said of those words.
    if (k.behind()) {
      const of = (xs: string[]) => (xs.some((x) => k.names(x)) ? xs.filter((x) => k.names(x)) : xs);
      if (!own) p.words = about && t.includes(about) ? [about] : of(p.words);
      p.clauses = of(p.clauses);
    }
    /** What does not name it, put back when something is found that does. */
    const other: { look: Look<T>; step: Step }[] = [];
    let found: Step | undefined;
    while (!found && !(other.length && (!k.behind() || k.stale(key, looks)))) {
      const look = k.fresh(key, looks);
      if (!look) break;
      const w = p.words.length ? k.one(`word ${t}`, p.words) : strict ? '' : p.first;
      const said = look(p, w, t);
      // A look at a word, where there is none to look at.
      if (!said || JSON.stringify(said).includes('「」')) continue;
      const step: Step = {
        ...put(said),
        from: key === 'draft' ? `写好的「${p.clauses[0]}」` : `原话里的「${w}」`,
        kin: key === 'shape' ? undefined : key === 'given' ? 'ask' : key,
      };
      if (!k.fits(step)) continue;
      if (k.behind() && !k.names(step)) other.push({ look, step });
      else found = step;
    }
    found ??= other.shift()?.step;
    for (const x of other) k.back(key, looks, x.look);
    if (found) had++;
    return found && { ...found, flat: k.due() };
  };
};

/** The least that can be said back, for when nothing is known of it: about the thing, and never wrong. */
export function least(r: Reading): string {
  if (r.grave || (r.mood === 'bad' && is(r, 'tell'))) return '先歇一会儿，想说的时候再说，我在这里';
  if (r.mood === 'good') return '恭喜，今天可以好好高兴一下';
  if (/\d/.test(r.ask) && is(r, 'fact', 'calc')) return '先把数字抄下来，再一步一步算';
  const short = (s: string) => (s && [...s].length < 11 ? s : '');
  const act = short(r.act);
  const claim = short(r.claim);
  const about = r.want === 'why' ? claim && `${claim}，` : is(r, 'what', 'fact') ? short(r.S) : '';
  const of = r.topic && [...r.topic].length < 13 ? r.topic : '';
  if (ill(r) && !/^(?:write|edit|code)$/.test(r.want)) return `${r.topic}的事，以医生当面说的为准`;
  const said: Partial<Record<Reading['want'], string>> = {
    tell: of ? `${of}的事我知道了，想接着说的话，我听着` : '知道了，要是想接着说，我听着',
    pick: `${/的$/.test(r.form) ? '' : r.form}先选最顺手的那个，不合适再换`,
    versus: `先选${r.a}，不合适再换${r.b}`,
    should: act ? `要不要${act}，睡一觉起来再定也不迟` : '可以先试一次，试完再决定',
    how:
      r.form === 'trouble'
        ? `${of && `${of}的事，`}先把眼前的处理好，原因过后再找`
        : `${act && act !== '做这件事' ? `${act}，` : of && `${of}的事，`}先从最容易的一步做起`,
    is:
      leastOf(r) ??
      `${claim && claim !== '这件事' ? `说${claim}` : of ? `${of}，说是` : '说是'}的人不少，说不是的也有`,
    do: of && `${of}的事，先做一版看看，不合适再改`,
    edit: '先把意思译对，字眼再慢慢挑',
  };
  return said[r.want] || `${about}常见的说法有几种，先记最短的那种`;
}

/** Writes down the least it can say, once; from then on, each time it is asked, looks that over. */
export function drafting(
  r: Reading,
  k: Kit,
  put: (plain: string) => Omit<Step, 'from'>,
  look: (plain: string) => Step | undefined,
): () => Step | undefined {
  let plain = '';
  return () => {
    if (plain) return look(plain);
    plain = k.held() || least(r);
    return { ...put(plain), from: '前面得到的结果', kin: 'draft' };
  };
}

/** What is left of the time goes to the sentence the work comes down to. */
export function* overlook(k: Kit, first: Omit<Step, 'from'>, next: () => Step | undefined): Part {
  if (k.stays()) yield { ...first, from: '前面得到的结果', kin: 'draft', flat: true };
  while (k.stays()) {
    const s = next();
    if (!s) return;
    yield s;
  }
}
