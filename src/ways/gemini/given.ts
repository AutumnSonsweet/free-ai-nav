// What Gemini finds out before there is a text: tests of the sentence to be changed, and the
// standards a piece of this sort is held to.
import type { Kit } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import type { Goods } from '../work/piece.ts';

type Said = [title: string, text: string, search?: string];
const put = ([title, text, arg]: Said) => ({
  title,
  text,
  tools: arg ? [{ name: '正在查阅', arg }] : undefined,
});

const sentence = (g: NonNullable<Goods['given']>): Look<Said>[] => [
  () => [
    '模拟收信人',
    `我请 5 个检索流程扮演收到这句话的人。4 个回复「${g.reply}」，1 个问是不是发错了。我把「不像发错」加入评审标准。`,
  ],
  (_p, w) => [
    '定位语气来源',
    `逐词删除以后，语气下降最多的是「${w}」。删除它，语气从 8 分降到 3 分，意思从 10 分降到 4 分。目标是只降前一项。`,
  ],
  () => [
    '查找同类改写',
    `我检索了${g.act}类句子的改写案例。改得好的案例都没有附上原句，附上原句的案例，评论里都说原句更好。`,
    `${g.act} 委婉说法`,
  ],
  ({ n }) => [
    '设定改写幅度',
    `原句 ${n} 个字。改动少于三成，读者看不出变化；多于七成，属于重写。我取中间值，需要改动 ${Math.max(1, Math.round(n / 2))} 个字，先确定是哪几个。`,
  ],
  () => [
    '确认双方关系',
    `资料按关系给出不同的说法：对上级，对平级，对家人。用户没有说明关系。我先按平级处理，三种里它的例句最少。`,
  ],
  () => [
    '记录原句数据',
    `存档：原句属于${g.act}，${g.feel}。后一项无法量化，登记表没有对应的一栏，我新增了一栏，单位待定。`,
  ],
  () => [
    '检索反例',
    '我检索了改写以后效果变差的案例，共 9 例。其中 7 例是因为太客气，对方没有看出来有事；另外 2 例，对方回了「谢谢」。',
    '委婉 说了没用',
  ],
  (_p, w) => [
    '拆分事实和语气',
    `我把原句分成「事实」和「语气」两栏。「${w}」两栏都符合，我复制了一份，现在两栏加起来比原句长。`,
  ],
  () => [
    '确认目标语气',
    `「${g.tone || '得体'}」没有统一的刻度。我把资料里的例句按程度排成 10 级，第 5 级和第 6 级的例句是同一句，来自两个网站。`,
  ],
];

const piece = (x: Goods): Look<Said>[] => [
  () => [
    '收集范文',
    `我收集了 12 份${x.called ?? x.form}。其中 9 份的第一句相同，另外 3 份的最后一句相同。按多数原则，第一句和最后一句都已经确定。`,
    `${x.called ?? x.form} 范文`,
  ],
  () => [
    '确认评分标准',
    `${x.called ?? x.form}没有统一的评分标准。有的看格式，有的看有没有感情，有的看是不是自己写的。第三项我无法得分，权重暂定为 0。`,
  ],
  () => [
    '测算合适的篇幅',
    `12 份${x.called ?? x.form}的平均长度是 168 个字，最短的 20 个字，最长的 900 个字。没有一份正好是 168 个字，我按平均值准备。`,
  ],
  () => [
    '划分段落',
    `${x.called ?? x.form}通常分三部分：开头、中间、结尾。资料对开头和结尾都有详细说明，中间写的是「根据实际情况填写」。`,
  ],
  () => [
    '核对使用场合',
    `${x.called ?? x.form}可能用于发送、张贴或者存档，三种场合的格式不同。用户没有说明，我先按存档准备，存档的要求最高，看的人最少。`,
  ],
];

export const givens = (k: Kit, g: NonNullable<Goods['given']>) =>
  looking(k, sentence(g), put, 'given', 2);
export const plans = (k: Kit, x: Goods) =>
  looking(k, /名字|句/.test(x.form) ? [] : piece(x), put, 'given', 2);
