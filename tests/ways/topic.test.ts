// What a message is about, how it is read where it used to be taken for something else, and whether
// the steps of the first minutes speak of it.
import { describe, expect, it } from 'vitest';
import { print } from '../../scripts/think.ts';
import { ENTRY_IDS } from '../../src/data/ids.ts';
import { read } from '../../src/ways/read.ts';
import { topicOf } from '../../src/ways/topic.ts';

const NOW = new Date('2026-03-04T10:00:00+08:00');

describe('what a message is about', () => {
  it.each([
    ['写一篇 600 字的文章，谈谈旧衣服回收的好处', '旧衣服回收'],
    ['老式座钟里的摆锤有什么用', '摆锤'],
    ['为什么加油站都有便利店', '加油站'],
    ['关于小区养鸡的投诉信怎么写', '小区养鸡'],
    ['我们公司下个月搬家，写一份搬迁通知', '搬迁'],
    ['《山海经》讲了什么', '《山海经》'],
    ['Java 里的接口和抽象类怎么选', 'Java 里的接口'],
    ['第三周的实验报告', '实验'],
    ['早上在河边看见一只翠鸟站在木桩上', '翠鸟'],
    ['风格轻松一点，介绍一下厨房收纳', '厨房收纳'],
    ['小猫不肯喝水怎么办', '小猫'],
  ])('%s: %s', (text, topic) => expect(topicOf(text).text).toContain(topic));

  it.each(['你好', '第八周', '请问一下'])('%s: nothing', (text) =>
    expect(topicOf(text).text).toBe(''),
  );

  // The whole of a name, where the dictionary has only parts of it.
  it.each([
    ['双方网站的备案怎么合并', '双方网站'],
    ['酶的活性位点是怎么发现的', '酶的活性位点'],
    ['关于浙二医院挂号的流程', '浙二医院挂号'],
    ['作为一名新老师，怎么和学生家长沟通', '学生家长沟通'],
    ['世界上最深的湖是哪个', '湖'],
    ['一元一次方程怎么讲给孩子听', '一元一次方程'],
    ['随机抽取幸运观众的小工具', '幸运观众'],
    ['Nature Climate Change 这本期刊怎么样', 'Nature Climate Change'],
    ['在高温条件下轮胎为什么容易爆', '轮胎'],
    ['陶瓷杯裂了还能用吗', '陶瓷杯'],
    ['以星期为单位统计快递数量', '快递'],
    ['修完旧冰箱以后要等多久', '旧冰箱'],
    ['打印机打不开文件怎么办', '打印机'],
    ['写三条，活泼一点的早餐店文案', '早餐店'],
    ['NullPointerException: name is null 怎么回事', 'NullPointerException'],
    ['合肥有没有修旧钢琴的店', '旧钢琴'],
    ['列出二十家民宿和民宿的电话', '民宿'],
  ])('%s is of %s, and sure', (text, topic) => {
    const t = topicOf(text);
    expect(t.text).toContain(topic);
    expect(t.sure).toBe(true);
  });

  // Nothing is said of a topic that may be cut badly, or that says nothing.
  it.each([
    '统计这一列里每个值的数量',
    '写几句容易引起共鸣的歌词',
    '输出指定位置上的内容',
    '你还能正常工作吗',
    '帮我改一下那种说法',
  ])('%s: not sure', (text) => {
    expect(topicOf(text).sure && topicOf(text).text).toBeFalsy();
    const r = read(text, NOW);
    expect(r.topic).toBe('');
    expect([text, '这件事', '这个问题', '这句话', '歌词']).toContain(r.S);
  });
});

