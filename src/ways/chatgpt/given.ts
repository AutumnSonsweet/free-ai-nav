// What ChatGPT settles before there is a text: what the sentence to be changed does as it stands,
// and what a piece of this sort has to be.
import type { Kit } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import type { Goods } from '../work/piece.ts';

type Said = [title: string, text: string];
const put = ([title, text]: Said) => ({ title, text });

const sentence = (g: NonNullable<Goods['given']>): Look<Said>[] => [
  () => [
    '核对原意',
    `原句是${g.act}，${g.feel}。改完以后，这一层还看不看得出来，两句放在一起读了三遍，第三遍自己也看不出来了。`,
  ],
  (_p, w) => [
    '找原句里最重的词',
    `原句里最重的是「${w}」。换掉它，口气马上下来；换掉以后，他想说的那股劲也没有了。能不能只换一半，先试试。`,
  ],
  ({ n }) => [
    '核对长度',
    `原句 ${n} 个字。${g.tone ? `${g.tone}的` : '客气的'}说法一般要长一倍，长出来的全是铺垫。对方读到第一个逗号，就知道后面还有话。`,
  ],
  () => [
    '想象当面说',
    '原句要是当面说，加上表情，也许根本不用改。写成字，表情没有了，少掉的那一部分要用字补上。补多少，得看他平时是什么表情。',
  ],
  ({ last }) => [
    '看原句的结尾',
    `原句停在「${last}」，停得有点硬。后面加一个「哦」会软下来，软到像在撒娇。他们之间能不能撒娇，他没有写。`,
  ],
  () => [
    '站到对方那边读',
    `收到原句的人，多半会回「${g.reply}」。改完还是回这一句，等于没有改；改完不回了，也不知道算不算改好了。`,
  ],
  () => [
    '确认对方是谁',
    `同样一句${g.act}，对家里人说和对同事说，要改的地方不一样。他没有写对方是谁，先按认识一年左右的人来改。`,
  ],
  () => [
    '圈出要说的事',
    '原句里的事情只有一件，剩下的都是口气。先把事情圈出来，没有圈进去的都可以动。圈完一看，没有圈进去的只有标点。',
  ],
  (_p, w) => [
    '试着换成书面的词',
    `把「${w}」换成书面的词，客气很多，也像通知。收到通知的人一般不回话，只会照办，或者不照办。`,
  ],
  () => [
    '查找别人怎么说',
    `搜「${g.act} 怎么说合适」，前几条都是先谢谢对方，再说自己的事。谢什么，要看对方做过什么，原句里没有写。`,
  ],
];

const piece = (x: Goods): Look<Said>[] => [
  () => [
    '找一份范例',
    `搜「${x.called ?? x.form} 范例」，排在前面的几份开头都一样。照着写不会出错，也不会有人记得。先看看哪些地方可以不一样。`,
  ],
  () => [
    '决定写多长',
    `${x.called ?? x.form}写多长，用户没有说。短了像没有用心，长了他得自己删。先按手机一屏来写，一屏是多少，又要看他的字号。`,
  ],
  () => [
    '列出不能写的',
    `先列不能写的：套话、空话、跟他没有关系的话。列完对照了一下，${x.called ?? x.form}里最常见的那几句都在上面。`,
  ],
  () => [
    '确认给谁看',
    `${x.called ?? x.form}写好以后，看的人多半不是用户自己。那个人知道多少，决定了第一句从哪里说起。他没有写，先当作什么都不知道。`,
  ],
  () => [
    '确认谁来署名',
    `${x.called ?? x.form}是我写，名字是他的。写得太好，认识他的人会起疑；写得一般，他会觉得不如自己写。先写到七成。`,
  ],
];

export const givens = (k: Kit, g: NonNullable<Goods['given']>) =>
  looking(k, sentence(g), put, 'given', 2);
export const plans = (k: Kit, x: Goods) =>
  looking(k, /名字|句/.test(x.form) ? [] : piece(x), put, 'given', 2);
