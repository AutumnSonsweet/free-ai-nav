// Reads a message once, for all five ways of thinking. What kind it is, what it is about and what it
// asks for is the engine's to say; here the sentence is taken apart, into pieces that can be put
// into another sentence without breaking it.
import { analyze, type Facts } from '../engine/analyze.ts';
import { type Compare, readCompare, readSum, type Sum } from '../engine/arith.ts';
import { kindOf } from '../engine/kinds/index.ts';
import { namesIn } from '../engine/names.ts';
import { readingOf } from '../engine/reading.ts';
import { wordsIn } from '../engine/segment.ts';
import { cpLen, spaced } from '../engine/text.ts';
import { inEnglish } from './english.ts';
import { onSeams, through, verbatim } from './gate.ts';
import { doing, small, topicOf, vague } from './topic.ts';
import {
  amount,
  GOOD,
  GRAVE,
  matter,
  type Part,
  partOf,
  SENDS,
  trouble,
  written,
} from './wants.ts';
import {
  CLEAN,
  cut,
  DOING,
  EMPTY,
  lastNoun,
  negate,
  POINTING,
  sortOf,
  TECHNICAL,
  tidy,
} from './words.ts';
import type { Op } from './work/file.ts';
import { type Work, workFor } from './work/index.ts';
import { tongueOf } from './work/tongues.ts';

export type Want =
  | 'why'
  | 'what'
  | 'how'
  | 'fact'
  | 'is'
  | 'should'
  | 'versus'
  | 'pick'
  | 'edit'
  | 'write'
  | 'code'
  | 'calc'
  | 'greet'
  | 'tell'
  | 'do'
  | 'noise';

/** What a thing is, as far as its name shows. */
export type Sort =
  | 'person'
  | 'animal'
  | 'plant'
  | 'sky'
  | 'weather'
  | 'land'
  | 'food'
  | 'made'
  | 'soft'
  | 'place'
  | 'idea'
  | 'act'
  | 'folk'
  | 'other';

/** 介绍一下大模型 asks about 大模型. */
const TELL_ME =
  /^(?:请|给我|帮我|跟我|为我|你)*(?:(?:介绍|解释|说明|科普|分析|讲解|了解|讲|说|谈)(?:一下|下)|讲讲|说说|谈谈|讲一讲|说一说|谈一谈|介绍|解释|简述|概述|阐述|论述|试述|浅谈|浅析|(?:列举|列出|罗列)(?:出|一下)?\s*(?:一些|几[个种条类])?)(?=.{2})/;

/** 你能不能帮我……吗: a request, put as a question of whether it can be done. */
const POLITE =
  /^(?:你好[，,\s]*)?(?:请问)?(?:你|您)?(?:能不能|可不可以|可以|能否|可否|能)(?:请你|麻烦你)?((?:帮|给|替|为)我.{2,}?)[吗嘛呢]?[？?。！!\s]*$/;

/** Wants that are for something to be made, not for an answer. */
export const MAKING = /^(?:write|edit|code|do)$/;

export interface Reading {
  f: Facts;
  want: Want;
  /** The sentence that asks, without its closing mark. */
  ask: string;
  /** The same, safe to stand after 用户问. */
  asked: string;
  /** The same in Chinese, when it was asked in English. */
  zh: string;
  /** Words of the message that are about something, to tell what a step is about. */
  words: string[];
  /** Sentences around it, when the message is long. */
  around: number;
  en: boolean;
  /** 9 个字, or 38 个字符 where the message is not all Chinese. */
  size: string;
  hasMark: boolean;
  /** 为什么、怎么、要不要: the words that make it a question. */
  mark: string;
  /** What it is about, as a noun phrase: 井盖、学好英语、失眠. 这件事 where none could be cut out. */
  it: string;
  /** The subject: who or what does it, or else what it is about. */
  S: string;
  /** What it is about in a few words, cut out of the sentence however it is put; may be empty. */
  topic: string;
  /** The single word that stands out most, for a search. */
  noun: string;
  sort: Sort;
  /** What the question takes for granted, or what is asked to be so: 井盖是圆的. */
  claim: string;
  subj: string;
  pred: string;
  /** The predicate turned round: 不是圆的. Empty where that cannot be done safely. */
  neg: string;
  /** The act asked about: 换工作、跟老板请假. */
  act: string;
  /** Two things to choose between, and what they are weighed on: 提神. */
  a: string;
  b: string;
  by: string;
  /** What is to be picked, written or looked up: 键盘、诗、number. */
  form: string;
  /** Conditions, word for word: 300 块以内、只改这一处. */
  conds: string[];
  /** An edit: what becomes what, where, and the text given. */
  from: string;
  to: string;
  file: string;
  text: string;
  op: Op | '';
  /** What can really be done about it: worked out, written, changed, put another way. */
  work?: Work;
  sum?: Sum;
  compare?: Compare;
  mood: 'good' | 'bad' | 'plain';
  /** Something is wrong with somebody: nothing is made light of. */
  grave: boolean;
}

