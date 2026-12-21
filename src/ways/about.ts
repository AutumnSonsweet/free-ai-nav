// Whether something known is about the very thing asked, and not only about its kind: 哈欠 is of the
// body, and how much of the body is water is still no answer to why one yawns.

import { wordsIn } from '../engine/segment.ts';
import type { Note, NoteOf, Pack } from '../topics/note.ts';
import type { Reading } from './read.ts';
import { trouble } from './wants.ts';
import { TECHNICAL } from './words.ts';

/** Wants whose words are no subject: nothing is known of them, only what to do about them. */
const NO_SUBJECT = /^(?:greet|noise|do|edit|code|calc|write)$/;

/** What the message is about, and nothing else it happens to mention. */
export function focus(r: Reading): string {
  if (NO_SUBJECT.test(r.want)) return '';
  const said = {
    pick: [r.form],
    versus: [r.a, r.b, r.subj],
    tell: [r.noun],
    how: [r.act || r.it],
    should: [r.act],
  } as Partial<Record<Reading['want'], string[]>>;
  return (said[r.want] ?? [r.subj || r.it || r.noun]).join(' ').replace(/[「」]/g, '');
}

/** The topics that a word of a program can belong to. */
const MACHINES = /^(?:ai|computer|phone|numbers|words)$/;

/** The topics a message is about, or that have the answer, the one its subject belongs to first. */
export function topicsOf(r: Reading, packs: readonly Pack[]): Pack[] {
  const of = focus(r);
  const ask = r.zh || r.ask;
  const answers = (p: Pack) =>
    p.theme.test(ask) && p.notes.some((n) => n.as === 'fact' && tells(n, of, r));
  const tech = TECHNICAL.test(ask);
  return packs
    .filter(
      (p) =>
        of &&
        (!tech || MACHINES.test(p.name)) &&
        (p.theme.test(of) || answers(p)) &&
        !p.not?.test(ask),
    )
    .sort((x, y) => Number(y.theme.test(r.noun)) - Number(x.theme.test(r.noun)))
    .slice(0, 3);
}

const bare = (on: RegExp) => on.source.replace(/\(\?<?[!=][^)]*\)/g, '');

/** How many words a note hangs on. */
const width = (n: { on: RegExp }) => bare(n.on).split('|').length;

