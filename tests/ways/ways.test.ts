import { describe, expect, it } from 'vitest';
import { print } from '../../scripts/think.ts';
import { ENTRY_IDS, type EntryId } from '../../src/data/ids.ts';
import { mindOf } from '../../src/personas/registry.ts';
import { think } from '../../src/ways/index.ts';
import type { Step } from '../../src/ways/kit.ts';
import { read } from '../../src/ways/read.ts';

const START = new Date('2026-03-05T14:08:00+08:00').getTime();
const NOW = new Date(START);

const MESSAGES = [
  '为什么海水是咸的',
  '什么是复利',
  '推荐几部电影',
  '坐火车还是坐飞机',
  '菠菜能和豆腐一起吃吗',
  '要不要买保险',
  '怎么煮饺子',
  '洗衣机坏了怎么办',
  '月球离我们多远',
  '写一封道歉信',
  '把 README.md 里的 World 改成 Earth',
  '3.5*12',
  '2.10 和 2.9 哪个大',
  '小红有 12 支笔，送出去 5 支，还剩几支',
  '你好',
  '谢谢',
  '我今天特别开心',
  '哈哈哈',
  '嗯',
  '！！！',
  'qwertyuiop',
  'What is the best way to learn guitar?',
  'Should I get a cat?',
  '把 utils.py 里的函数名改成 hello',
  '给 index.html 加一个标题',
  'settings.yaml 里的端口改成 80',
  '写一个把图片转成黑白的脚本',
  '用 Python 写个冒泡排序',
  '帮我把「你做的饭太难吃了」说得客气一点',
  '把这段话改得正式一点',
  '把「生日快乐」翻译成英文',
  '15 个苹果每袋装 4 个，要几袋',
  '50 以内有几个偶数',
  '我家猫两天没吃东西了',
  '我被裁员了',
  '```js\nconst a = [1, 2].map((x) => x * 2)\n```',
  `${'今天路上有点堵，我到公司的时候已经九点半了。'.repeat(300)}你说我要不要解释一下？`,
];

/** The first steps of a way, ten seconds apart. */
function steps(id: EntryId, text: string, n: number, seed = 3): Step[] {
  let t = 0;
  const out: Step[] = [];
  for (const s of think(text, { ...mindOf(id), seed, clock: () => new Date(START + t) })) {
    out.push(s);
    if (out.length >= n) break;
    t += 10_000;
  }
  return out;
}

const said = (s: Step) =>
  [
    s.title ?? '',
    s.text,
    ...(s.tools ?? []).flatMap((x) => [x.name, x.arg ?? '', ...(x.out ?? [])]),
  ].join('\n');