/** What a message with nothing to read in it is made of. */
function noiseIn(f: Facts): string {
  const s = f.raw.replace(/\s+/g, '');
  if (/^([哈呵嘿嘻啊呜嗯哦噢])\1+[~～!！。.]*$/u.test(s) || /^(?:ha|he|lo)+l?$/i.test(s))
    return 'laugh';
  if (!f.han && !f.latin && !f.digit) return f.emoji ? 'emoji' : 'marks';
  if (f.n === 1) return 'char';
  if (/^\d+$/.test(s)) return 'digits';
  return /^(.{1,2})\1{1,}$/u.test(s) ? 'again' : 'keys';
}

/** Vowels where English would have them, or a common short word. */
function looksEnglish(s: string): boolean {
  const words = s.toLowerCase().match(/[a-z]+/g) ?? [];
  if (
    /^(?:test|hello|thanks?|please|help|why|yes|okay|continue|python|java|react)$/.test(
      s.toLowerCase(),
    )
  )
    return true;
  return (
    words.length > 1 &&
    words.filter((w) => /[aeiouy]/.test(w) && !/[^aeiouy]{5,}/.test(w)).length >= words.length * 0.8
  );
}

const ASKS =
  /[？?]|怎么|怎样|如何|为什么|为何|什么|啥|哪|谁|多少|几|吗$|是否|能否|还是|要不要|该不该|推荐|帮我|给我|替我|请|写|列|翻译|分析|解释|介绍/;

/** The sentence of a long message that asks for something, and how many others there are. */
function asking(f: Facts): { ask: string; around: number } {
  const parts = f.raw
    .slice(0, 2000)
    .split(/(?<=[？?])|[。！!\n；;]+/)
    .map((x) => x.trim())
    .filter((x) => cpLen(x) > 1);
  const around = Math.max(0, parts.length - 1);
  if (f.n <= 40 || parts.length < 2) return { ask: f.raw.split('\n')[0] as string, around };
  return { ask: parts.find((x) => ASKS.test(x)) ?? (parts[0] as string), around };
}

const WHEN =
  /^(?:今天|明天|后天|昨天|现在|以后|晚上|早上|中午|下午|半夜|周末|平时|最近|.{0,10}(?:的时候|以后|之前|之后))$/;

const sizeOf = (f: Facts) =>
  f.han === f.n - f.punct - f.space && f.han > 0 ? `${f.han} 个字` : `${f.n} 个字符`;

/** Forms that are labels of ours and not words of the message. */
const LABEL =
  /^(?:act|trouble|term|title|place|time|number|person|thing|class|differ|swap|add|drop|fix|reword|translate|sum|compare|solve|hello|bye|thanks|self|ok|exists|rate)$/;

/** Where nothing could be cut out: what the whole of it may be called. */
const WHOLE: Partial<Record<Want, string>> = {
  why: '这个问题',
  what: '这个题目',
  fact: '这个问题',
  is: '这个问题',
  tell: '这句话',
  edit: '这段话',
};

/** A sign of mathematics or a Greek letter, which is a thing to be asked about by itself. */
const SIGN = /[∑∏∫∮√∞≈≠≡≤≥±×÷∂∇∈∉⊂∪∩→⇒⇔∀∃α-ωΑ-Ω]/u;

/** 机会成本, 幂等性: what is only thought, by how its name ends. */
const NOTION =
  /(?:[论学性率制法化度观]|成本|效应|原理|定理|定律|主义|法则|原则|概念|模式|精神|文化|思维|现象|规律|理念|关系|悖论|假设|指数|周期)$/;
/** 是什么意思, 什么叫: a word is asked about, whatever it is the name of. */
const WORD = /什么意思|啥意思|什么叫|何谓|含义|概念|定义|指的?是?什么/;

