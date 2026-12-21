// What a message is read as, the pieces taken from it, and what can be worked out or written for
// it, for the turns of phrase that used to be read wrong.
import { describe, expect, it } from 'vitest';
import { opening, stands, through, verbatim } from '../../src/ways/gate.ts';
import { read } from '../../src/ways/read.ts';
import { piece } from '../../src/ways/work/piece.ts';
import { programFor } from '../../src/ways/work/snippets.ts';
import { solve } from '../../src/ways/work/solve.ts';

const NOW = new Date('2026-03-04T10:00:00+08:00');

describe('the gate', () => {
  const q = '如何提高在办公室里工作的效率';
  it.each([
    ['效率', 'noun', true],
    ['工作的', 'noun', false],
    ['的效率', 'noun', false],
    ['公室', 'noun', false],
    ['如何提高', 'noun', false],
    ['提高在', 'verb', false],
  ] as const)('%s as a %s: %s', (piece, place, ok) => expect(stands(piece, q, place)).toBe(ok));
  it('lets no mark, no clause and no half of a doubled word through', () => {
    expect(stands('「效率」', '「效率」', 'noun')).toBe(false);
    expect(stands('修好了的车', '修好了的车', 'noun')).toBe(false);
    expect(stands('方', '方方面面', 'noun')).toBe(false);
  });
  it('turns the piece to the one who tells it', () => {
    expect(through('我妈总催我结婚', '我妈总催我结婚', 'claim')).toBe('他的妈妈总催他结婚');
    expect(through('天黑了', '天黑了', 'claim')).toBe('天黑');
  });
  it('closes every mark it opens', () => {
    expect(verbatim('把"星星"换成“月亮”')).toBe('「把『星星』换成『月亮』」');
    expect(verbatim('他说「今天先这样吧，剩下的等明天再说，反正也不急', 12)).not.toMatch(/『/);
    expect(opening('先写「这件事」的经过', 7)).toBe('先写这件事的');
  });
});

describe('what is asked for', () => {
  it.each([
    ['给我的花店想五个名字', 'write'],
    ['帮我写一条请大家带伞的群通知', 'write'],
    ['把下面这段缩短：今天的会议因为人没有到齐所以改到明天上午再开', 'edit'],
    ['给项目加一个退出按钮', 'edit'],
    ['潮汐的成因', 'what'],
    ['小区垃圾分类方案', 'write'],
    ['介绍一下榫卯结构', 'what'],
    ['玻璃是怎么来的', 'why'],
    ['何谓通货膨胀', 'what'],
    ['电脑是否需要每天关机', 'should'],
    ['shell 读取文件最后一行', 'code'],
    ['可以帮我写几句开场白吗', 'write'],
    ['用英语怎么说「下雨了」', 'edit'],
    ['打印机无法连接到电脑', 'how'],
    ['嗓子疼', 'tell'],
  ])('%s is %s', (q, want) => expect(read(q, NOW).want).toBe(want));

  it.each([
    ['以下内容输出日语：本店周一休息', 'edit', 'translate'],
    ['请译成英文：门口请勿停车', 'edit', 'translate'],
    ['给我五个英文关键词，描述一间海边的书店', 'write', '英文关键词'],
    ['提取下面这段话的关键词：旧小区加装电梯，邻里协商是难点', 'write', '关键词'],
    ['我在开会，写一条微信自动回复', 'write', '自动回复'],
    ['通知住户明天检修电梯，发群里', 'write', '通知'],
    ['用 React 实现一个可以缩放的图片组件', 'code', '功能'],
    ['开发一个记账的小程序', 'code', '功能'],
    ['青岛有没有修老相机的店', 'is', 'exists'],
    ['有没有能批量改文件名的软件', 'is', 'exists'],
    ['记账的软件有没有免费的', 'is', 'exists'],
  ])('%s wants %s, %s', (q, want, form) =>
    expect([read(q, NOW).want, read(q, NOW).form]).toEqual([want, form]),
  );
  it.each([
    ['用英文写一个关于灯塔的故事', 'translate'],
    ['这几个关键词是什么意思', '关键词'],
    ['怎么实现财务自由', '功能'],
    ['喝醋有没有用', 'exists'],
    ['这个药有副作用吗', 'exists'],
  ])('%s is no %s', (q, form) => expect(read(q, NOW).form).not.toBe(form));

  it('says less where no piece can be cut out', () => {
    const r = read('对于刚毕业的人来说在大城市和小城市之间到底应该怎么去选才不会后悔', NOW);
    expect(r.act).toBe('做这件事');
    expect(r.S).not.toMatch(/^[的了把被和在是]|[的了把被和在是]$/);
  });
  it('keeps only whole words of what was settled', () => {
    expect(read('帮我把这一列转换成一个字符串', NOW).conds).toEqual([]);
    expect(read('写一篇游记，要求语气轻松，500 字以内', NOW).conds.join()).toMatch(/500 字以内/);
  });
});

describe('what is done', () => {
  it.each([
    ['宽带账号怎么注销', '注销宽带账号'],
    ['毛笔字怎么写得好看', '写毛笔字'],
    ['养老金是怎么计算的', '计算养老金'],
    ['把照片一张张洗出来装进相册，怎么做', '做这件事'],
  ])('%s: %s', (q, act) => expect(read(q, NOW).act).toBe(act));
  it.each([
    ['我打算开一家花店，帮我写一篇选址分析', '选址分析'],
    ['写一份毕业论文的致谢', '致谢'],
    ['给我写一段 200 字 要详细', ''],
  ])('%s is to be a %s', (q, form) => expect(read(q, NOW).form).toBe(form));
});

