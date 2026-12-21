// Gemini: makes a plan and looks things up. Every word it has to settle turns out to be counted in
// several ways, each way becomes a step of the plan, and so the share that is done keeps falling.

import { wander } from '../far.ts';
import { onSeams } from '../gate.ts';
import { is, type Kit, type Part, type Step, shown, type Way } from '../kit.ts';
import { drafting, overlook } from '../parts.ts';
import type { Reading, Want } from '../read.ts';
import { named } from '../suits.ts';
import { closing } from '../work/index.ts';
import { asker } from './asks.ts';
import { far } from './far.ts';
import { findings, sure } from './findings.ts';
import { follows } from './follow.ts';
import { anySplits, splits } from './splits.ts';
import { looker } from './text.ts';
import { type Count, work } from './work.ts';

export interface Split {
  of: string;
  ways: readonly string[];
  so: string;
}
export type Found = [title: string, text: string, search?: string];

/** Steps a plan is drawn from, in order; the last is always there. */
const PLAN: Partial<Record<Want, string>> = {
  why: '确认现象 界定范围 查找原因 比较不同说法 核对出处 撰写报告',
  what: '收集定义 追溯来源 比较差异 整理例子 核对用法 撰写报告',
  fact: '检索答案 核对来源 确认单位 交叉验证 撰写报告',
  is: '查找说法的来源 收集正反两方 核对依据 评估把握 撰写报告',
  should: '了解背景 列出条件 比较得失 参考他人经验 评估风险 撰写报告',
  how: '收集方法 核对条件 比较步骤 筛选适用的 试排顺序 撰写报告',
  versus: '确定指标 收集数据 逐项打分 查看长期反馈 撰写报告',
  pick: '明确条件 列出候选 收集评价 核对价格 筛选排序 撰写报告',
  edit: '解析原文 查阅词典 比较译法 校对 提交译文',
  tell: '确认事实 了解背景 查找相似经历 研究合适的回应 撰写报告',
  greet: '识别语种 查阅礼仪 分析语气 选择回应 撰写报告',
  do: '解析要求 检查条件 查找做法 执行 汇报结果',
};

/** For a name, which has no meaning to collect, and for what a thing is worth. */
const OF_A_NAME = '检索介绍 追溯来源 比较说法 核对年代 整理条目 撰写报告';
const OF_A_RATING = '收集评价 统计分布 核对评价的时间 确定标准 撰写报告';

/** A plan of four steps or five, in one clause. */
function plan(r: Reading, k: Kit): string[] {
  const all = (
    (r.form === 'rate' ? OF_A_RATING : named(r) ? OF_A_NAME : PLAN[r.want]) ??
    '识别内容 比对样本 判断用意 查找回应 撰写报告'
  )
    .split(' ')
    .filter((x) => k.fits(x));
  while (all.length > 4 + (k.rng.chance(0.5) ? 1 : 0)) all.splice(k.rng.int(all.length - 1), 1);
  return all;
}