export function read(raw: string, now: Date): Reading {
  const f = analyze(raw);
  const { ask: whole, around } = asking(f);
  // 我也不知道该怎么办，是 A 还是 B: what follows says more.
  const s = (tidy(whole) || whole.trim()).replace(
    /^.{0,6}不知道(?:该|要|应该)?怎么[办做](?:才好)?[，,]\s*(?=.{2})/,
    '',
  );
  const inZh = f.han === 0 && looksEnglish(f.raw) ? inEnglish(f.raw) : '';
  // What is left in English when it could not be put into Chinese is named, and not taken apart.
  const en = f.han === 0 && looksEnglish(f.raw) && !inZh;
  // 能不能给我出几道题 asks for them, and not whether it can be done.
  // 你能为我做什么 asks what it can do, and nothing of it.
  const polite = inZh ? '' : (s.match(POLITE)?.[1] ?? '');
  const asked = /^.我(?:做|干|弄)?(?:些)?(?:什么|啥)/.test(polite) ? '' : polite;
  const g = inZh ? analyze(inZh) : asked ? analyze(asked) : f;
  const taken = readingOf(kindOf(g, now), g, g.raw);
  const said = inZh || asked || s;
  const sum = readSum(f.head);
  const compare = readCompare(f.head);
  const work = /^(?:reason|steps|text|edit)$/.test(taken.answer)
    ? undefined
    : workFor(f, sum, compare, now);
  const part: Part = work
    ? { want: 'calc', form: compare ? 'compare' : sum ? 'sum' : 'solve' }
    : partOf(said, g, taken);
  if (part.want === 'noise') part.form = noiseIn(f);
  // Nothing is written in a language there is no program for: it is a thing to do like any other.
  const unwritten = part.want === 'code' && !tongueOf(g.head);
  if (unwritten) part.want = 'do';
  const { want, form = '' } = part;

  /** A piece of the message for one place of a sentence, or nothing when it was cut badly. */
  const src = inZh || f.head;
  const noun = (x = '', max = 14) => (en ? '' : through(x, src, 'noun', max));
  const verb = (x = '', max = 14) => (en ? '' : through(x, src, 'verb', max));
  const first = (...xs: string[]) => xs.find(Boolean) ?? '';
  const given = want === 'edit' ? (part.text ?? '') : '';
  // Only what was surely cut right is said again: of a text to be reworked, when it is a few words.
  const found = (): string => {
    if (en || want === 'greet' || cpLen(given) > 20) return '';
    // 请译成日语：谢谢照顾: the words are to be turned, and nothing is said of what is in them.
    if (/^(?:translate|reword)$/.test(form) && given && topicOf(given).text !== tidy(given))
      return '';
    if (want === 'pick' && noun(form, 10) && !small(form)) return noun(form, 10);
    // 猫 in 为什么猫喜欢钻箱子, 同事 in 同事总是抢功劳怎么办: who does it, where the sentence shows him.
    const who =
      want === 'why' || want === 'is' ? part.subj : form === 'trouble' ? cut(part.it ?? '')[0] : '';
    const first = who ? topicOf(who) : undefined;
    if (first?.sure && form !== 'exists' && sortOf(first.text) !== 'folk') return first.text;
    // 青岛有没有修相机的店: the place is where it is looked for.
    if (form === 'exists' && part.it) return part.it;
    // 人有多少颗牙: 人 alone would be about everybody, and it is about 人的牙.
    const counted = want === 'fact' ? amount(said) : '';
    if (/^(?:人|你|我)(?:身上|体内)?的/.test(counted) && cpLen(counted) < 9) return counted;
    // 数学里的 ∑ 是什么意思: the sign is what is asked about, and not where it was met.
    const sign = said.match(SIGN)?.[0];
    if (sign && /意思|意义|含义|代表|表示|读作|怎么读/.test(said)) return sign;
    // 化学里 mol 是什么意思: it is what was met there that is asked about, and not where.
    const met = said.match(
      /^在?\p{Script=Han}{1,4}[里中]的?\s*([^\s，,。？?的]{1,10}?)\s*(?:是|指|代表|表示)?(?:什么意思|啥意思|什么|啥)[？?]?$/u,
    )?.[1];
    if (met && !/^(?:这|那)/.test(met)) return met;
    const t = topicOf(given || matter(said, form));
    if (t.sure || given) return t.sure ? t.text : '';
    const all = said === f.raw ? t : topicOf(matter(inZh || f.raw, form));
    return all.sure ? all.text : '';
  };
  const about1 = found();
  // Somebody's name is nothing to say things about; he is, and no more than that.
  const named1 = namesIn(f.head).some(
    (x) => (about1.startsWith(x) && cpLen(about1) < cpLen(x) + 3) || part.subj === x,
  );
  const topic = named1 ? '' : about1;
  /** Whether a piece is of what it is about: where that is not sure, no piece of it is. */
  const of = (x: string) =>
    x &&
    (!topic
      ? cpLen(said) <= 12 || sortOf(x) !== 'other'
      : x.includes(topic) || topic.includes(x) || cpLen(said) <= 16)
      ? x
      : '';
  // Where nothing could be cut out it is 这个问题, and no more.
  const self = first(
    /^(?:greet|noise|edit)$/.test(want) ? '' : topic,
    named1 && /^(?:fact|what|is|why|tell)$/.test(want) ? '这个人' : '',
    /^(?:greet|noise)$/.test(want) || (want === 'edit' && cpLen(s) <= 14) ? verbatim(s) : '',
    form === 'trouble' ? '' : (WHOLE[want] ?? ''),
    '这件事',
  );

  const subj = of(noun(part.subj, 8));
  const pred = part.subj && !subj ? '' : verb(part.pred, 14);
  const claim = en ? '这件事' : through(part.claim ?? '', src, 'claim', 18);
  const act = first(
    // 该不该签: to sign what, the sentence says further up.
    cpLen(part.act ?? '') === 1 && topic && want === 'should'
      ? `${part.act}${topic}`
      : // 怎么做, with what it is done to left out, says nothing.
        want === 'how' && cpLen(part.act ?? '') === 1
        ? ''
        : verb(part.act, 14),
    topic && /^(?:how|should|do)$/.test(want) ? doing(said, topic) : '',
    /^(?:how|should)$/.test(want) && form !== 'trouble'
      ? '做这件事'
      : want === 'do'
        ? '这件事'
        : '',
  );
  // Letters of a language like English take half the room.
  const room = (x = '') => (/[A-Za-z]{3}/.test(x) ? 16 : 10);
  const a = first(
    verb(part.a, room(part.a)),
    want === 'versus' || form === 'differ' ? '前一个' : '',
  );
  const b = first(
    verb(part.b, room(part.b)),
    // 钴原子在……中: without where it is.
    verb(part.b?.replace(/(?<=.{2})(?:在|对于?).{4,}$/, ''), 10),
    want === 'versus' || form === 'differ' ? '后一个' : '',
  );
  const named = /^(?:pick|write)$/.test(want)
    ? /^[看听穿吃喝买养学玩]的$/.test(form)
      ? form
      : vague(form) || SENDS.test(form) || (want === 'write' && written(form))
        ? form
        : // 帮我写一篇用户分析: what closes the request is what is to be written, whatever it is about.
          said.includes(form) &&
            /^\s*(?:$|[，,。；;])/.test(said.slice(said.indexOf(form) + form.length))
          ? noun(form, 8)
          : of(noun(form, 8))
    : '';
  // 狗有多少颗牙 asks for the teeth of the dog, and 世界上最高的山是什么 for a mountain.
  const asked1 =
    want === 'fact'
      ? amount(said) ||
        said
          .slice(0, Math.max(0, said.indexOf(part.mark || '\n')))
          .replace(/(?:[是有叫用]|分别|都)+$/, '')
      : '';
  const greeting = { hello: '打招呼', thanks: '道谢', bye: '告别', self: '自我介绍' }[
    want === 'greet' ? form : ''
  ];
  // What a search would be made with: the topic itself, or the one word that stands out.
  const key = keyWord(part, said, en, f);
  const plain = (x: string) => (cpLen(x) > 1 && !vague(x) ? x : '');
  const word = first(
    greeting ?? '',
    want === 'calc' ? '算式' : '',
    /(?:Error|Exception)$/.test(key) ? key : '',
    topic,
    plain(of(noun(key, 12))),
    plain(noun(part.subj, 12)),
  );
  // 那好: nothing is named by one letter that is no thing.
  const whole1 =
    cpLen(part.it ?? '') < 2 && sortOf(part.it ?? '') === 'other' ? '' : of(noun(part.it));
  const it =
    want === 'what'
      ? // 影响和目的的争议: what stands before the last 的 may be named where the whole cannot.
        first(whole1, topic, of(noun(part.it?.replace(/的[^的]{1,6}$/, ''))), self)
      : want === 'edit'
        ? first(noun(part.from), self)
        : want === 'write'
          ? first(/名字|标题/.test(form) ? noun(part.it) : '', topic, named, self)
          : form === 'trouble'
            ? first(whole1, topic, self)
            : first(/^(?:how|should|do)$/.test(want) ? act : '', topic, whole1, subj, act, self);

  const sort = (): Sort => {
    // What has gone wrong is no thing of any sort, and what a program calls 树 is none either.
    if (form === 'trouble') return 'other';
    // 手机电池要不要用完再充: it is the battery that is spoken of after that.
    if (act && !subj && /^(?:how|should)$/.test(want)) return 'act';
    // 坐高铁还是坐飞机 weighs two things to do, not two machines.
    if (b && DOING.test(a) && DOING.test(b)) return 'act';
    if (TECHNICAL.test(g.head)) return /^(?:what|why)$/.test(want) ? 'idea' : 'other';
    const of = (WHEN.test(subj) || POINTING.test(subj) ? '' : subj) || topic || noun(part.it);
    if (!subj && /.(?:去|坐|骑|开|打)(?:车|船|飞机|高铁|[一-龥]{2,})/.test(part.it ?? ''))
      return 'act';
    // 奶茶店的选址策略 is no shop.
    const its = /^(?:what|is)$/.test(want) && said.includes(`${of}的`) ? noun(part.it) : '';
    const by = sortOf(its.startsWith(`${of}的`) ? its : of);
    return by === 'other' && want === 'what' && (NOTION.test(of) || WORD.test(said)) ? 'idea' : by;
  };
  // What the thoughts are about, short enough to stand inside a sentence.
  const about = (): string => {
    if (want === 'calc') return '这道题';
    if (want === 'greet' || want === 'noise') return verbatim(s, 12);
    if (want === 'edit')
      return first(noun(part.from, 10), /^(?:reword|translate)$/.test(form) ? '这段话' : '这一处');
    if (want === 'versus')
      return form === 'class' && subj ? subj : cpLen(a + b) < 12 ? `${a}和${b}` : b;
    if (/^(?:pick|write)$/.test(want)) return first(named, self);
    // Of everybody it is what they do that is asked about, and of a time what is done then.
    if (pred && (sortOf(subj) === 'folk' || POINTING.test(subj)))
      return first(
        verb(part.pred?.replace(/^(?:都|会|能|要|总是?|老是?|一直|经常|想|喜欢|爱)+(?=..)/, ''), 8),
        self,
      );
    if (want === 'what') return cpLen(it) <= 12 ? it : self;
    // An act that opens with where or with what it is done is no thing to be spoken of.
    if (
      /^(?:how|should)$/.test(want) &&
      form !== 'trouble' &&
      !/^(?:[在把将对给让用从]|结合|通过|使用)/.test(act)
    )
      return act;
    const head = noun(asked1, 10);
    const own =
      amount(said) !== '' || (topic && (head.endsWith(topic) || head.startsWith(`${topic}的`)));
    return first(own ? head : '', topic, subj.replace(/^他的(?=.)/, ''), self);
  };
  const bare = !en && !/[我你您]/.test(s) && CLEAN.test(s) && cpLen(s) <= 18;
  const out: Reading = {
    f,
    ask: s,
    zh: inZh,
    words: [],
    asked: bare
      ? spaced(want === 'what' ? s.replace(TELL_ME, '').replace(/(?<=..)吗$/, '') : s)
      : verbatim(s),
    around,
    en,
    size: sizeOf(f),
    hasMark: /[？?]\s*$/.test(f.raw),
    mark: part.mark || (want === 'is' ? (said.match(/可以|可能|能|会|[吗嘛]/)?.[0] ?? '是') : ''),
    topic,
    noun: word || '这件事',
    sort: sort(),
    S: about(),
    claim: first(claim, /^(?:why|is|fact)$/.test(want) ? '这件事' : ''),
    pred: subj ? pred : '',
    neg: subj && pred && !en ? verb(negate(part.pred ?? '')) : '',
    a,
    b,
    by: part.by ?? '',
    from: part.from ?? '',
    to: part.to ?? '',
    file: part.file ?? f.files[0] ?? '',
    text: part.text ?? '',
    sum,
    compare,
    op: part.op ?? '',
    work,
    mood: trouble(f.head) ? 'bad' : GOOD.test(f.head) ? 'good' : 'plain',
    grave: taken.kind === 'grave' || GRAVE.test(f.head),
    want,
    form: LABEL.test(form) || want === 'noise' ? form : named || (want === 'code' ? form : ''),
    // 我不想去 is why something is asked for, and no condition on it.
    conds: conditions(
      part,
      taken.given.filter((x) => !src.includes(`不想${x.text}`)),
      src,
    ),
    subj,
    act,
    it,
  };
  // What is said of something to be done needs something to be done to stand in it.
  if (out.sort === 'act' && ![act, a, b].includes(out.S) && !out.b) out.sort = 'other';
  out.words = wordsOf(out, part);
  out.work ??= workFor(f, sum, compare, now, out);
  return out;
}

