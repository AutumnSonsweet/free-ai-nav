// Something to be written, really written: whole pieces with what the message gave put in, and
// what is wrong with each of them.

import { spaced } from '../../engine/text.ts';
import { stands } from '../gate.ts';
import type { Reading } from '../read.ts';
import { clashes } from '../settled.ts';
import { MANNER } from '../topic.ts';
import { sortOf } from '../words.ts';
import { ASKED_TO, EXCUSE, fill, GENRES, type Genre, OTHER, PAPER, WISHES } from './genres.ts';
import { namesFor } from './names.ts';

interface Go {
  text: string;
  /** The words of it that will not do, and why. */
  on: string;
  flaw: string;
  /** What was done to get there, when a sentence is being changed. */
  how?: string;
}

/** A text to be handed over: written, or put another way. */
export interface Goods {
  form: string;
  /** The form with what it is about before it: 旧衣服回收的文章. */
  called?: string;
  /** Pieces of the message that are in it. */
  slots: string[];
  goes: Go[];
  /** How many were asked for, in the words of the message: 三个. */
  count?: string;
  /** The sentence to be changed, how it is to sound, and what it was said for. */
  given?: Given;
  /** What was to be changed and did not come with the message. */
  lost?: string;
}

interface Given {
  text: string;
  tone: string;
  /** 抱怨、请求: what the sentence does. */
  act: string;
  /** How whoever wrote it must have felt, and what he will be answered. */
  feel: string;
  reply: string;
  core: string;
}

const WHEN =
  /(?:这周|本周|上周|这个月|今天|明天|后天|大后天|这?下?周[一二三四五六日天]|周末|下个?月|\d+\s*[月号日点]|今晚|明早|明晚|上午|下午|早上|晚上|中午)+/;
const CALLS: [RegExp, string][] = [
  [/我?妈/, '妈，'],
  [/我?爸/, '爸，'],
  [/爷爷/, '爷爷，'],
  [/奶奶/, '奶奶，'],
  [/外婆|姥姥/, '外婆，'],
  [/老师|导师/, '老师，'],
  [/老板|领导|经理/, '领导您好，'],
  [/(?<![男女])朋友|同学|室友|闺蜜|兄弟/, '嗨，'],
  [/女朋友|男朋友|老婆|老公|对象|媳妇/, '亲爱的，'],
];

/** What a piece is sent in; what it is says more: 请假短信 asks for leave. */
const CARRIER = /^(?:消息|短信|微信|私信|留言|便条|邮件|信|话)$/;

/** 请大家交电费, 催客户付款: who is to do what. */
const ORDER =
  /(?:^|[，,]|[条份封个])(?:催促?|提醒|通知|请|让|叫|告诉|邀请)(大家|各位|所有人|全体\S{2}|\S{0,2}(?:客户|同事|同学|老师|房东|邻居|室友|业主|家长|租客|用户|员工|朋友|领导|老板|学生|居民|队员|对方)们?|[他她])(\S{2,12}?)(?:的|[，,。]|$)/;
/** 交电费, 来开会: what somebody can do. */
const DOES =
  /^(?:把|[交来去带参填领到签准关戴穿写看报还付搬移发拿取打回选投买吃喝做]|提交|完成|注意|下载|更新|登记)/;
/** 我不想参加聚餐: what is to be got out of. */
const UNWILLING =
  /不(?:想|愿意?|能|去|来|方便)\s*((?:参加|去|来|见|陪|接|做|上|加|开|喝|吃|还|借|帮)?\S{1,8}?)(?:了|$|[，,。])/;

