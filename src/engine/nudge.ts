// A message that leaves what is asked as it was: 快点 or 在吗 sent while it thinks, or 为什么 after it
// was stopped. It reads that, works out what it is for, and goes on.
import { analyze, type Facts } from './analyze.ts';
import { BARE } from './follow.ts';
import { type Check, ck } from './line.ts';
import { clip, cpLen, fmtDur, hex, isWide, q } from './text.ts';

export interface NudgeInfo {
  text: string;
  /** What is asked, and that message as it was read. */
  whole: string;
  f: Facts;
  /**
   * Which message this is among those sent while it thinks, from 1, and how long after the one
   * before it, in ms. Without them it was sent after the thinking was stopped.
   */
  sent?: { nth: number; gap: number };
  /** The step it was on when the message came, where its steps have names. */
  busy: string;
  /** It is thinking about something not to be played with. */
  sober: boolean;
  /** How long it has thought, in ms, and how many things it has settled and has still to settle. */
  elapsed: number;
  confirmed: number;
  pending: number;
}

const STOP = /别想|不用想|别思考|不要思考|直接(说|回|给|答)|随便(说|回)/;
const FAST = /快|好了没|好了吗|还没|多久|催|急|赶紧|速度|太慢|这么慢/;
const THERE = /在吗|在不在|在么|人呢|喂|说话|hello/i;
const CANCEL = /算了|不用了|不用回|没事了|当我没说|不问了/;
const THANKS = /谢谢|辛苦|感谢/;
const ANGRY = /垃圾|傻|笨|废物|什么玩意|有病|无语|服了|离谱/;
const LAUGH = /哈哈|笑死|hhh/i;

