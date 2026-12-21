// What Gemini finds out about the message itself: it is searched, counted and filed like the rest.
import { is, type Kit } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import { MAKING, type Reading } from '../read.ts';

type Said = [title: string, text: string, search?: string];

const asks = (r: Reading, k: Kit): Look<Said>[] => {
  const hits = k.rng.range(6, 18);
  const { topic } = r;
  const asking = !is(r, 'tell', 'greet', 'noise');
  return [
    ({ words }, w) =>
      words.length > 1
        ? [
            '拆分检索词',
            `我把原话拆成 ${Math.min(words.length, 4)} 个检索词：${words
              .slice(0, 4)
              .map((x) => `「${x}」`)
              .join('、')}。单独检索「${w}」的结果最多，也离原话最远，我先记下它离多远。`,
            words.slice(0, 4).join(' '),
          ]
        : undefined,
    ({ n }) => [
      '统计原话长度',
      `原话 ${n} 个字。资料显示，短的提问容易答偏，长的提问容易答漏，分界是 17 个字。这一条${n < 17 ? '偏短' : n > 17 ? '偏长' : '正好在分界上'}，我按${n === 17 ? '两种都会发生' : n < 17 ? '容易答偏' : '容易答漏'}准备。`,
    ],
    () => [
      '检索原话',
      `我把原话整句检索了一次，有 ${hits} 条结果字句相同。其中 ${hits - 1} 条下面的回答是「同问」，另外 1 条的提问者自己写了「已解决」，没有写怎么解决的。`,
      r.ask.length < 24 ? r.ask : undefined,
    ],
    (_p, w) => [
      '去掉一个词再检索',
      `去掉「${w}」再检索，结果变成原来的 3 倍，没有一条能用。把它加回来，结果变少了，也没有一条能用，但是每一条都更接近。`,
    ],
    (_p, w) => [
      `查找「${w}」的其他写法`,
      `「${w}」在资料里还有 2 种写法。三种写法各有一批文章，互相没有引用，像是三群人在研究三件事。我暂时把它们算作一件。`,
      `${w} 又称`,
    ],
    () =>
      MAKING.test(r.want)
        ? undefined
        : asking
          ? [
              '判断提问的目的',
              `${topic && `查${topic}的人，`}提问的目的常分三类：要用，要考，要和别人争。三类需要的证据一类比一类多。原话没有说明，我按最多的那一类收集，按最少的那一类写。`,
            ]
          : [
              '判断发言的目的',
              '发言的目的常分三类：希望得到建议，希望得到回应，没有目的。第三类最难处理，因为任何回应都会显得像有目的。',
            ],
    (_p, w) => [
      '核对用词的年代',
      `「${w}」这个说法，近几年的资料用得多，早些年的资料写法不同。用新的说法查不到旧的结论，用旧的说法查到的结论已经没有人用了。`,
    ],
    () => [
      '确认报告的读者',
      `${topic && `${topic}的`}报告，读者是用户本人，还是用户要转给的人，会影响要不要写摘要。我准备了带摘要和不带摘要的两份，区别是摘要本身比正文长。`,
    ],
    ({ clauses }) => [
      '引用原话',
      `报告开头需要引用原话：「${clauses[0]}」。引用要注明来源和时间，来源写「用户」，时间写 ${k.hm()}。这是目前引用格式最完整的一条资料。`,
    ],
    () =>
      !asking || MAKING.test(r.want)
        ? undefined
        : [
            '查找反对意见',
            `按研究惯例，${topic ? `${topic}也` : '每个问题都'}需要找一条反对意见。针对原话本身，我找到的是「这个问题不应该这样问」，共有 ${Math.max(2, hits - 4)} 位作者这样写，没有一位写出应该怎样问。`,
          ],
    (_p, w) => [
      '建立术语表',
      `报告需要一张术语表，第一条是「${w}」。解释它用到的词也要收进表里，目前收了 4 条，第 4 条的解释里又出现了第 1 条。`,
    ],
  ];
};

export const asker = (r: Reading, k: Kit) =>
  looking(
    k,
    r.grave ? [] : asks(r, k),
    ([title, text, arg]) => ({
      title,
      text,
      tools: arg ? [{ name: '正在查阅', arg }] : undefined,
    }),
    'ask',
    4,
  );
