// ChatGPT, asked for something in another language.
import { q } from '../../engine/text.ts';
import type { Part } from '../kit.ts';
import type { Reading } from '../read.ts';

export function* edit(r: Reading): Part {
  const t = r.text;
  yield {
    title: '提取要求',
    text: `要把${q(t)}翻成${r.to}。没有生僻字，直接翻就行。`,
    from: '原话',
  };
  yield {
    title: '确认是谁说的',
    text: `${r.to}里，这句话对谁说、在什么时候说，用词都不一样。看不出是写在纸上，还是当面说的。`,
    tools: [{ name: '已搜索', arg: `${t} ${r.to}` }],
    from: `原文${q(t)}`,
  };
  yield {
    title: '比较译法',
    text: '结果里有两种译法，一种长一点，一种短一点。长的准确，没有人这么说；短的大家都这么说，漏掉了一点意思。',
    from: '搜到的译法',
  };
  yield {
    title: '译回来核对',
    text: `把短的那种再译回中文，和${q(t)}差一个字。差这一个字，不懂${r.to}的人看不出来，看得出来的人又不会来问我。`,
    from: '短的那种译法',
  };
  yield {
    title: '检查标点',
    text: `原文${/[。！？!?.]$/.test(t) ? '末尾有标点，译文要不要也带上' : '末尾没有标点，译文要不要加'}，${r.to}的习惯和中文不同。加了像一句完整的话，不加像还没有说完。`,
    from: '和原文逐字对照',
  };
  yield {
    title: '选择长度',
    text: `长的那种能让他看出我认真，短的那种能让收到的人看懂。他是要给自己看，还是要发给别人，原话里没有写。`,
    from: '两种译法还没有选',
  };
}