/** Slots of a piece, as the message fills them. */
function slots(r: Reading): Record<string, string> {
  const s = r.zh || r.ask;
  const when = s.match(WHEN)?.[0] ?? '';
  // What it is for stands in a clause of its own, or after 因为.
  const why = s
    .split(/[，,。；;]/)
    .filter(
      (c) =>
        !MANNER.test(c) &&
        // 给客户道歉，货发错了: what for stands in the other one.
        !/^(?:给|跟|向|对|和)\S{1,8}道(?:个|一下)?歉$/.test(c.trim()) &&
        (!/写|假条|帮我|生成|发[一个条封]*(?:短信|微信|消息|邮件)/.test(c) || /因为/.test(c)),
    )
    .map((c) =>
      c
        .replace(/^.*因为/, '')
        .replace(/^(?:就说|说|告诉[他她您]|跟[他她]说)/, '')
        .replace(WHEN, '')
        .replace(/^(?:我|要|得|想|需要|准备)+/, '')
        .replace(/[了的]$/, '')
        .trim(),
    )
    .find((c) => c.length > 1 && stands(c, s, 'claim', 15) && !/[大各]家|各位|什么/.test(c));
  const [, whom = '', to = ''] = s.match(ORDER) ?? [];
  // 通知业主周六停水: what is going to happen is nobody's to do.
  const happens = WHEN.test(to) && !DOES.test(to.replace(WHEN, '').replace(/^之?前/, ''));
  const order = !happens && stands(to, s, 'verb', 12) ? to : '';
  const not = s.match(UNWILLING)?.[1] ?? '';
  const event = not.replace(/^(?:参加|去|来|见|陪)/, '');
  const who = (
    s.match(/(?:送|写|发)?给(?!我[写来做起弄]|你)(\S{1,6}?)(?:的|写|起|取|做|$|[，,。])/)?.[1] ??
    s.match(/对(\S{1,5}?)(?:说|道歉|表白)/)?.[1] ??
    ''
  ).replace(/^我(?=女|男|老|对|朋|同|领)/, '');
  // 二手自行车的转让文案 has it before the word for the piece, 写封邮件催客户付款 after it.
  const given = r.it && r.it !== r.form && !r.it.includes(r.form) ? r.it : '';
  const [, before = '', after = ''] =
    s.match(
      new RegExp(
        `(?:[个条段篇份句封](.{2,10}?)?的?(?:转让|宣传|推广|介绍|出售)?)?${r.form}[，,]?(.{2,14})?$`,
      ),
    ) ?? [];
  const ok = (x: string) => (stands(x, s, 'verb', 16) ? x : '');
  const topic =
    ok(given) ||
    // Who it is for is not what it is about.
    (r.topic === who ? '' : r.topic) ||
    ok(before) ||
    (why ? '' : (after.match(/\p{Script=Han}{2}(?<![了吗呢的吧])$/u)?.[0] ?? ''));
  const doing = why && /^(?:去|看|参加|陪|回|搬|接|送|考|办|做|出|体检|照顾|开)/.test(why);
  const call = CALLS.find(([re]) => re.test(who))?.[1] ?? '';
  return {
    day: when.replace(/(?<=.)(?:上午|下午|早上|中午)$/, '') || '明天',
    when,
    what: why ?? '',
    cause: why ? (doing ? `要${why}` : `${why}了`) : '家里有点事',
    who: who.replace(/^我/, '你'),
    call,
    you: /妈|爸|爷|奶|外婆|老师|领导/.test(call) ? '您' : '你',
    // Whoever is not called anything yet is a stranger.
    they: call && !/妈|爸|爷|奶|外婆|老师|领导/.test(call) ? '你' : '您',
    matter: order ? `想提醒您${order}` : (why ?? (topic && `关于${topic}的事，想跟您确认一下`)),
    fest: s.match(/[父母]亲节|[^\s，,的]{1,2}节/)?.[0] ?? '',
    did: happens ? to : why ? `${when}${why}` : topic,
    do: order,
    whom,
    no: event ? `${event}${event === not ? '这次可能不行' : '我就不去了'}` : '这次我就不去了',
    topic: topic.replace(/^(?:我|他的)/, '').replace(/^下(?=[雨雪]$)/, ''),
    role: why ?? '',
    // 五道 of 出五道分数应用题, and what they are on: 分数应用, and not 孩子 of 帮孩子出.
    many:
      s.match(/([一二两三四五六七八九十\d]+)\s*[道套份组个](?=[^，,。]{0,12}[题卷])/)?.[1] ?? '',
    subject: sortOf(topic) === 'folk' ? '' : topic.replace(/题$/, ''),
    span: /日/.test(r.form) ? '日' : /月/.test(r.form) ? '月' : '周',
  };
}