describe.each(ENTRY_IDS)('%s', (id) => {
  it.each(MESSAGES)('has something to think about: %.20s', (text) => {
    const out = steps(id, text, 120);
    expect(out).toHaveLength(120);
    for (const s of out) {
      expect(s.text).not.toBe('');
      expect(s.from).toBeTruthy();
      expect(said(s)).not.toMatch(
        /undefined|NaN|\[object|\$\{|\{(?:x|S|a|b|it|act|form|size|ask)\}|「」/,
      );
      expect([...s.text].length).toBeLessThan(400);
    }
  });

  it('thinks the same for the same seed, and otherwise for another', () => {
    const at = (seed: number) => steps(id, '为什么海水是咸的', 12, seed).map(said);
    expect(at(1)).toEqual(at(1));
    expect(at(1)).not.toEqual(at(2));
  });
});

describe('print', () => {
  it('stops after the seconds given', () => {
    const short = print('deepseek', '你好', 30);
    expect(short).not.toBe('');
    expect(print('deepseek', '你好', 120).startsWith(short)).toBe(true);
  });
});

describe('read', () => {
  it.each([
    ['为什么海水是咸的', 'why'],
    ['复利是什么意思', 'what'],
    ['坐火车还是坐飞机', 'versus'],
    ['西瓜是水果还是蔬菜', 'versus'],
    ['菠菜能和豆腐一起吃吗', 'is'],
    ['该不该告诉他', 'should'],
    ['洗衣机坏了怎么办', 'how'],
    ['谁发明了电话', 'fact'],
    ['写一首关于秋天的诗', 'write'],
    ['3.5*12', 'calc'],
    ['谢谢你', 'greet'],
    ['我失恋了', 'tell'],
    ['qwertyuiop', 'noise'],
    ['What should I wear tomorrow?', 'pick'],
    ['why do dogs bark', 'why'],
    ['Which is better, tea or coffee?', 'versus'],
    ['write a function to reverse a string', 'code'],
    ['写一个检查密码的程序', 'code'],
    ['删掉 style.css 里的边距', 'edit'],
    ['29 个同学，每组 6 个，能分几组', 'calc'],
    ['20 以内的质数有几个', 'calc'],
    ['把「你迟到了」写得委婉些', 'edit'],
  ])('%s is %s', (text, want) => {
    expect(read(text, NOW).want).toBe(want);
  });

  it('takes the pieces apart', () => {
    expect(read('为什么井盖是圆的', NOW)).toMatchObject({
      subj: '井盖',
      pred: '是圆的',
      neg: '不是圆的',
    });
    expect(read('咖啡和茶哪个提神', NOW)).toMatchObject({ a: '咖啡', b: '茶', by: '提神' });
    expect(read('我也不知道怎么办，是先道歉，还是等几天再说', NOW)).toMatchObject({
      a: '先道歉',
      b: '等几天再说',
    });
  });

  it('puts an English question into Chinese before taking it apart', () => {
    expect(read('why do dogs bark', NOW)).toMatchObject({ subj: '狗', zh: '狗为什么叫' });
    expect(read('What should I eat for breakfast?', NOW)).toMatchObject({ form: '吃的' });
  });

  it('knows when something is wrong', () => {
    for (const text of ['我家猫两天没吃东西了', '我爸住院了', '我被裁员了'])
      expect(read(text, NOW)).toMatchObject({ mood: 'bad', grave: true });
    expect(read('我考上研究生了', NOW)).toMatchObject({ mood: 'good', grave: false });
  });
});

describe('the subject', () => {
  it.each([
    ['狗有多少颗牙', '狗的牙'],
    ['一把伞有几根', '一把伞'],
    ['北京离上海多远', '北京离上海的距离'],
    ['世界上最高的山是什么', '世界上最高的山'],
    ['武则天叫什么名字', '武则天'],
    ['乌龟能活多久', '乌龟'],
    ['剩菜能放几天', '剩菜'],
  ])('of %s is %s', (text, S) => {
    expect(read(text, NOW).S).toBe(S);
  });

  it('of a thing lost or broken is the thing', () => {
    const noun = (text: string) => read(text, NOW).noun;
    expect(noun('我的雨伞找不到了')).toBe('雨伞');
    expect(noun('我家冰箱坏了')).toBe('冰箱');
  });
});

describe('work', () => {
  const work = (text: string) => read(text, NOW).work;

  it.each([
    ['29 个同学，每组坐 6 个，要几组', '5 组'],
    ['20 以内有多少个质数', '8 个'],
    ['50 以内有几个偶数', '25 个'],
    ['3.5*12', '42'],
  ])('works out %s', (text, answer) => {
    expect(work(text)).toMatchObject({ of: 'sum', x: { answer } });
  });

  it('finds the line of the file that is to be changed', () => {
    expect(work('把 config.json 里的名字改成 Lee')).toMatchObject({
      of: 'file',
      x: { exists: true, at: 2, was: 'World', to: 'Lee' },
    });
    expect(work('README 里的 Hello 换成 Hi')).toMatchObject({
      of: 'file',
      x: { file: 'README.md', exists: true, was: 'Hello', to: 'Hi' },
    });
    expect(work('settings.yaml 里的端口改成 80')).toMatchObject({ x: { exists: false } });
  });

  it('puts the sentence given another way, and leaves what it says', () => {
    const w = work('把「这道菜太咸了，根本没法吃」说得客气一点');
    expect(w).toMatchObject({ of: 'text', x: { given: { act: '抱怨' } } });
    const blunt = work('帮我把「你做的饭太难吃了」说得客气一点');
    expect(JSON.stringify(blunt)).toContain('不太合我的口味');
  });

  it('says less about a person than about a dish', () => {
    const late = JSON.stringify(work('把「你怎么又迟到了」说得委婉一点'));
    expect(late).toContain('最近迟到');
    expect(late).not.toMatch(/支持你们|感谢您的反馈|口味/);
  });

  it.each([
    ['一年有多少个周末', '52 个周末，多 1 天'],
    ['8:15 出发，11:58 到，路上多久', '3 小时 43 分钟'],
    ['350 的百分之十二是多少', '42'],
  ])('works out %s', (text, answer) => {
    expect(work(text)).toMatchObject({ of: 'sum', x: { answer } });
  });

  it.each([
    ['帮我写个请假条，明天上午要去看牙', /明天上午/, /看牙/],
    ['写一条朋友圈，今天爬山看到了日出', /今天/, /日出/],
    ['帮我给房东写条消息，说下个月要搬走', /下个月/, /搬走/],
  ])('has a piece within three steps: %s', (text, when, what) => {
    for (const id of ENTRY_IDS) {
      const first = steps(id, text, 3).map(said).join('\n');
      expect(first, id).toMatch(when);
      expect(first, id).toMatch(what);
    }
  });

  it('starts from what was asked on every page', () => {
    for (const [text, word] of [
      ['把 config.json 里的端口改成 3000', /config\.json|3000|8000|端口/],
      ['29 个同学，每组坐 6 个，要几组', /29|5 组|6/],
      ['帮我把「你做的饭太难吃了」说得客气一点', /难吃|口味|客气/],
      ['写一个检查密码的程序', /密码|is_strong|8 位|12345678/],
    ] as const)
      for (const id of ENTRY_IDS)
        expect(
          steps(id, text, 6).filter((s) => word.test(said(s))).length,
          `${id}: ${text}`,
        ).toBeGreaterThanOrEqual(3);
  });
});

describe('the first three minutes', () => {
  it.each(ENTRY_IDS)('%s starts plainly', (id) => {
    for (const text of ['为什么天是蓝的', '15 个苹果每袋装 4 个，要几袋', '猫为什么怕黄瓜'])
      expect(steps(id, text, 2).every((s) => s.flat)).toBe(true);
  });

  it('says nothing that makes light of bad news', () => {
    for (const id of ENTRY_IDS)
      for (const s of steps(id, '我家狗今天不肯吃饭', 20))
        expect(said(s)).not.toMatch(/挺好|恭喜|有意思|哈哈|小玩笑/);
  });
});

describe('an hour of it', () => {
  // The steps come further apart the longer it goes on; some 140 of them make an hour.
  const hour = (id: EntryId, text: string) => {
    const out: (Step & { at: number })[] = [];
    let t = 0;
    for (const s of think(text, { ...mindOf(id), seed: 5, clock: () => new Date(START + t) })) {
      if (t > 3_600_000) break;
      out.push({ ...s, at: t / 1000 });
      t += 10_000 + out.length * 220;
    }
    return out;
  };
  const bare = (s: Step) => said(s).replace(/\d+/g, '#');

  it.each(ENTRY_IDS)('%s does not go round in circles', (id) => {
    for (const text of ['猫为什么怕黄瓜', '把 config.json 里的端口改成 3000', '要不要读研']) {
      const all = hour(id, text);
      expect(all.length).toBeGreaterThan(90);
      expect(new Set(all.map(bare)).size / all.length, `${id}: ${text}`).toBeGreaterThan(0.95);
    }
  });

  it.each(ENTRY_IDS)('%s takes back what it said every five minutes', (id) => {
    const back = hour(id, '猫为什么怕黄瓜').filter((s) => s.from.startsWith('推翻了'));
    expect(back.length).toBeGreaterThanOrEqual(9);
    for (const [i, s] of back.entries())
      if (i) expect(s.at - (back[i - 1]?.at as number)).toBeGreaterThan(180);
  });

  it.each(ENTRY_IDS)('%s leaves the question, and gets to many others', (id) => {
    const all = hour(id, '猫为什么怕黄瓜');
    const hops = all.filter((s) => /^(?:说到了|前面说到的)/.test(s.from));
    expect(hops[0]?.at).toBeGreaterThanOrEqual(180);
    expect(hops.length).toBeGreaterThanOrEqual(8);
  });

  it.each(ENTRY_IDS)('%s goes easy on bad news however long it takes', (id) => {
    for (const s of hour(id, '我家狗今天不肯吃饭').slice(0, 60))
      expect(said(s)).not.toMatch(/恭喜|哈哈|小玩笑/);
  });
});

describe('what is quoted of a message', () => {
  // Nothing short could be cut out of this one, so it is spoken of as 做这件事.
  it.each(ENTRY_IDS)('%s puts no words in his mouth', (id) => {
    for (let seed = 1; seed < 5; seed++)
      expect(
        steps(id, '怎样查我的手机容量用在哪里', 40, seed)
          .map((s) => `${s.title ?? ''}${s.text}`)
          .join('\n'),
      ).not.toContain('「做这件事」');
  });
});
