// What DeepSeek says to itself before it has a text: of the sentence to be changed and of the
// piece to be written.
import type { Kit } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import type { Goods } from '../work/piece.ts';

const put = (text: string) => ({ text });

const sentence = (g: NonNullable<Goods['given']>): Look<string>[] => [
  ({ clauses }) =>
    `能写出「${clauses[0]}」，${g.feel}，大概是这样。那对方看完改好的这句会回什么呢，「${g.reply}」，多半就这个。两边都挺客气，事儿呢？事儿还在那儿。`,
  (_p, w) =>
    `问题就出在「${w}」上。把它拿掉试试……拿掉以后软是软了，软得不知道在说什么。那它还得在，就是得穿件外套。`,
  () =>
    /没有什么情绪/.test(g.feel)
      ? undefined
      : '我先照原样念一遍，带着气念。念完了，还挺解气。所以说嘛，原句不是写得不好，是写得太好了，对面一听就懂。',
  () =>
    `这话是跟谁说的啊，他没提。跟对象说和跟领导说能一样吗。跟对象说，改完加个表情就行；跟领导说，加了表情就更糟了。`,
  ({ n }) =>
    `原来 ${n} 个字。客气话都长，为什么呢，因为得先绕一圈。绕多远？绕太远他就找不着回来的路了，对方光顾着看风景。`,
  ({ last }) =>
    `最后那个「${last}」，砸得挺实在。要软和点，得往后面垫个什么。垫个「吧」，垫个「呀」，垫个「辛苦啦」……再垫下去都看不见原来那句了。`,
  () =>
    `他怎么不直接说呢。哦，他直接说了，说完自己吓了一跳，才来找我。那我也不能太直接，太直接我俩就都白忙了。`,
  () =>
    '要改的就一句，我脑子里已经排了七八个版本，排着队呢。排第一的那个最像人话，也最像没改过。往后看看……越往后越像客服。',
  () =>
    `要是原样发过去会怎么样。对面先愣一下，然后回「${g.reply}」。改好了发过去呢，对面也先愣一下，想他今天怎么这么说话。反正都得愣。`,
  () =>
    `「${g.core}」这个意思得留着，不留就不是那句话了。可它偏偏就是最扎人的那块。像鱼刺，刺挑干净了，鱼也碎了。`,
];

const piece = (x: Goods): Look<string>[] => [
  () =>
    `${x.called ?? x.form}，我见过好多啊，见多了有个毛病，一提笔就是那几句。那几句先别来，都往后站。好，现在一句也没有了。`,
  () =>
    `${x.called ?? x.form}得多长才合适。短了像应付，长了像凑数。我写个不长不短的，他一看，嗯，又像应付又像凑数。`,
  () =>
    `${x.called ?? ''}写完谁看呢？他自己先看，看完再给别人看。那得过两关，第一关他还认识我，第二关谁认识我啊。`,
  () =>
    `${x.called ?? x.form}，署他的名，我写。那不能写得太漂亮，太漂亮一看就不是他写的。也不能太差，太差他就知道是我写的了。`,
  () =>
    `${x.called ?? x.form}最怕什么，最怕人看完说「挺好的」。「挺好的」就是没记住。那让他记住点什么呢，记住太多也不行，这又不是考试。`,
];

export const givens = (k: Kit, g: NonNullable<Goods['given']>) =>
  looking(k, sentence(g), put, 'given', 2);
export const plans = (k: Kit, x: Goods) =>
  looking(k, /名字|句/.test(x.form) ? [] : piece(x), put, 'given', 2);