describe('what is asked for', () => {
  it.each([
    ['周六想带爷爷出去走走，去哪好', 'pick'],
    ['以后叫我阿满', 'do'],
    ['给镇上的豆腐店写一句宣传语', 'write'],
    ['夸一夸我们楼的保洁阿姨', 'write'],
    ['写一份本周的仓库工作总结', 'write'],
    ['洗衣机一直漏水怎么处理', 'how'],
    ['用 SQL 查出去年没有续费的会员', 'code'],
    ['用 Kotlin 写一个番茄钟', 'do'],
    ['请扮演一名导游，带我逛一遍菜市场', 'do'],
    ['nginx 启动太慢怎么优化', 'how'],
  ])('%s is %s', (text, want) => expect(read(text, NOW).want).toBe(want));

  it('writes of what happened, and not of how it is to be told or of who is to read it', () => {
    for (const id of ENTRY_IDS)
      expect(print(id, '写给房东的道歉信，态度诚恳，150 字以内', 180, 3), id).not.toMatch(
        /(?:态度诚恳|150 字以内|房东)(?:这件事|是我)/,
      );
  });

  it('names a thing without the 用 of what it is cleaned with', () => {
    expect(read('锅底的黑垢用什么洗', NOW).S).toBe('锅底的黑垢');
  });

  it('gives no advice for a reason', () => {
    for (const id of ENTRY_IDS)
      expect(print(id, '为什么燕子秋天要搬家', 180, 5), id).not.toMatch(/箱子|先扔/);
  });

  it.each([
    ['协和医院怎么样', /保修期|拿尺子|发明|包装|说明书/],
    ['宇宙有没有边', /学名|保修|厂家|包装盒/],
    ['台风为什么有名字', /厂家|保修|拉丁文|包装盒/],
  ])('says of %s only what suits it', (q, not) => {
    for (const id of ENTRY_IDS)
      for (const seed of [1, 2, 3])
        expect(print(id, q, 180, seed), `${id} ${seed}`).not.toMatch(not);
  });

  it('lists as many steps as it says there are', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const said = print('gemini', '旧毛衣起球怎么去掉', 180, seed);
      const m = said.match(/(?:分|需要) ?(\d+) ?步：([^。]+)。/);
      if (m) expect(m[2]?.split('、').length, m[0]).toBe(Number(m[1]));
    }
  });

  it('runs no Python over a question about another language', () => {
    expect(print('claudecode', 'Rust 的生命周期怎么理解', 180, 4)).not.toMatch(
      /python3|\.py\b|pytest/,
    );
  });

  it('asks nobody out over an object of a program', () => {
    for (const id of ENTRY_IDS)
      expect(print(id, 'C++ 的对象是在什么时候析构的', 180, 2), id).not.toMatch(
        /伴侣|配偶|约会|对象也在看|表白|分手/,
      );
  });
});

describe('the first three minutes', () => {
  const ASKED: [string, RegExp][] = [
    ['为什么加油站都有便利店', /加油站|便利店/],
    ['写一篇 600 字的文章，谈谈旧衣服回收的好处', /旧衣服|回收/],
    ['木地板起泡怎么修', /木地板|起泡/],
    ['智能手表里的陀螺仪是什么', /陀螺仪|智能手表/],
    ['要不要给阳台封窗', /阳台|封窗/],
    ['推荐几种适合放在办公桌上的植物', /植物|办公桌/],
  ];
  it.each(ENTRY_IDS)('are spent on what was asked by %s, half of them at least', (id) => {
    const of = ASKED.map(([text, word], i) => {
      const steps = print(id, text, 180, i + 1)
        .split(id === 'deepseek' ? /\n+/ : id === 'claudecode' ? /\n(?=[^$>\s])/ : /\n(?=# )/)
        .slice(1);
      return steps.filter((s) => word.test(s)).length / steps.length;
    });
    expect(of.reduce((a, b) => a + b) / of.length).toBeGreaterThan(0.5);
  });
});

describe('what is not sure, and what is no joke', () => {
  it('says the words of the message where it cannot say what they are about', () => {
    const q = '阳台地砖空鼓怎么处理';
    expect(read(q, NOW).topic).toBe('');
    for (const id of ENTRY_IDS) expect(print(id, q, 180, 3), id).toContain('阳台地砖空鼓');
  });
  it('says nothing light of what somebody is ill with', () => {
    for (const q of ['红斑狼疮是什么', '我舅舅查出了骨质疏松，想了解一下'])
      for (const id of ENTRY_IDS)
        for (const seed of [1, 2, 3])
          expect(print(id, q, 180, seed), `${id} ${q}`).not.toMatch(
            /最容易的|举一个例子|水果|打完赌|有什么用|三句话就能|撒娇/,
          );
  });
  it('asks no beginning and no end of a few words', () => {
    for (const id of ENTRY_IDS)
      expect(print(id, '给我三个关键词，描述一条冬天的老街', 180, 4), id).not.toMatch(
        /先问候|谨以此|坐直|三部分|没有提供要素/,
      );
  });
  it('counts the teeth, and does not say how often to brush them', () => {
    expect(read('人一共有多少颗牙', NOW).topic).toBe('人的牙');
    for (const seed of [1, 2, 3])
      for (const id of ENTRY_IDS)
        expect(print(id, '人一共有多少颗牙', 180, seed), id).not.toMatch(/早晚|颗牙，这个/);
  });
  it('says of nobody that he is a word', () => {
    for (const seed of [1, 2, 3, 4])
      expect(print('chatgpt', '如何评价《水浒传》里的林冲', 180, seed)).not.toMatch(
        /林冲的意思|林冲是大家常说/,
      );
  });
  it('leaves no hole where nothing is said of what to do', () => {
    for (const seed of [1, 2, 3, 4, 5, 6])
      expect(print('claudecode', '烘干机转不动怎么办', 180, seed)).not.toMatch(
        /把录下来|看能不能接着做|限时 10 分钟，/,
      );
  });
});