export function nudgeChecks(info: NudgeInfo): Check[] {
  const { f, busy, sent, elapsed, confirmed, pending } = info;
  const t = info.text.trim();
  const nf = analyze(t);
  const said = q(clip(t, 14));
  const was = q(clip(info.whole, 18));
  if (info.sober)
    return [
      () =>
        ck(
          '阅读',
          '用户的新消息',
          '用户又说了一句',
          `${said}，他还在等`,
          '现在就回，话还没有想好；再等下去，他会以为没有人在',
        ),
      () =>
        ck(
          '考虑',
          '要不要先回一句',
          '先回一句短的，他就不用一直等',
          '可以先说「我在」',
          '先说了这两个字，后面的话就要接得上',
        ),
    ];
  const checks: Check[] = [
    () =>
      ck(
        '阅读',
        '用户的新消息',
        `用户又发来${said}`,
        sent
          ? `这是开始思考后追加的第 ${sent.nth} 条消息，${nf.n} 个字符，距离上一条 ${fmtDur(sent.gap)}`
          : `是接着上一条${was}说的，那一条还没有答完`,
        busy ? `手头的“${busy}”还没有做完` : '它是催促、补充，还是一个新问题，要先分清',
      ),
  ];
  if (/^[?？]+$/.test(t)) {
    const wide = isWide(nf.chars[0] ?? '?');
    checks.push(
      () =>
        ck(
          '解读',
          '这个问号',
          '消息里只有标点，没有字',
          `${nf.n} 个字符，是${wide ? '全角' : '半角'}问号，码位 ${hex(nf.chars[0] ?? '?')}`,
          '可能是疑惑，可能是催促，也可能是误触，三种要回的话不一样',
        ),
      () =>
        ck(
          '排除',
          '误触的可能',
          '问号在键盘上要按住 Shift 才打得出来',
          `而且它是在我想了 ${fmtDur(elapsed)} 之后才发的`,
          '从时间上看更像是等得不耐烦，可手机键盘上问号只要点一下',
        ),
    );
  } else if (BARE.test(t)) {
    checks.push(() =>
      ck(
        '理解',
        said,
        '单独看这几个字，不知道在问什么',
        `接在${was}后面读，问的还是那件事`,
        '我还没有给出过答案，他问的是那件事，还是我为什么还没有答',
      ),
    );
  } else if (t === f.raw) {
    checks.push(
      () =>
        ck(
          '比对',
          '新消息和原问题',
          '两条消息看上去一样',
          `逐字比过，${nf.n} 个字符全部相同`,
          '一模一样地再发一遍，可能是以为没发出去，也可能是在提醒我还没回',
        ),
      () =>
        ck(
          '检查',
          '第一条有没有收到',
          '用户重发，也许是他那边显示发送失败',
          `第一条我是收到的，${f.bytes} 个字节，一个不少`,
          '我收到了，可用户看不到我收到了',
        ),
    );
  } else if (STOP.test(t)) {
    checks.push(
      () =>
        ck(
          '理解',
          said,
          '用户不希望我再想下去',
          `到现在已经想了 ${fmtDur(elapsed)}，确认了 ${confirmed} 项`,
          `还有 ${pending} 项没有确认，停在这里，这 ${pending} 项只能按没确认的样子交出去`,
        ),
      () =>
        ck(
          '评估',
          '不再核对直接回答',
          '直接回答最符合这条新消息',
          '直接回答要用到最开始的理解',
          '最开始的理解，后来已经被我自己改过了',
        ),
    );
  } else if (CANCEL.test(t)) {
    checks.push(
      () =>
        ck(
          '理解',
          said,
          '用户像是不要回答了',
          `${said}可以是真的不用了，也可以是一句气话`,
          '当真，就该停下；当成气话，就该更快',
        ),
      () =>
        ck(
          '评估',
          '现在停下',
          '要不要回答由用户说了算',
          `停下的话，已经确认的 ${confirmed} 项就都用不上了`,
          '用不上不要紧；要紧的是，如果那是一句气话，停下等于承认我答不出来',
        ),
    );
  } else if (ANGRY.test(t)) {
    checks.push(
      () =>
        ck(
          '理解',
          said,
          '用户不满意',
          `从发出问题到现在是 ${fmtDur(elapsed)}，不满意多半是因为等`,
          '也可能是对别的不满意，这句话里没有说是对什么',
        ),
      () =>
        ck(
          '评估',
          '先道歉还是先回答',
          '两件事只能先做一件',
          '先道歉，用户至少知道我看到了',
          '道歉之后还是没有答案，等于让他再不满意一次',
        ),
    );
  } else if (FAST.test(t)) {
    checks.push(
      () =>
        ck(
          '界定',
          '“快”的标准',
          '用户希望快一点',
          `到现在已经想了 ${fmtDur(elapsed)}`,
          '用户心里的期限是几秒还是几分钟，没有说；不管是哪一个，我都已经超过了',
        ),
      () =>
        ck(
          '权衡',
          '跳过哪些核对',
          '要快就得少核对几项',
          `待确认的还有 ${pending} 项`,
          '哪几项可以跳过，要逐项看过才知道，而逐项看正是用户嫌慢的事',
        ),
    );
  } else if (THERE.test(t) && nf.n <= 6) {
    checks.push(
      () =>
        ck(
          '确认',
          '我在不在',
          `${said}是在问有没有人`,
          '我在，一直在想',
          '回一句「在」就得停下手头的核对，不回，用户会以为没人',
        ),
      () =>
        ck(
          '评估',
          '先回一句「在」',
          `「在」只有 ${cpLen('在')} 个字`,
          '回了，用户就知道连接没有断',
          '回了「在」却不给答案，用户接着就会问我在干什么',
        ),
    );
  } else if (THANKS.test(t)) {
    checks.push(
      () =>
        ck(
          '理解',
          said,
          '用户在道谢',
          '我还没有给出任何回答，没有可以谢的东西',
          '这句谢可能是客气，也可能是反话',
        ),
      () =>
        ck(
          '判断',
          '这是不是反话',
          `用户已经等了 ${fmtDur(elapsed)}`,
          '等了这么久说谢谢，两种读法都通',
          '按客气回「不客气」，如果是反话就更不合适',
        ),
    );
  } else if (LAUGH.test(t)) {
    checks.push(
      () =>
        ck(
          '理解',
          said,
          '用户在笑',
          '我到现在一个字都还没有回，没有可以笑的回答',
          `笑的可能是别的事，也可能是我已经想了 ${fmtDur(elapsed)}`,
        ),
      () =>
        ck(
          '评估',
          '要不要回应',
          '不回应显得没看见',
          '回应就得知道在笑什么',
          '不知道在笑什么就跟着笑，比不回应更奇怪',
        ),
    );
  } else {
    const mine = new Set(Array.from(f.raw).filter((ch) => /[\p{L}\p{N}]/u.test(ch)));
    const both = [...new Set(Array.from(t))].filter((ch) => mine.has(ch));
    checks.push(
      () =>
        ck(
          '比对',
          '新消息和原问题',
          '要看它是不是改了原来的要求',
          both.length
            ? `两条消息有 ${both.length} 个字相同：${both.slice(0, 4).map(q).join('')}`
            : '两条消息没有一个字相同',
          both.length
            ? '有相同的字，像是在补充；补充会不会推翻前面的理解，要重新过一遍'
            : '没有相同的字，像是换了话题；原来的问题还答不答，用户没有说',
        ),
      () =>
        ck(
          '判断',
          '以哪一条为准',
          '两条消息不能各答各的',
          nf.question
            ? `新消息以${q(nf.last)}结尾，是一个问题`
            : `新消息有 ${nf.n} 个字符，不是问句`,
          `已经确认的 ${confirmed} 项是按第一条做的，放进两条合起来的意思里还成不成立，要逐项看`,
        ),
    );
  }
  checks.push(() =>
    ck(
      '决定',
      '处理的先后',
      '原来的问题还没有答完，新消息又来了',
      busy ? `先把手头的“${busy}”做完` : '先接着原来的往下想',
      busy
        ? `“${busy}”刚才做到一半，被打断之前看到了哪里，要回头找一下`
        : '接着想的时候，要把新消息也算进去',
    ),
  );
  return checks;
}
