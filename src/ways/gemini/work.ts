// Gemini, when there is something to work out, write, change or put differently: it checks the
// result against every other way to take it, and each way is a step of the plan.
import type { Kit, Part, Step } from '../kit.ts';
import type { Reading } from '../read.ts';
import type { Site } from '../work/file.ts';
import type { Work } from '../work/index.ts';
import type { Snippet } from '../work/snippet.ts';
import type { Solved } from '../work/solved.ts';
import { text } from './text.ts';

/** The plan as it stands: steps done, and steps in all. */
export interface Count {
  done: number;
  total: number;
  sites: number;
}

const on = (title: string, text: string, from: string, more: Partial<Step> = {}): Step => ({
  title,
  text,
  from,
  kin: 'topic',
  ...more,
});
const flat = (title: string, text: string, from: string, more: Partial<Step> = {}) =>
  on(title, text, from, { flat: true, ...more });
/** As many of these as the plan has steps; the last is always among them. */
export const stages = (all: string, n: number): string => {
  const xs = all.split('、');
  return [...xs.slice(0, Math.min(n, xs.length) - 1), xs.at(-1)].join('、');
};
const percent = (n: Count) => `${Math.floor((100 * n.done) / n.total)}%`;

function* sum(_r: Reading, k: Kit, x: Solved, n: Count): Part {
  yield flat(
    k.one('plan title', ['制定研究计划', '拟定步骤', '规划计算']),
    k.one('plan', [
      `我把这道题分成 ${n.total} 步：${stages('提取条件、列式、计算、验算、撰写说明', n.total)}。预计不需要很久。`,
      `课题是${x.name}，共 ${n.total} 步，先确认数字的来源，再计算，最后复核。`,
      `${x.name}的研究计划已生成，一共 ${n.total} 步，其中计算占 1 步。`,
    ]),
    '原话里的数',
    {
      tools: [{ name: '正在研究', arg: `${n.sites} 个网站` }],
    },
  );
  yield flat(
    k.one('count', ['计算', '列式计算', '得出结果']),
    `${k.one('from', ['提取到的条件可以列成', '根据原话列式', '算式为'])} ${x.shown}，结果是 ${x.out}，也就是${/^\d/.test(x.answer) ? ' ' : ''}${x.answer}。${k.one('left', ['前三步已完成，只剩验算。', '结果与口算一致，进入验算。', '数值已记入报告，其余步骤用于说明它。'])}`,
    x.shown,
  );
  n.done = 3;
  const slips = x.slips
    .map((s, i) => [s, i] as const)
    .sort((a, b) => ((a[1] + 2) % x.slips.length) - ((b[1] + 2) % x.slips.length))
    .map(([s]) => s);
  const rows: string[] = [`按原题，${x.answer}`];
  for (const [i, s] of slips.entries()) {
    rows.push(`按「${s.on}」，${s.alt}`);
    n.total += 1;
    yield on(
      `统一「${s.on}」的口径`,
      `${k.one('lead', [
        `验算时发现，「${s.on}」有另一种读法。`,
        `不同年级的教材对「${s.on}」要求不同。`,
        `检索到的同类题里，「${s.on}」单独算作一问。`,
        `「${s.on}」的处理方式没有统一规定。`,
        `「${s.on}」在题目里没有写明，资料建议先写明再计算。`,
        `我检索了「${s.on}」，有一半的题解把它写进答案，另一半写在页脚。`,
        `复核意见提到「${s.on}」。`,
      ])}按这一种，${s.alt}。${k.one('added', [`我在计划里加了一步，现在一共 ${n.total} 步。`, `计划增至 ${n.total} 步。`, `这也算一个结果，我为它单列一步，第 ${n.total} 步。`, '原来的结果仍然有效，两个结果都要写进报告。'])}`,
      `${x.answer}：${s.on}`,
    );
    if (i === 0)
      yield flat(
        k.one('cross', ['交叉验证', '独立复算', '核对得数']),
        `${k.one('tool', ['我换了一种工具重新计算，', '由另一个检索流程独立计算，', '改用第二种方法，'])}${x.flats.at(-1)}。${k.one('same', ['与之前的结果一致，验算这一步完成。', '两次结果相同，我把它们分别列为两个来源。', '得数没有变化，可信度上调一级。'])}`,
        x.answer,
      );
    if (i === 1) {
      n.done = 4;
      yield on(
        k.one('table', ['汇总各种口径', '整理结果表', '列出全部结果']),
        `目前的结果整理成了表格：${rows.join('；')}。${k.one('rows', [`一共 ${rows.length} 行，每一行都是对的，我正在确认哪一行是用户要的。`, `${rows.length} 行之间没有矛盾，也没有一行能代替另一行。`, `表格有 ${rows.length} 行，题目只要一行，我按字数从少到多排了序。`])}`,
        `${rows.length} 种读法`,
      );
    }
  }
  const alike = Math.round(n.sites / 3);
  yield* k.few(
    'sum end',
    [
      () =>
        on(
          '核对原始数据',
          `${x.shown} 里的数字都来自用户，没有第二个来源。按研究规范，单一来源的数据应标注「未经核实」。我已标注，字号与得数相同。`,
          '原话里的数',
        ),
      () =>
        on(
          '评估误差',
          `误差为 0。资料要求说明误差的来源，我没有找到误差，也就没有来源可写，这一栏目前写的是「原因不明」。`,
          x.answer,
        ),
      () =>
        on(
          '统计所用工具',
          `同样的计算，${alike} 个网站用计算器，${Math.max(2, n.sites - alike - 4)} 个用笔，4 个写「显然」。写「显然」的那几个，得数各不相同。`,
          x.shown,
        ),
      () =>
        on(
          '撰写方法说明',
          `方法一节需要说明为什么用 ${x.shown}。理由写了半页，最后一句是「因为题目是这样问的」。我把最后一句移到了最前面，后面半页暂时保留。`,
          x.shown,
        ),
      () =>
        on(
          '更新研究进度',
          `完成 ${n.done} 步，一共 ${n.total} 步，进度 ${percent(n)}。计算本身用了 1 步，其余的都在确认算的是不是这个。`,
          '计划的步数',
        ),
      () =>
        on(
          '查找同类题',
          `我检索到 ${Math.round(n.sites / 3)} 道同类题，数字不同，问法相同，答案都只写了一行。我联系不上写答案的人，无法确认他们是想清楚了，还是没有想。`,
          x.shown,
          {
            tools: [{ name: '正在查阅', arg: `${x.name} 应用题` }],
          },
        ),
      () =>
        on(
          '阶段性结论',
          `本报告的阶段性结论是${/^\d/.test(x.answer) ? ' ' : ''}${x.answer}，适用范围是：题目没有别的意思。题目有没有别的意思，已列为下一阶段的课题。`,
          x.answer,
        ),
    ],
    3,
  );
}

