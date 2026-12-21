// What a message is taken to mean, as the rest of the engine is given it.
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine/analyze.ts';
import { followUp } from '../../src/engine/follow.ts';
import { kindOf } from '../../src/engine/kinds/index.ts';
import { type Answer, readingOf } from '../../src/engine/reading.ts';

const NOW = new Date(Date.UTC(2026, 11, 17, 13, 26));
const read = (said: string, prev?: string) => {
  const text = (prev && followUp(prev, said, NOW)?.text) || said;
  const f = analyze(text);
  return readingOf(kindOf(f, NOW), f, text);
};

const ROWS: [text: string, topic: string, answer: Answer, given?: string[]][] = [
  ['为什么天是蓝的', '天是蓝的', 'reason'],
  ['谁发明了电灯', '发明了电灯', 'name'],
  ['中国的首都是哪里', '中国的首都', 'name'],
  ['珠穆朗玛峰有多高', '珠穆朗玛峰', 'number'],
  ['从北京到上海要多久', '从北京到上海', 'number'],
  ['黑洞是什么', '黑洞', 'account'],
  ['怎么减肥', '减肥', 'steps'],
  ['点击事件怎么绑定', '点击事件怎么绑定', 'steps'],
  ['世界上有鬼吗', '世界上有鬼', 'yesno'],
  ['高血压能吃柚子吗', '高血压能吃柚子', 'yesno'],
  ['要不要买 iPhone 18', '要不要买 iPhone 18', 'yesno', []],
  ['买房还是租房', '买房还是租房', 'pick'],
  ['推荐几本书', '书', 'pick'],
  ['100 的 15% 是多少', '100 的 15%', 'number'],
  ['9.9 和 9.11 哪个大', '9.9 和 9.11 哪个大', 'pick'],
  ['GPT-7 什么时候发布', 'GPT-7 什么时候发布', 'number'],
  ['帮我写一个请假条', '请假条', 'text'],
  ['写一篇 800 字的作文，题目是我的妈妈', '我的妈妈', 'text', ['800 字']],
  ['写一首关于秋天的诗，不要押韵', '秋天的诗', 'text', ['押韵']],
  ['翻译成英文：他打了我一顿', '他打了我一顿', 'text'],
  ['用 JS 写一个防抖函数', '防抖函数', 'text'],
  ['画一只猫', '猫', 'picture', []],
  [
    '把 README 里的 Hello World 改成小写，只改这一处',
    '把 README 里的 Hello World…',
    'edit',
    ['只改这一处'],
  ],
  ['帮我把 config.json 的 port 换成 3000', 'config.json', 'edit'],
  ['重构一下 utils.py', 'utils.py', 'edit'],
  ['解释一下这个项目的结构', '这个项目的结构', 'account'],
  ['npm ERR! code ERESOLVE', 'npm ERR! code ERESOLVE', 'reason'],
  ['给我的猫起个名字', '给我的猫起个名字', 'text'],
  ['明天考试，帮我列个复习计划', '复习计划', 'text'],
  ['把"我爱你"翻译成法语', '我爱你', 'text'],
  ['谁写的红楼梦', '红楼梦', 'name'],
  ['你好，请问怎么退款', '退款', 'steps'],
  ['学了三个月吉他还是弹不好，要不要放弃', '学了三个月吉他还是弹不好', 'yesno', []],
  ['refactor this function', 'refactor this function', 'edit'],
  ['你会不会累', '你会不会累', 'reply'],
  ['怎么和别人相处', '和别人相处', 'steps', []],
  ['推荐一部电影，别太长', '电影', 'pick', ['太长']],
  ['为什么我的代码不运行', '我的代码不运行', 'reason'],
  ['你好', '你好', 'reply'],
  ['快点', '快点', 'reply'],
];

describe('reading', () => {
  it.each(ROWS)('%s', (text, topic, answer, given) => {
    const r = read(text);
    expect(r).toMatchObject({ text, topic, answer });
    if (given) expect(r.given.map((g) => g.text)).toEqual(given);
  });

  it('takes in what is said after', () => {
    const r = read('要科幻的，不要三体', '推荐一本书');
    expect(r.kind).toBe('choice');
    expect(r.given).toEqual([
      { how: 'want', text: '科幻' },
      { how: 'not', text: '三体' },
    ]);
    expect(read('那北京呢', '上海明天天气怎么样').text).toBe('北京明天天气怎么样');
  });

  it('is quick and short with a message of any length', () => {
    const t0 = performance.now();
    for (const s of [
      'a'.repeat(200_000),
      '好'.repeat(200_000),
      '：'.repeat(50_000),
      '不要'.repeat(50_000),
    ])
      expect([...read(s).topic].length).toBeLessThanOrEqual(26);
    expect(performance.now() - t0).toBeLessThan(4_000);
  });
});