export function piece(r: Reading): Goods {
  const s = r.zh || r.ask;
  if (/名|昵称/.test(r.form)) {
    const { what, rows } = namesFor(`${r.it} ${s}`);
    // 奶茶店 and not only 店, where the message has the longer word.
    const longer = what && s.match(new RegExp(`[\\p{Script=Han}A-Za-z]{2}${what}`, 'u'))?.[0];
    const whose = longer && stands(longer, s, 'noun', 6) ? longer : what;
    const count = r.conds.map((c) => c.match(/^[二两三四五六七八九十\d]+\s*个/)?.[0]).find(Boolean);
    return {
      form: whose ? `${whose}的名字` : '名字',
      slots: [],
      count,
      goes: rows.map(([name, flaw]) => ({ text: name, on: name, flaw })),
    };
  }
  const by = slots(r);
  const genre =
    by.do && /通知|公告|群|消息/.test(`${r.form}`)
      ? ASKED_TO
      : EXCUSE.on.test(r.form)
        ? EXCUSE
        : /仿写|仿照|模仿/.test(s)
          ? (GENRES.find((x) => x.name === '仿写') as Genre)
          : /祝福|贺|祝|[^\s，,]节/.test(`${r.form}${s}`)
            ? (WISHES.find((x) => x.on.test(s)) as Genre)
            : (((CARRIER.test(r.form) &&
                GENRES.find((x) => !CARRIER.test(x.name) && x.on.test(s))) ||
                GENRES.find((x) => x.on.test(r.form))) ??
              (r.form
                ? PAPER.on.test(r.form)
                  ? PAPER
                  : OTHER
                : GENRES.find((x) => x.on.test(s))) ??
              OTHER);
  // 本周推进销售工作: a report of the week is of what it was spent on.
  if (genre.name === '周报' && by.topic) by.what = `推进${by.topic}`;
  const all = genre.rows
    .map((row) => row.map((x) => spaced(fill(x, by))) as [string, string, string])
    .filter(([, , flaw]) => !clashes(flaw, r.f.raw));
  // The pieces with the matter in them go first, and the rest are left out where those will do.
  const has = (text: string) =>
    [by.do || by.what, by.topic].filter((x) => x && text.includes(x)).length;
  const about = all.filter(([text]) => has(text));
  const rows = about.length > 2 ? about : all;
  rows.sort(([a], [b]) => has(b) - has(a));
  const form = WISHES.includes(genre) ? '祝福' : genre.name || r.form || '这段话';
  const { topic } = r;
  return {
    form,
    called: topic ? (topic.includes(form) ? topic : `${topic}的${form}`) : undefined,
    slots: [by.when, by.do || by.what, by.who && r.ask.includes(by.who) ? by.who : '', by.topic]
      .map((x) => x ?? '')
      .filter((x) => x && rows.some(([text]) => text.includes(x)))
      // 旧衣服 and 回收旧衣服 are one thing to be put in.
      .filter((x, i, all) => !all.some((y, j) => y.includes(x) && (y !== x || j < i))),
    goes: rows.map(([text, on, flaw]) => ({ text, on, flaw })),
  };
}

/** There is nothing to work on: what can be written is a line that asks for it. */
export const lost = (what: string, done = '改好'): Goods => ({
  form: '回复',
  slots: [],
  lost: what,
  goes: (
    [
      [
        `${what}好像没有发过来，方便再贴一次吗？`,
        '好像',
        '没有就是没有。写「好像」，他会先去翻自己的记录，翻完再来和我对质',
      ],
      [
        `只看到了要求，没有看到${what}。`,
        '只看到了',
        '像在说他只做了一半。他其实做了大半，就差粘贴这一下',
      ],
      [
        `请把${what}发给我，${done}就回你。`,
        `${done}就回你`,
        `${done}要多久，没有说。他发过来以后会一直看着屏幕`,
      ],
      [`把${what}发来就行，长短都可以。`, '长短都可以', '真的发来三万字，我也得说可以'],
      [
        `可能是忘了粘贴，把${what}再发一次就好。`,
        '忘了',
        '他要是没有忘，是没有粘上，看到「忘了」会想解释一句',
      ],
    ] as const
  ).map(([text, on, flaw]) => ({ text, on, flaw })),
});