/** The first of the words a note hangs on, for when the note is come upon without it. */
export const headword = (on: RegExp) =>
  bare(on)
    .replace(/^\(\?:/, '')
    .split(/[|.?*+()[\]\\^$]/)
    .find((x) => /^\p{Script=Han}{1,6}$/u.test(x)) ?? '';

/** An answer in short, where the short one still says what it is about. */
export const brief = (n: NoteOf<'fact'>) => (n.gist && n.on.test(n.gist) ? n.gist : n.say);

const texts = new WeakMap<Note, string>();
/** All that a note says; of an answer, only the short one. A note does not change: once is enough. */
export function textOf(n: Note): string {
  const known = texts.get(n);
  if (known !== undefined) return known;
  const text = wholeText(n);
  texts.set(n, text);
  return text;
}

const wholeText = (n: Note): string =>
  Object.entries(n.as === 'fact' ? { say: brief(n) } : n)
    .filter(([key]) => !/^(?:as|mood|leaves|look|sort|want|code|kin|word|title)$/.test(key))
    .map(([, v]) => (typeof v === 'string' ? v : Array.isArray(v) ? v.join(' ') : ''))
    .join(' ');

const seams = new Map<string, Set<number>>();
/** Whether what matched stands in the text as a word, and is not cut out of one. */
function whole(said: string, at: number, word: string): boolean {
  let ends = seams.get(said);
  if (!ends) {
    if (seams.size > 40) seams.clear();
    ends = new Set(wordsIn(said).map((x) => x.index)).add(said.length);
    seams.set(said, ends);
  }
  return ends.has(at) && ends.has(at + word.length);
}

/** Whether what matched is the front of a longer word, and that word another thing: 充电 in 充电站. */
const cutShort = (said: string, at: number, word: string) =>
  /^[站店馆厂机员器]/.test(said.slice(at + word.length));

/** Words of a question that say nothing of what it is about. */
const FRAME =
  /为什么|形成|产生|出现|发生|原因|原理|怎么样?|什么|是不是|要不要|有没有|能不能|可不可以|应该|该不该|多少|哪[里个些种]|一[个下点]|[这那]么|自己|还是|或者|觉得|可以|[的了吗呢吧啊是会能有要该不没很都这那怎样为何哪多几个我你他她它和跟与在把被让给到上下里好还最就也才再去来人对比从用想叫更算做总\s，。？！?!、「」]/g;
const content = (s: string) => s.replace(FRAME, ' ').trim();

const terms = (s: string) =>
  content(s)
    .split(' ')
    .flatMap((x) => wordsIn(x).map((y) => y.segment))
    .filter(Boolean);

/** Whether a text names one of the things in a list. */
export const near = (text: string, list: string) => terms(list).some((w) => text.includes(w));

/** What is to be known of it: how far, why it is bent. */
function asked(r: Reading, of: string): string {
  if (r.want === 'pick') return r.form;
  if (r.want === 'fact') return r.mark;
  if (r.want === 'why' || r.want === 'is') return r.pred || of;
  return r.act || r.zh || r.ask;
}

/** Questions after how something is. The others ask what to do, and a true thing is no help there. */
const CURIOUS = /^(?:why|what|is|fact)$/;

const shares = (a: string, b: string) => {
  const of = [...content(b).replace(/ /g, '')];
  return !of.length || of.some((c) => a.includes(c));
};

/** 先扔再装、别空腹吃: what to do, which is no reason for anything. */
const ADVICE =
  /^(?:先|别|不要|把|从.{1,6}开始|多|少|试|找|用|按|去)(?!是)|^早晚|^每[天次]|^隔|就早点|多(?:喝|吃|走|去|在)\S/;

/** Whether an answer says what was asked of the thing, and not something else about it. */
function settles(n: NoteOf<'fact'>, hit: string, r: Reading): boolean {
  const said = `${hit} ${n.say} ${n.gist ?? ''}`;
  // How much and how long are answered with a number, and what it costs with a price.
  if (r.want === 'fact' && /多少钱|什么价|几块钱/.test(r.zh || r.ask))
    return /[块元钱价万毛]/.test(said);
  // 多少颗牙 is answered in 颗, and not with how often to brush them.
  const unit = (r.zh || r.ask).match(/(?:多少|几)([颗根块只条岁层度斤张座])/)?.[1];
  if (r.want === 'fact' && unit && !said.includes(unit)) return false;
  if (r.want === 'fact' && /^(?:多|几)/.test(r.mark))
    return /[\d一二三四五六七八九十百千万亿两半]/.test(said);
  // 为什么下雨前蚂蚁会搬家 does not ask how to pack.
  if (/^(?:why|is|fact)$/.test(r.want) && !r.grave && !n.want && ADVICE.test(n.say)) return false;
  // 空调坏了，房东让我自己修，合理吗: where it is not clear what is asked of the thing, most of the
  // words have to be its own.
  if ((r.want === 'is' || r.want === 'why') && !r.pred && !n.want)
    return terms((r.zh || r.ask).replace(hit, ' ')).join('').length <= 2 * hit.length + 2;
  if (r.want === 'is' || r.want === 'why') return shares(said, r.pred);
  return (
    r.want !== 'versus' ||
    Boolean(n.want?.includes('versus')) ||
    (shares(said, r.a) && shares(said, r.b)) ||
    (n.on.test(r.a) && n.on.test(r.b))
  );
}

/** Notes that say something of a thing of their own. */
const OTHER = /^(?:image|myth|term|run|split|cases)$/;

/**
 * Whether a note is about what is asked, and not only about something the question names: of cats
 * that purr, what is said has to be of purring too. `of` is what the question is about.
 */
export function tells(n: Note, of: string, r: Reading): boolean {
  const ask = r.zh || r.ask;
  const m = of.match(n.on);
  if (n.as === 'fact') {
    const at = m ?? ask.match(n.on);
    const hit = at?.[0];
    if (!at || !hit) return false;
    // Where bicycles are charged is a 充电站, and that has nothing to do with the phone.
    if (hit.length === 2 && !r.grave && cutShort(at.input as string, at.index as number, hit))
      return false;
    // 太阳.*发光 takes in both the thing and what is asked of it.
    const both = n.on.source.includes('.*');
    // An answer may hang on what is asked, or on the trouble, where that is all there is to it.
    const why = r.grave ? ask : r.pred;
    if (!m && !both && !(why.includes(hit) && !terms(why.replace(hit, ' ')).length)) {
      if (!r.grave && ![...hit].some((c) => of.includes(c))) return false;
    }
    // 鸡 is in 盐焗鸡的行业痛点, and what is known of hens has nothing to do with it.
    const rest = terms(asked(r, of).replace(hit, ' ')).join('');
    if (/^(?:what|how|should)$/.test(r.want) && !both && rest.length > 2 * content(hit).length)
      return false;
    return (
      settles(n, hit, r) &&
      (both || width(n) <= 4 || textOf(n).includes(hit) || Boolean(n.want) || r.grave)
    );
  }
  const hit = m?.[0];
  if (!hit || (n.as === 'more' && !CURIOUS.test(r.want))) return false;
  if (hit.length < 3 && !whole(of, m.index as number, hit)) return false;
  // What is true of it has to name it; what the question wants to know of it, any of them.
  if (n.as === 'more' && !textOf(n).includes(hit)) return false;
  // One of many words it hangs on is not enough for what speaks of some other thing.
  if (OTHER.test(n.as) && width(n) > 2 && ![...content(hit)].some((c) => textOf(n).includes(c)))
    return false;
  const rest = terms(asked(r, of).replace(hit, ' '));
  const own = content(hit).length;
  return (
    rest.join('').length < (r.pred || r.want === 'fact' ? 1 : own) ||
    rest.some((w) => textOf(n).includes(w))
  );
}

/** Whether a note takes up a word of what has just been said of it. */
export const follows = (n: Note, said: string) =>
  n.as === 'but' && width(n) <= 2 && n.on.test(said);

/** The notes that hang on the fewest words: what is true of cats before what is true of animals. */
export function closest<N extends { on: RegExp }>(notes: N[]): N[] {
  const least = Math.min(...notes.map(width));
  return notes.filter((n) => width(n) <= least * 2);
}

/** When something is wrong, only what helps with just that. */
export const kindly = (n: Note, r: Reading) =>
  n.mood
    ? n.mood === r.mood
    : !r.grave || (n.as === 'fact' && trouble((r.zh || r.ask).match(n.on)?.[0] ?? ''));

/** Words too common to lead anywhere. */
const PLAIN =
  /^(?:人|手|天|年|字|数|个|最|以后|以前|后来|自己|第一|用|看|写|问|说|想|做|走|吃|大家|时候|问题|回答|一个|用户|资料|时间)$/;

/**
 * The word of `said` by which a note can be come to, once the question has been left. The note says
 * the word too, unless `loose`, when it is enough that it is of the same thing.
 */
export function link(n: Note, said: string, loose = false): string {
  if (/\{\w+\}/.test(textOf(n)) || n.mood) return '';
  const m = said.match(n.on);
  const word = m?.[0] ?? '';
  return word &&
    word.length <= 6 &&
    !word.includes('的') &&
    !PLAIN.test(word) &&
    (loose || textOf(n).includes(word)) &&
    whole(said, m?.index as number, word)
    ? word
    : '';
}