describe('what is wanted, and of what', () => {
  it.each([
    ['列举一些常绿的树，要求写出产地', 'fact', 'thing', '常绿的树'],
    ['社区运动会方案，包括时间和分工', 'write', '方案', '社区运动会'],
    ['我舅舅查出了骨质疏松，想了解一下', 'what', 'term', '骨质疏松'],
    ['缓存什么时候会失效', 'fact', 'thing', '缓存'],
    ['室友的孩子吃饭磨蹭怎么引导', 'how', 'trouble', '室友的孩子吃饭磨蹭'],
    ['简述齿轮传动的优缺点', 'what', 'term', '齿轮传动'],
    ['《水浒传》里的鲁智深是个什么样的人', 'what', 'term', '《水浒传》里的鲁智深'],
  ])('%s: %s, %s, of %s', (q, want, form, topic) =>
    expect(read(q, NOW)).toMatchObject({ want, form, topic }),
  );
  it.each([
    ['可不可以帮我想一个宠物店的名字', 'write'],
    ['给我出四道分数加减的题', 'write'],
    ['帮孩子出一份口算卷', 'write'],
  ])('%s is a thing to do: %s', (q, want) => expect(read(q, NOW).want).toBe(want));
  it.each([
    ['物理里的 Δ 代表什么', 'Δ'],
    ['π 是什么意思', 'π'],
    ['编程里 API 是什么意思', 'API'],
  ])('%s asks what %s stands for', (q, topic) => expect(read(q, NOW).topic).toBe(topic));
  it('says each thing that is to go in only once', () => {
    const x = piece(read('写一篇实习体会，说说我的实习体会', NOW));
    expect(new Set(x.slots).size).toBe(x.slots.length);
  });
});

describe('sums', () => {
  it.each([
    ['早上 8 点到下午 5 点，中间休息一个半小时，一天干多久', '7 小时 30 分钟'],
    ['晚上十一点半睡，早上七点起，睡了几个小时', '7 小时 30 分钟'],
    ['9 点到 6 点是几个小时', '9 小时'],
    ['我 1990 年出生，今年多大', '36 岁'],
    ['2000 年出生的人 2035 年多大', '35 岁'],
    ['一盒牛奶 250 毫升，12 盒一共多少升', '3 升'],
    ['每天走 3 公里，20 天一共走多少公里', '60 公里'],
    ['两百块打八五折多少钱', '170 块'],
  ])('%s: %s', (q, answer) => expect(solve(q, NOW)?.answer).toBe(answer));
  it.each([
    '房租一个月 3000，押一付三，中介费半个月，第一次要交多少',
    '早上 8 点出门，路上 40 分钟，开会 2 小时，几点能到家',
    '一箱 24 瓶，扣掉碎的，还剩多少瓶',
  ])('leaves alone what it cannot use every number of: %s', (q) =>
    expect(solve(q, NOW)).toBeUndefined(),
  );
});

describe('what is missing', () => {
  const lost = (q: string) => {
    const w = read(q, NOW).work;
    return w?.of === 'text' ? (w.x.lost ?? '') : '';
  };
  it.each([
    ['麻烦翻译一下', '原文'],
    ['照着写一篇', '原文'],
    ['这道题怎么做', '那道题'],
    ['这段代码哪里不对', '那段代码'],
    ['麻烦润色一下', '润色'],
    ['帮我校对一下我的周报', '周报'],
  ])('%s: asks for %s', (q, what) => expect(lost(q)).toContain(what));
  it.each([
    '翻译一下：good morning',
    '这道题我想了很久，为什么答案是 3',
    '这个周末去哪玩',
    '帮我写一首诗',
    '帮我写一份周报',
  ])('%s has what it needs', (q) => expect(lost(q)).toBe(''));
});

describe('programs', () => {
  it.each([
    ['写一个判断闰年的函数', 'is_leap'],
    ['用 python 写个二分查找', 'search'],
    ['写个脚本统计订单', 'count_orders'],
    ['写一段代码批量压缩文件夹里的图片', 'compress_images'],
    ['用 java 把日期转换成星期几', 'convertDate'],
    ['用 C 语言统计订单', 'count_orders'],
  ])('%s: %s', (q, fn) => expect(programFor(q)?.fn).toBe(fn));
  it('are written in the language asked for, or not at all', () => {
    const made = (q: string) => programFor(q)?.made?.[0] ?? 'py';
    expect(made('用 Java 写一个停车计费的类')).toBe('java');
    expect(made('写个 JavaScript 函数把数组去重')).toBe('js');
    expect(made('C++ 实现一个通讯录')).toBe('cpp');
    expect(made('写一段代码把数组去重')).toBe('py');
    expect(programFor('用 Kotlin 写一个倒计时')).toBeUndefined();
  });
  it('frames what it cannot write, and names it after what was asked', () => {
    const x = programFor('写一个 JavaScript 函数，把数组倒过来');
    expect(x?.name).toBe('把数组倒过来');
    expect(x?.good.flat().join('')).not.toContain('[1, 2]');
    expect(x?.idea).not.toContain('一个一个');
    expect(programFor('用 C 语言实现一个栈')?.made?.[0]).toBe('c');
  });
  it('writes a query in the words of the message', () => {
    const x = programFor('写个 SQL，找出每个班级分数最低的学生');
    expect(x?.lines.join('\n')).toContain('SELECT 班级, MIN(分数)');
    expect(x?.name).toBe('查每个班级分数最低的学生');
  });
});