function* code(_r: Reading, k: Kit, x: Snippet, n: Count): Part {
  yield flat(
    k.one('plan title', ['制定研究计划', '拟定步骤', '规划任务']),
    k.one('plan', [
      `我将分 ${n.total} 步完成${x.name}：${stages('查阅规则、编写代码、运行测试、复核、撰写说明', n.total)}。`,
      `任务是${x.name}，计划 ${n.total} 步。编写代码占 1 步，其余用于确认这 1 步。`,
      `${x.name}的研究计划共 ${n.total} 步，先查别人怎么写，再写，再查别人会怎么说。`,
    ]),
    `原话要的是${x.name}`,
    {
      tools: [{ name: '正在研究', arg: `${n.sites} 个网站` }],
    },
  );
  yield flat(
    k.one('rule', ['查阅规则', '收集做法', '完成代码']),
    `${k.one('same', ['各个来源对做法的描述一致：', '做法只有一种，没有争议：', '综合各方资料，'])}${x.idea}。${k.one('named', [`代码 ${x.lines.length} 行，函数命名为 ${x.fn}，这一步完成。`, `据此写成 ${x.lines.length} 行，命名为 ${x.fn}，进度符合预期。`, `${x.fn} 共 ${x.lines.length} 行，已存档，下面的步骤不会再改动它。`])}`,
    x.idea,
  );
  n.done = 2;
  for (const [i, t] of x.traps.entries()) {
    n.total += 1;
    const a = Math.round(n.sites * 0.6);
    yield on(
      `${k.one('head', ['核对', '检索', '测试', '评估'])}「${t.on}」`,
      `${k.one('sitesSay', [
        `「${t.on}」在 ${a} 份教程里列为「常见错误」，在另外 ${n.sites - a} 份里列为「进阶内容」。`,
        `我检索了「${t.on}」，排在第一的文章标题是「你写错了」，正文里的代码也错了。`,
        `资料对「${t.on}」的处理分两派，一派直接报错，一派假装没有发生。`,
        `${a} 个网站的示例代码没有处理「${t.on}」，${n.sites - a} 个处理了，处理的结果不完全相同。`,
        `我用 ${t.input} 测试了收集到的代码，${a} 份出错，其中 ${Math.round(a / 2)} 份的作者在评论区里说过「在我这里没有问题」。`,
        `关于「${t.on}」，最早的提醒写于 2011 年，下面有 ${n.sites} 条回复，多数是「谢谢」，没有人说改了没有。`,
      ])}${t.why}。${k.one('listed', [`我把「${t.on}」列为单独的一步，计划增至 ${n.total} 步。`, `计划因此加了 1 步，现在是 ${n.total} 步。`, `这一项单独成为一步，排在第 ${n.total - 1}，后面还有报告。`])}`,
      `${x.fn} 碰到 ${t.on}`,
    );
    if (i === 0)
      yield flat(
        k.one('adopt', ['采用修正后的写法', '更新代码', '修订第 1 版']),
        `采用 ${t.fix.trim()}。用 ${t.input} 验证，结果是 ${t.want}，${k.one('agrees', ['与规则一致。', '符合预期，代码版本升为 2。', '验证通过，原来的写法移入附录。'])}`,
        t.on,
      );
    else
      yield on(
        k.one('edge title', ['评估边界', '查找标准', '记录未定事项']),
        `${t.open}。${k.one('edge', [
          '两种处理方式各有一份官方文档支持，是同一家的文档，发布时间相差三年。',
          '我把这一点提交给另一个检索流程判断，它建议询问用户。我已把「询问用户」列为一步，排在报告之后。',
          '我检索了有没有相关标准，找到一份 1987 年的草案，状态是「征求意见中」。我已提交意见。',
          '我把这个问题翻译成 6 种语言检索，6 种语言的网页都写着「视情况而定」，措辞高度一致。',
          '没有找到统一的答案。我先在报告里写明「本报告不讨论这一点」，并为它留了一章。',
        ])}`,
        t.fix.trim(),
      );
  }
  const half = Math.round(n.sites / 2);
  yield* k.few(
    'code end',
    [
      () =>
        on(
          '评估兼容性',
          `我核对了 3 个版本的运行环境，前两个没有问题，第三个还没有发布。我把第三个标注为「预计兼容」，依据是前两个。`,
          `${x.fn} 的运行环境`,
        ),
      () =>
        on(
          '核对引用许可',
          `参考过的 ${half} 个网站里，有 ${half - 3} 个没有说明代码能不能使用。我写的 ${x.lines.length} 行和它们有 1 行相同，是第一行。第一行只能这样写，我先注明「独立完成」。`,
          `${x.lines.length} 行代码`,
        ),
      () =>
        on(
          '统计命名习惯',
          `这类函数的名字，资料里有 6 种写法，${x.fn} 排第 4。排第 1 的更短，但是它在其他资料里是另一个意思。我保留现在的名字，并准备了一段 200 字的说明。`,
          `函数名 ${x.fn}`,
        ),
      () =>
        on(
          '测算阅读成本',
          `读完 ${x.lines.length} 行代码约需 ${x.lines.length * 4} 秒，读完说明约需 3 分钟。用户可能只读前者。我把说明里最重要的一句移进代码，它现在是注释，按惯例会被跳过。`,
          `${x.lines.length} 行代码`,
        ),
      () =>
        on(
          '比较编程语言',
          `同一个${x.name}，我找到了 14 种语言的版本，最短的 1 行，最长的 120 行。长的那一份有 90 行是许可证，我先引用许可证。`,
          x.name,
          {
            tools: [{ name: '正在查阅', arg: `${x.name} 代码` }],
          },
        ),
      () =>
        on(
          '更新研究进度',
          `完成 ${n.done} 步，一共 ${n.total} 步，进度 ${percent(n)}。代码已经可以运行，报告还不能，因为「可以运行」没有定义。`,
          '计划的步数',
        ),
      () =>
        on(
          '统计运行次数',
          `按每天运行一次估算，${x.fn} 遇到「${x.traps.at(-1)?.on}」的机会大约是若干年一次。报告里需要说明「若干」是多少，我正在收集更长时间的数据。`,
          `${x.traps.at(-1)?.on}`,
        ),
    ],
    3,
  );
}

