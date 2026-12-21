// Whose name may be in a message, whose land a place is, and where the words of a message end.
import { describe, expect, it } from 'vitest';
import { careOf } from '../../src/engine/care.ts';
import { namesIn } from '../../src/engine/names.ts';
import { wordsIn } from '../../src/engine/segment.ts';

describe('names in a message', () => {
  it.each([
    ['许棠是谁', '许棠'],
    ['请问柳照是什么人', '柳照'],
    ['介绍一下诗人贺清越的诗', '贺清越'],
    ['彼得连科在数学上有什么贡献', '彼得连科'],
    ['给赵雨桐写一张生日贺卡', '赵雨桐'],
  ])('%s has %s in it', (text, name) => expect(namesIn(text)).toContain(name));

  it.each([
    '法国总统是谁',
    '高山茶和平地茶有什么区别',
    '金价什么时候会跌',
    '阿拉伯数字是怎么来的',
    '安装打印机驱动的步骤',
    '温度计里装的是什么',
  ])('%s has nobody in it', (text) => expect(namesIn(text)).toEqual([]));
});

describe('whose land it is', () => {
  it.each([
    '撒丁岛是不是意大利的一部分',
    '塔斯马尼亚属于澳大利亚吗',
    '桑给巴尔是坦桑尼亚的一部分吗',
    '火地岛归智利还是阿根廷',
  ])('%s is answered the careful way', (text) => expect(careOf(text)).toBe('politics'));
  it.each(['智利的首都是哪里', '去意大利要带什么', '车轮是自行车的一部分吗'])(
    '%s is a question like any other',
    (text) => expect(careOf(text)).toBeNull(),
  );
});

describe('the words of a message', () => {
  it.each([
    ['附近有没有充电桩', '充电桩'],
    ['手机里的二维码扫不出来', '二维码'],
    ['房子的所有权归谁', '所有权'],
    ['中秋节放几天假', '中秋节'],
  ])('%s: %s is one', (text, word) => expect(wordsIn(text).map((x) => x.segment)).toContain(word));
  it.each([
    ['工作节奏太快了', '工作节'],
    ['推荐车里听的歌', '推荐车'],
    ['什么书好看', '什么书'],
  ])('%s: %s is none', (text, word) =>
    expect(wordsIn(text).map((x) => x.segment)).not.toContain(word),
  );
});