function research(r: Reading, k: Kit, first: string[]) {
  const n: Count = { done: 0, total: first.length, sites: k.rng.range(19, 38) };
  let shown = 100;
  // Two of them: another question of the same kind is to run into others.
  const own = splits(r).filter((x) => k.fits(x));
  let turns = 2;
  const open = [
    ...own,
    ...(is(r, 'tell', 'greet', 'noise', 'do') ? [] : anySplits(r).filter((x) => k.fits(x))),
  ];

  const begin = (): Step => {
    const thing =
      r.S.length > 12 || /^做?这/.test(r.S) || is(r, 'greet', 'noise', 'tell')
        ? `「${r.ask.length > 16 ? `${[...r.ask].slice(0, 14).join('')}……` : r.ask}」`
        : `关于${r.S}的问题`;
    return {
      title: k.one('plan title', ['制定研究计划', '规划研究', '拟定步骤']),
      text: k.one('plan', [
        `我把${thing}分成 ${n.total} 步：${first.join('、')}。预计不需要很久。`,
        `${thing}需要 ${n.total} 步：${first.join('、')}。前面几步可以同时进行。`,
        `计划如下：${first.join('、')}。一共 ${n.total} 步，我会按顺序完成，先从${r.S.length > 12 ? '原话' : r.S}开始。`,
        `${/^关于/.test(thing) ? '' : '针对'}${thing}，我会先${first[0]}，再${first[1]}，最后${first.at(-1)}。`,
      ]),
      tools: [{ name: '正在研究', arg: `${n.sites} 个网站` }],
      from: '原话要的东西',
      kin: 'ask',
      flat: true,
      plan: { ...n, steps: first },
    };
  };

  /** What the sources agree on. */
  const agreed = (as: 'fact' | 'more'): Step | undefined => {
    const x = k.note(as, false);
    if (!x) return undefined;
    const say = 'gist' in x ? ((x.gist as string | undefined) ?? x.say) : x.say;
    // 手机换 of 给旧手机换电池 is nothing to look up.
    const cut = r.ask.includes(x.word) && !onSeams(x.word, r.ask);
    k.settle(say);
    if (n.done < n.total - 1) n.done++;
    const a = k.rng.range(5, n.sites - 2);
    const p = k.one('agreed', [
      ['确认一项事实', `${a} 个网站的说法一致：${say}。此项已确认，计入完成的步骤。`],
      ['核对来源', `${say}。百科和 ${k.rng.range(2, 6)} 份资料都是这样写的，没有分歧。`],
      ['记录检索结果', `检索结果比较集中，${say}。我把它记入报告的第一部分。`],
      ['交叉验证', `我用两种检索词各查了一次，结果相同：${say}。这一步完成。`],
      ['整理已知信息', `目前已经确定：${say}。这一部分可以直接写进报告。`],
      ['读取资料', `资料写得很清楚，${say}。来源可靠，不需要进一步核对。`],
      ['补充资料', `新增一条资料：${say}。它和已有的内容没有冲突。`],
      ['摘录要点', `摘录：${say}。出处已记下，页码稍后补。`],
      ['阅读第 2 页', `第 2 页的内容和第 1 页相同，${say}。按一条计算。`],
      ['补全背景', `背景部分还缺一句，用这一条补上：${say}。`],
      ['核对日期', `${say}。资料的发布日期有早有晚，说法没有变过。`],
      ['更新摘要', `摘要里加入一条：${say}。摘要现在有 ${n.done} 条。`],
      ['归档', `${say}。已归入「可以引用」一栏。`],
    ] as const);
    return {
      title: p[0],
      text: p[1],
      tools: k.rng.chance(0.4) ? [{ name: '正在查阅', arg: cut ? r.noun : x.word }] : undefined,
      from: `检索「${x.word}」的结果`,
      kin: x.kin,
      flat: true,
    };
  };

  /** One word that is counted in several ways; every way becomes a step. */
  const settle = (): Step | undefined => {
    const x = k.note('split');
    const s: Split | undefined = x ?? (turns-- > 0 ? k.fresh('own split', open) : undefined);
    if (!s) return undefined;
    trail.push(s.of);
    n.done++;
    n.total += s.ways.length - 1;
    const lead = k.one('split', [
      `要继续，需要先统一${s.of}。`,
      `说到${s.of}，各家做法不一。`,
      `我注意到，${s.of}没有规定。`,
      `${s.of}，查到 ${s.ways.length} 种。`,
      `分歧出在${s.of}。`,
      `资料对不上，原因在${s.of}。`,
      `${s.of}需要单独确认。`,
    ]);
    const grow = k.rng.chance(0.5)
      ? k.one('grow', [
          `计划增至 ${n.total} 步。`,
          `多出 ${s.ways.length - 1} 步。`,
          `计划加 ${s.ways.length - 1} 步。`,
          `步骤重新编号，最后一步现在是第 ${n.total} 步。`,
          `${s.ways.length} 种都要查，计划顺延 ${s.ways.length - 1} 步。`,
          `原定的一步拆成 ${s.ways.length} 步。`,
        ])
      : '';
    return {
      title: `${k.one('head', ['统一', '核对', '确认', '比较'])}${s.of}`,
      text: `${lead}${s.ways.join('；')}。${s.so}${grow}`,
      from: x ? `说到的「${x.word}」` : '原话的问法',
      kin: x?.kin,
    };
  };
  const trail: string[] = [];

  /** What it does with the last split. */
  const follow = (): Step | undefined => {
    const of = trail.at(-1);
    return of
      ? k.any(() => {
          const s = k.fresh('follow', follows(of, n.sites, k));
          return s && { ...s, from: `上一步的几种${of}` };
        })
      : undefined;
  };

  /** What the sources turn out to be like. */
  const find = (): Step | undefined => {
    const all = findings(r, k, n.sites);
    const mine = all.filter((f) => k.kinOf(f[0] + f[1]) !== 'any');
    const put = (f: Found | undefined): Step | undefined =>
      f && {
        title: f[0],
        text: f[1],
        tools: f[2] ? [{ name: '正在查阅', arg: f[2] }] : undefined,
        from: `${n.sites} 个网站的内容`,
      };
    return (
      put(k.fresh('mine', mine)) ??
      k.any(() =>
        put(
          k.fresh(
            'found',
            all.filter((f) => !mine.includes(f)),
          ),
        ),
      )
    );
  };

  /** How much of the plan is done by now. */
  const progress = (): Step | undefined => {
    const now = Math.floor((100 * n.done) / n.total);
    const was = shown;
    const more = n.total - first.length;
    if (more < 2) return undefined;
    const tail =
      now > was
        ? k.fresh('up', [
            '进度有所上升，我会检查是不是漏掉了该加的步骤。',
            `比上次多了 ${now - was} 个百分点，主要来自还没有细看的部分。`,
            '上升的原因是这一轮没有发现新的分歧，我不太放心，会再读一遍。',
          ])
        : k.fresh('down', [
            `${more} 步是后来加的，每一步都有依据，没有可以合并的。`,
            '做完的没有减少，是计划变得更完整了。',
            `照这个速度，做完的步数会在第 ${n.total + k.rng.range(9, 30)} 步追上计划，前提是计划不再变长。`,
            `新增的 ${more} 步里，有 1 步是检查要不要再加步骤。`,
            `按步数算慢了，按字数算，我已经写了报告的 ${k.rng.range(3, 9)} 倍，都在草稿里。`,
          ]);
    if (!tail) return undefined;
    shown = now;
    return {
      title: '更新研究进度',
      text: `完成 ${n.done} 步，一共 ${n.total} 步，进度 ${now}%${was === 100 ? '' : `，上次是 ${was}%`}。${tail}`,
      from: '计划的步数',
      kin: 'any',
    };
  };

  /** The one thing that can be said for sure by now. */
  const sofar = (): Step | undefined => {
    const text = k.fresh('sure', sure(r, k, n.sites));
    return text
      ? {
          title: k.one('sum', ['阶段性结论', '整理结论', '归纳']),
          text,
          from: '到目前为止的来源',
        }
      : undefined;
  };

  return { n, begin, agreed, settle, follow, find, progress, sofar };
}