/** 妙玉 is in no dictionary, and is all there is to look for. */
const shortest = (it = '') => (/^\p{Script=Han}{2,5}$/u.test(it) ? it : '');

/** 键盘 in 适合办公室用的键盘: the word a search would be made with. */
function keyWord(part: Part, said: string, en: boolean, f: Facts): string {
  const { want, form = '', act = '', b = '' } = part;
  // What an error is called says more than any word round it.
  const error = said.match(/\b[A-Z]\w*(?:Error|Exception)\b/)?.[0];
  if (error) return error;
  if (en)
    // The longest word is the likeliest to be what it is about.
    return (said.match(/[A-Za-z][\w'-]+/g) ?? [])
      .filter((w) => !EMPTY.test(w))
      .reduce((a, w) => (w.length > a.length ? w : a), '');
  if (want === 'tell') {
    // 我的钥匙找不到了 is about 钥匙, and 我失恋了 about 失恋.
    const event =
      said.match(
        /^(?:我|他|她)?家?的?(.{1,6}?)(?:又|突然|好像)*(?:找不到|不见|丢|坏|没电|碎|堵住?|漏水?|死机)了/,
      )?.[1] ??
      said.match(/^(?:我|他|她|外面|今天|昨天|刚才|刚刚|终于|又)*((?![被把是]).{2,4}?)了?$/u)?.[1];
    if (event) return event;
  }
  if (want === 'how') {
    // 怎么做红烧肉 is about 红烧肉.
    const object = act.match(
      /^(?:做|写|学|买|修|洗|养|种|煮|炒|画|选|去除|去掉|减)(?!好|到|会)(.{2,6}?)(?:不.+)?$/,
    )?.[1];
    if (object) return object;
  }
  if (act && /^(?:should|how)$/.test(want)) return lastNoun(act) || act;
  if (want === 'versus')
    return (form === 'class' && part.subj) || (cpLen(b) > 5 && lastNoun(b)) || b;
  if (form === 'differ') return b;
  if (want === 'edit') return part.from || '';
  const named = /^(?:pick|write)$/.test(want) ? form : '';
  return (
    f.quotes[0] ||
    (want === 'what' ? lastNoun(part.it ?? '') || shortest(part.it) : '') ||
    named ||
    lastNoun(said)
  );
}

/** What was settled along with the question, word for word. */
function conditions(part: Part, given: { how: string; text: string }[], src: string): string[] {
  const all = [
    ...given
      .filter((x) => onSeams(x.text, src))
      .map((x) => (x.how === 'not' ? `不要${x.text}` : x.text)),
    ...(part.conds ?? []).filter((x) => onSeams(x.trim(), src)),
  ].map((x) => x.trim());
  return all
    .filter(
      (x, i) =>
        cpLen(x) > 1 &&
        cpLen(x) <= 16 &&
        !/[「」『』“”"，,。；;：:！!？?\n]|[我你您请吗呢]|有没有|怎么|如何|什么|^(?:通常|因为|由于)/.test(
          x,
        ) &&
        !all.some((y, j) => y.includes(x) && (y !== x || j < i)),
    )
    .slice(0, 3);
}

/** The words a step would have to say for it to be about this message. */
function wordsOf(r: Reading, part: Part): string[] {
  const said = r.zh || r.ask;
  const own = wordsIn(said)
    .filter((x) => x.isWordLike)
    .map((x) => x.segment)
    .filter((w) => cpLen(w) > 1 && !EMPTY.test(w) && !POINTING.test(w) && !small(w));
  return [
    ...new Set(
      [
        ...own,
        r.noun,
        r.topic,
        r.a,
        r.b,
        r.file,
        r.to,
        r.from,
        part.subj ?? '',
        r.form,
        r.ask,
        ...r.conds,
        ...r.f.quotes,
        ...r.f.numbers.map(String),
      ]
        .map((w) => w.trim())
        .filter((w) => w && !POINTING.test(w) && !LABEL.test(w)),
    ),
  ];
}