function* file(r: Reading, _k: Kit, x: Site, n: Count): Part {
  yield flat(
    '制定研究计划',
    `我将分 ${n.total} 步完成这次修改：${stages(`解析 ${r.file || x.file}、查阅规范、确认范围、试改、提交修改`, n.total)}。`,
    `原话里的 ${r.file || x.file}`,
    {
      tools: [{ name: '正在研究', arg: `${n.sites} 个网站` }],
    },
  );
  if (!x.exists) {
    yield on(
      '解析文件',
      `我没有找到 ${r.file || x.file}。项目里一共 11 个文件，名称与它最相似的是 ${x.near}，相似度 ${Math.round((100 * [...r.file].filter((c) => x.near.includes(c)).length) / [...r.file].length)}%。我先以它为研究对象，并在报告里注明是代用品。`,
      `找不到 ${r.file || x.file}`,
    );
    return;
  }
  if (x.via)
    yield flat(
      '追溯来源',
      `${x.via}。我已把 ${x.file} 列为实际修改对象，${r.file || x.file} 保留为「用户提到的文件」。`,
      `${r.file || x.file} 的内容`,
    );
  if (!x.at) {
    yield on(
      '解析文件',
      `${x.file} 有 ${x.lines.length} 行，我为每一行建立了索引，没有一行提到${x.what}。「没有」也是一项发现，我已将它写进报告，并注明检索日期。`,
      `${x.file} 的内容`,
    );
    yield on(
      '列出候选',
      `我在项目的 11 个文件里检索${x.what}，得到 0 条结果和 1 条近似结果：${x.like}。近似的依据是字母重合，重合的字母在其他行里也有。`,
      '整个项目',
    );
    return;
  }
  yield flat(
    '解析文件',
    `${x.file} 一共 ${x.lines.length} 行，目标在第 ${x.at} 行，内容是 ${x.old.trim()}。格式没有错误，可以直接修改。`,
    `${x.file} 第 ${x.at} 行`,
  );
  n.done = 1;
  const ext = x.file.split('.').pop();
  const spec: Record<string, string> = {
    json: 'JSON 的规范是 RFC 8259，它不允许写注释，所以改动的原因没有地方可以写',
    md: 'CommonMark 规范没有限制正文的大小写和用词，这处改动在各个版本里都是合法的',
    py: 'PEP 8 建议每行不超过 79 个字符，改动以后没有超出',
    html: 'HTML 标准允许省略部分标签，这个文件正好省略了 html 和 body，我没有补上，只做了记录',
    css: 'CSS 规范里，后写的规则会盖住先写的，这处改动后面没有别的规则',
  };
  yield flat(
    '查阅规范',
    `${spec[ext ?? ''] ?? `.${ext} 文件没有统一的规范，我引用了三份使用习惯，它们都没有禁止这处改动`}。`,
    `${x.file} 的格式`,
  );
  n.done = 2;
  if (x.op === 'swap' && /^\d+$/.test(x.to) && /端口/.test(x.what)) {
    n.total += 2;
    yield on(
      '查询端口用途',
      `端口号从 0 到 65535。${Number(x.to) < 1024 ? '1024 以下的留给系统使用' : Number(x.to) < 49152 ? `${x.to} 属于注册端口` : `${x.to} 属于动态端口`}，开发工具常用 3000、5173 和 8080。用户选择 ${x.to} 的依据没有说明，我在计划里加了 2 步：查找依据，以及查找不到时的处理。`,
      `改成的 ${x.to}`,
    );
  } else {
    n.total += 1;
    yield on(
      '查证改动的先例',
      `我检索了把 ${x.was} 改成${x.to ? ` ${x.to}` : '空'}的公开记录，得到 ${Math.round(n.sites / 4)} 条，其中 2 条在第二天改了回去，没有写原因。我在计划里加了一步：等到第二天。`,
      `${x.was}`,
    );
  }
  yield on(
    '确认范围',
    x.others.length
      ? `除了第 ${x.at} 行，${x.others.map((o) => o.split(':').slice(0, 2).join(' 第 ')).join(' 行、')} 行也出现了 ${x.was}。是否属于同一处，取决于「处」的定义。我列出了三种：按行、按文件、按意思，结果分别是 1、${new Set(x.others.map((o) => o.split(':')[0])).size + 1} 和不确定。`
      : `${x.was} 在整个项目里只出现 1 次。样本数为 1，无法计算误差，我先注明「尚不具有统计意义」。`,
    `${x.was} 出现的地方`,
  );
  yield on(
    '更新研究进度',
    `完成 ${n.done} 步，一共 ${n.total} 步，进度 ${percent(n)}。修改只有 1 行，已经准备好，排在计划的最后一步。`,
    '计划的步数',
  );
  yield on(
    '整理对照表',
    `我为这一行做了修改前后的对照表：左边 ${x.old.trim()}，右边 ${x.now.trim() || '空白'}。表头占两行，脚注占四行，内容占一行。`,
    `第 ${x.at} 行的前后`,
  );
  yield on(
    '阶段性结论',
    `阶段性结论：${x.file} 可以修改。这一结论不包括「应该修改」，后者需要用户补充背景资料。`,
    `原话里的 ${r.file || x.file}`,
  );
}

export function work(r: Reading, k: Kit, w: Work, n: Count): Part {
  if (w.of === 'sum') return sum(r, k, w.x, n);
  if (w.of === 'code') return code(r, k, w.x, n);
  return w.of === 'file' ? file(r, k, w.x, n) : text(r, k, w.x, n);
}
