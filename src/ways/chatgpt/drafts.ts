// What ChatGPT writes first, before it has looked at any of it.
import type { Reading } from '../read.ts';
import { listing, named } from '../suits.ts';
import { USEFUL } from '../words.ts';
import { tellings } from './told.ts';
import { naming, voiceOf } from './voice.ts';

/** How much of today is left, as it is said. */
export function left(now: Date): string {
  const min = 24 * 60 - now.getHours() * 60 - now.getMinutes();
  const [h, m] = [Math.floor(min / 60), min % 60];
  return h ? `${h} 小时${m ? ` ${m} 分` : ''}` : `${m} 分钟`;
}

const SOCIAL = /跟|和|对|让|拒绝|道歉|表白|请假|催|追|劝|哄|说服|要钱|借/;
const LEARN = /学|练|背|减肥|提高|提升|坚持|养成|戒|早起|存钱|变/;

/** First answers: short, and sure of themselves. */
export function starters(r: Reading): string[] {
  const voice = voiceOf(r);
  if (voice) return voice.drafts;
  if (named(r) && r.want === 'what') return naming(r);
  const { claim, a, b, act, it, form, topic } = r;
  switch (r.want) {
    case 'why': {
      const c = r.subj ? `${claim}，` : '';
      const out = [`${c}主要有三个原因`, `${c}是几个因素一起造成的`];
      if (/person|animal/.test(r.sort)) out.push(`${c}跟习惯有关`, '因为这样最省事');
      if (/made|idea/.test(r.sort)) out.push(`${c}一直都是这样，没有人改过`);
      if (r.sort === 'made') out.push('因为这样做最省事');
      if (/^(?:sky|weather|land|plant)$/.test(r.sort)) out.push(`${c}背后有一条规律`);
      return out;
    }
    case 'what':
      return form === 'differ'
        ? [`${a}和${b}是两样东西`, `${a}和${b}的区别主要在用法上`]
        : [
            ...(USEFUL.test(r.sort)
              ? [`${it}是一种${r.sort === 'idea' ? '概念' : '东西'}`, `${it}，先记住它的用处`]
              : naming(r)),
            `${it}，看例子最快`,
            `${it}，听名字就能明白一大半`,
            `${it}的说法有很多，意思差不多`,
          ];
    case 'fact':
      if (listing(r))
        return [
          `${topic || '这一类'}，常见的有几种`,
          `${topic || '这一类'}，先说最有名的那一种`,
          `${topic && `${topic}，`}这个可以查到`,
        ];
      return [
        `${topic || '这个'}有准确的答案`,
        `${topic && `${topic}，`}这个我知道`,
        topic ? `关于${topic}，答案只有一个` : '这个问题只有一个答案',
      ];
    case 'is':
      return [
        '不一定，要看情况',
        `一般来说，${claim}这个说法没有大问题`,
        '不能一概而论',
        '有道理，不全对',
        '目前没有发现问题',
        '短时间没问题，时间长了不好说',
      ];
    case 'should':
      return [
        '先问问身边的人',
        '再等等看也行',
        '先算一算再说',
        `想${act}就${act}`,
        `${act}可以，别勉强`,
        `可以${act}，不过要看情况`,
        `${act}也行，不${act}也行`,
        '建议先别急着定',
        '听自己的就好',
      ];
    case 'versus':
      return form === 'class'
        ? [`算${a}`, `${a}和${b}都说得通`]
        : [`两个都可以，更推荐${a}`, `${a}和${b}各有长处`, `选${a}，不会出错`];
    case 'pick':
      return [
        `${it}选评价好的，价格合适就行`,
        `${it}选最常见的那几种，一般不会出错`,
        `${it}看自己喜欢，喜欢最重要`,
      ];
    case 'how':
      return form === 'trouble'
        ? [
            `先别急，找到${topic ? `${topic}的` : ''}原因再说`,
            '这种情况很常见，一般会慢慢好',
            '分三步：先弄清楚，再处理，最后别再犯',
            '先把影响降到最小，再想别的',
            '问问遇到过的人，他们有经验',
            '等一等，也许自己会好',
          ]
        : [
            '先准备，再动手，最后检查一遍',
            `${/^(?:做?这件事)?$/.test(act) ? topic || '这件事' : act}没有标准做法，多试几次`,
            ...(SOCIAL.test(act) ? ['直接说清楚就行', '找一个合适的时候，好好说'] : []),
            ...(LEARN.test(act) ? ['从最简单的一步开始，每天做一点', '坚持下去，慢慢就会了'] : []),
          ];
    case 'tell':
      return tellings(r);
    case 'greet':
      if (form === 'thanks') return ['不客气', '应该的'];
      if (form === 'bye') return ['晚安，早点休息', '好的，明天见'];
      if (form === 'self') return ['我是一个 AI 助手', '我能回答各种问题'];
      return ['你好，有什么可以帮你的', '你好，很高兴见到你', '在的，请说'];
    case 'do':
      return ['好的，马上', '好的，请稍等', '没问题，交给我'];
    default:
      return form === 'laugh'
        ? ['什么事这么好笑', '哈哈', '看来心情不错', '笑一笑挺好']
        : [
            '这是不小心按到了吗',
            '收到，请继续',
            '不太明白，可以再说一遍吗',
            '好像只发来了一部分',
            '我看到了',
            '是想试试能不能用吗',
          ];
  }
}