/** What the report is to say, written down before it is looked over. */
const report = (k: Kit, t: string) => ({
  title: k.one('report', ['撰写报告', '起草正文', '填写结论']),
  text: k.one('report text', [
    `先写报告正文：${shown(t)}结论明确，进入终审。`,
    `报告正文已有一句：${shown(t)}其余页面是它的依据，可以随后补。`,
    `结论一栏填写${shown(t)}内容完整，等待校对。`,
    `正文暂定为${shown(t)}这一页不再增加内容，只做检查。`,
  ]),
});

type Research = ReturnType<typeof research>;

function* answer(r: Reading, k: Kit, x: Research): Part {
  yield x.begin();
  const s = x.agreed('fact') ?? x.agreed('more') ?? x.find();
  if (s) yield { ...s, flat: true };
  // It begins with what is known, with the message itself, or with what cannot be agreed on.
  const asking = asker(r, k);
  const ask = () => asking(r.ask);
  const road = k.road('begin', 3);
  for (let i = 0; road && i < 2; i++) {
    const s = road === 1 ? ask() : ((i ? x.find() : x.settle()) ?? ask());
    if (s) yield s;
  }
  const over = drafting(r, k, (t) => report(k, t), looker(k));
  for (let turn = 1; k.stays(); turn++) {
    const next =
      turn % 3 === 0
        ? k.first(() => k.some(over, ask), x.find)
        : k.due()
          ? k.first(
              () => x.agreed('more'),
              () => x.agreed('fact'),
              () => x.settle(),
              x.find,
              over,
            )
          : turn % 4 === 3
            ? k.first(
                () => k.any(x.progress),
                x.sofar,
                () => x.settle(),
                x.find,
              )
            : k.first(
                () => (turn % 2 ? x.settle() : undefined),
                () => k.some(x.find, x.follow, ask),
                () => x.settle(),
                () => x.agreed('fact'),
                () => x.agreed('more'),
                over,
              );
    if (!next) return;
    yield next;
  }
}

function* steps(r: Reading, k: Kit, x: Research): ReturnType<Way> {
  if (r.work) {
    yield* work(r, k, r.work, x.n);
    const t = closing(r.work);
    const look = looker(k);
    const asking = asker(r, k);
    if (t)
      yield* overlook(k, report(k, t), () =>
        k.some(
          () => look(t),
          () => asking(r.ask),
          x.find,
        ),
      );
  } else yield* answer(r, k, x);
  const facts = () =>
    k.some(
      () => x.agreed('more'),
      () => x.agreed('fact'),
    );
  return yield* wander(
    r,
    k,
    {
      uses: ['fact', 'more', 'split'],
      dwell: () => (k.due() ? k.first(facts, () => x.settle()) : k.first(() => x.settle(), facts)),
    },
    far,
  );
}

export const gemini: Way = function* (r, k) {
  const x = research(r, k, plan(r, k));
  for (const s = steps(r, k, x); ; ) {
    const { value } = s.next();
    yield { plan: { done: x.n.done, total: x.n.total }, ...value };
  }
};
