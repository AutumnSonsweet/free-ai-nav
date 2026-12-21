// What a message has settled is never said to be open: every sentence that says so against every
// message that gives it, the sentences themselves, and what the five pages think of such messages.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { print } from '../../scripts/think.ts';
import { ENTRY_IDS } from '../../src/data/ids.ts';
import { clashes, OPEN } from '../../src/ways/settled.ts';

/** Messages of our own, each with what it settles. */
const GIVEN: [string, string[]][] = [
  ['写一篇 600 字的游记，讲坐渡轮去小岛', ['多长']],
  ['把社区食堂的菜单介绍写得简短一点', ['多长']],
  ['给楼下的邻居写一张便条，请他把鞋柜挪进屋', ['给谁', '客气', '要求']],
  ['帮我给新来的同事写一段欢迎的话', ['给谁', '要求', '本人']],
  ['明天下午要用的会议签到表怎么做', ['时间', '提问']],
  ['在杭州的图书馆里丢了一把伞，还能找回来吗', ['地点', '提问']],
  ['书里说茶要趁热喝，是这样吗？', ['出处', '提问']],
  ['把这句话改得自然一点：本周末仓库盘点，请大家准时到场', ['原文', '要求']],
  ['用 Java 写一个停车计费的类', ['语言', '要求']],
  ['麻烦您看一下这份租房合同有没有漏洞，谢谢', ['客气']],
  ['空调一直滴水，快急死了，怎么办！', ['着急', '感叹号', '提问']],
  ['列一份露营清单，必须包含炊具，不要一次性的', ['条件', '要求']],
  ['预算 300 块以内，推荐一双雨靴', ['钱', '条件']],
  ['准备一段主持词，用在元旦晚会上', ['用途', '时间']],
  ['因为要搬家，想处理掉一台旧冰箱，怎么写转让信息', ['原因', '提问']],
  ['我是许青，给物业写一封感谢信，署名', ['姓名', '本人']],
  ['有点担心面试，怎么开口比较好', ['心情', '提问']],
  ['请推荐三个适合雨天去的地方', ['几个']],
];
const PLAIN = ['井盖', '海水的味道', '橘子皮'];

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((x) =>
    x.isDirectory() ? files(`${dir}/${x.name}`) : [`${dir}/${x.name}`],
  );
/** Every sentence of the five ways and of what they know, as it is written there. */
const SENTENCES = [...files('src/ways'), ...files('src/topics')]
  .filter((x) => x.endsWith('.ts') && !x.endsWith('settled.ts'))
  .flatMap((x) => readFileSync(x, 'utf8').split('\n'))
  .filter((line) => !/^\s*(?:\/\/|\*|\/\*)/.test(line))
  .flatMap((line) => line.split(/(?<=[。；|`'"！？…])/))
  .filter((x) => /\p{Script=Han}/u.test(x));

describe('what a message has settled', () => {
  it('has sentences of every sort that say it is open', () => {
    for (const x of OPEN)
      expect(
        SENTENCES.some((s) => x.says.test(s)),
        x.name,
      ).toBe(true);
  });

  it.each(GIVEN)('%s settles %j', (message, what) => {
    for (const name of what) {
      const x = OPEN.find((y) => y.name === name);
      for (const s of SENTENCES.filter((y) => x?.says.test(y)))
        expect(clashes(s, message), s).toBeTruthy();
    }
  });

  it('is told of every sentence that names one of these as missing', () => {
    const about =
      /(?:用户|他|原话|题目)(?:里|也|并|还|都)?没有?(?:写|说|提|给|交代|规定)[^，。；]{0,5}(?:多长|字数|长度|给谁|对方是谁|什么时候|哪天|哪里|语言|预算|关系)/;
    const missed = SENTENCES.filter((s) => about.test(s) && !OPEN.some((x) => x.says.test(s)));
    expect(missed).toEqual([]);
  });

  it('leaves be what is said of a message that gives nothing', () => {
    for (const message of PLAIN)
      for (const x of OPEN.filter((y) => y.name !== '语言'))
        expect(x.gives.test(message), `${message} ${x.name}`).toBe(false);
  });

  it.each(ENTRY_IDS)('is not said to be open by %s', (id) => {
    for (const [message] of GIVEN)
      for (const seed of [1, 2]) {
        const text = print(id, message, 180, seed);
        for (const s of text.split(/(?<=[。！？\n])/))
          expect(clashes(s, message), `${message}: ${s}`).toBeUndefined();
      }
  });

  it.each(ENTRY_IDS)('is said in the language asked for by %s', (id) => {
    const text = print(id, '用 Java 写一个停车计费的类', 180, 3);
    if (id === 'chatgpt' || id === 'claudecode') expect(text).toMatch(/\.java/);
    expect(text).not.toMatch(/\.py\b|\bdef |python/i);
  });
});

describe('letters and marks', () => {
  const COUNT = /\d ?个(?:字(?![段典母])|字符|逗号)|第 ?\d+ ?个字/;
  const counted = (id: string, message: string) =>
    print(id, message, 180, 5)
      .split('\n\n')
      .filter((s) => COUNT.test(s)).length;
  it.each(ENTRY_IDS)('are counted once at most by %s, and only of a word or two', (id) => {
    for (const [message] of GIVEN.slice(0, 8)) expect(counted(id, message), message).toBe(0);
    for (const message of PLAIN) expect(counted(id, message), message).toBeLessThan(2);
  });
});
