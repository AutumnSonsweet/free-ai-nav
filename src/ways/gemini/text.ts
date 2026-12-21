// Gemini with a text to hand over: drafts are numbered, each is reviewed, and every review finds
// one thing.
import { type Kit, type Part, shown, zi } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import type { Reading } from '../read.ts';
import type { Goods } from '../work/piece.ts';
import { asker } from './asks.ts';
import { givens, plans } from './given.ts';
import { type Count, stages } from './work.ts';

type Told = [title: string, text: string, search?: string];

const LOOKS: Look<Told>[] = [
  ({ n, top: [c, m] }) =>
    m > 1
      ? [
          '统计字频',
          `全文 ${n} 个字，出现最多的是「${c}」，${m} 次。按写作规范，同一个字不宜超过 ${m - 1} 次。这条规范没有查到出处，我先遵守。`,
        ]
      : undefined,
  ({ n }) => [
    '测算阅读时间',
    `${n} 个字，按每分钟 300 字计算，读完需要 ${Math.max(1, Math.round(n / 5))} 秒。理解需要的时间没有资料，我暂时按 0 秒计入。`,
  ],
  (_p, w) => [
    `核对「${w}」的用法`,
    `「${w}」在资料里有 3 种用法，这里用的是第 2 种。选择它的依据是第 1 种不合适，第 3 种还没有读到。`,
    `${w} 用法`,
  ],
  (_p, w) => [
    '评估可读性',
    `可读性得分 86。加分项是「${w}」，扣分项也是「${w}」，两处来自两套不同的评分标准。`,
  ],
  ({ clauses: [a, b] }) =>
    a && b
      ? [
          '比较语序',
          `我把「${a}」在前和「${b}」在前的两种语序交给 10 个检索流程评分，结果是 10 比 10。每个流程都投了两票。`,
        ]
      : undefined,
  ({ n }) => [
    '校对',
    `没有发现错别字。一般文稿每一万字有 1 处差错，这一稿 ${n} 个字，应有 ${(n / 10000).toFixed(4)} 处。数量太小，我会再校一遍，确认不是漏看。`,
  ],
  ({ clauses }) => [
    '核对出处',
    `「${clauses[0]}」需要注明出处。出处是上一步的我，不在可引用的来源之列，先标为「待补」。`,
  ],
  ({ lines }) => [
    '适配屏幕',
    `在手机上显示为 ${lines} 行，在电脑上显示为 1 行。我为两种屏幕各准备了一个版本，内容相同，文件名不同。`,
  ],
  () => [
    '征求意见',
    '我把这一稿交给另一个检索流程审阅。它回复「已阅」。是否同意，它没有说明，我按「没有反对」登记。',
  ],
  (_p, w) => [
    '标注重点',
    `版式要求标出重点。我标了「${w}」，标完以后，没有标的部分反而显得更需要说明。`,
  ],
  ({ last }) => [
    '检查结尾',
    `结尾是「${last}」。我对照了 12 份同类文稿，结尾是祝愿的 5 份，是署名的 4 份，是空行的 3 份，没有一份停在「${last}」。可以算作特色，也可以算作遗漏。`,
  ],
  ({ commas, n }) =>
    commas
      ? [
          '计算标点密度',
          `${n} 个字里有 ${commas} 个停顿，平均 ${Math.round(n / (commas + 1))} 个字停一次。参考值是 7 到 15，这一稿在范围${n / (commas + 1) >= 7 && n / (commas + 1) <= 15 ? '之内，不需要修改，我把理由补上' : '之外，我先检查参考值'}。`,
        ]
      : undefined,
  () => [
    '检测文体',
    '文体检测显示，这一稿 62% 像说明书，38% 像便条。两项相加正好是 100%，没有给「像人写的」留出位置。',
  ],
  ({ n }, _w, t) => {
    const of = [...t].filter((c) => /[的了是]/.test(c)).length;
    return of
      ? [
          '统计虚词',
          `「的」「了」「是」共 ${of} 个，占全文的 ${Math.round((100 * of) / n)}%。写作手册建议不超过 5%，手册里写着这项建议的那一句，占 14%。`,
        ]
      : undefined;
  },
  (_p, w) => [
    '回译校验',
    `我把这一稿译成英文，再译回中文，「${w}」变成了另一个词。两个词意思相同，但译回来的那个在资料里更常见，原来的这个更像是我写的。`,
    `${w} 英文`,
  ],
  ({ clauses }) =>
    clauses.length > 1
      ? [
          '评估信息量',
          `${clauses.length} 个分句里，有 1 句提供信息，其余的在说明这条信息。去掉说明，信息还在；去掉信息，说明读起来更完整。`,
        ]
      : undefined,
  ({ n }) => [
    '生成摘要',
    `我为这 ${n} 个字生成了摘要，摘要有 ${n + 4} 个字，多出来的是「本文指出」。规范要求摘要比正文短，我先延长正文。`,
  ],
  () => [
    '确定适用人群',
    '按用词难度，这一稿适合 6 岁到 99 岁的读者。用户应该在里面。他的年龄我没有询问，先标注为「推定」，推定的依据写「会打字」。',
  ],
  ({ clauses }) => [
    '检查编号',
    `正文需要编号，「${clauses[0]}」是第 1 条，没有第 2 条。格式检查不允许只有一条的列表，也不允许没有编号的正文。`,
  ],
  ({ clauses }) => [
    '查重',
    `「${clauses[0]}」完整出现过 2 次，一次在论坛，一次在说明书，两处都没有注明出处。我无法判断是谁引用了谁，也无法判断我引用了谁。`,
    '相同的句子',
  ],
  ({ n }) => [
    '安排配图',
    `报告规范建议每 500 字配一张图。这一稿 ${n} 个字，应配 ${(n / 500).toFixed(2)} 张。我先写好了图的说明，图的内容以说明为准。`,
  ],
  (_p, w) => [
    '标注可信度',
    `我给「${w}」标了「可信度高」，给其他部分标了「可信度较高」。标完以后，「较高」的部分像是有问题，我把它们也改成「高」，标注就没有作用了。`,
  ],
];

/** Looks over a text it has, a way of looking once each. */
export const looker = (k: Kit) =>
  looking(k, LOOKS, ([title, text, arg]) => ({
    title,
    text,
    tools: arg ? [{ name: '正在查阅', arg }] : undefined,
  }));

export function* text(r: Reading, k: Kit, x: Goods, n: Count): Part {
  const look = looker(k);
  const ask = asker(r, k);
  const { given: g } = x;
  const before = g ? givens(k, g) : plans(k, x);
  const of = g?.text ?? x.form;
  const goes = k.turned(x.goes, 4);
  let now = goes.shift();
  if (!now) return;
  const named = /名字/.test(x.form);
  let draft = 1;
  // How the rounds are headed, the same way throughout.
  const manner = k.road('manner', 4);
  const percent = () => `${Math.floor((100 * n.done) / n.total)}%`;
  yield {
    title: k.one('plan title', ['制定研究计划', '规划任务', '拟定步骤']),
    text: g
      ? k.one('open', [
          `我将分 ${n.total} 步处理「${g.text}」：${stages('判断语气、拟定初稿、比较说法、评审、定稿', n.total)}。原句属于${g.act}，目标是${g.tone || '更得体'}。`,
          `研究对象是「${g.text}」，类型为${g.act}。计划 ${n.total} 步，最后一步是提交${g.tone || '更得体'}的版本。`,
          `要改写的句子已收到：「${g.text}」。我会先比较几种说法，再评审，一共 ${n.total} 步，预计一稿通过。`,
        ])
      : x.lost
        ? `我将分 ${n.total} 步处理：${stages('确认原文、拟定回复、评审、修改、定稿', n.total)}。经核对，${x.lost}没有随消息提供，先完成回复。`
        : `${k.one('open', [
            `我将分 ${n.total} 步完成${x.form}：${stages('提取要素、拟定初稿、评审、修改、定稿', n.total)}。`,
            `${x.form}的计划共 ${n.total} 步，先写后审，审完再写。`,
            `任务是${x.form}。计划 ${n.total} 步，其中写 1 步，其余是检查写好的那一步。`,
          ])}${
            x.slots.length
              ? k.one('slots', [
                  `已提取的要素有${x.slots.map((s) => `「${s}」`).join('、')}。`,
                  `原话提供了${x.slots.map((s) => `「${s}」`).join('、')}，均会写入。`,
                ])
              : k.one('bare', [
                  '原话没有提供要素，初稿里会留出位置。',
                  '要素一栏暂时为空，不影响开始。',
                  '原话没有规定写法，先按常见的格式起草。',
                ])
          }`,
    tools: [{ name: '正在研究', arg: `${n.sites} 个网站` }],
    from: '原话',
    kin: 'ask',
    flat: true,
  };
  n.done = 1;
  yield {
    title: named ? '提出第 1 个候选' : k.one('first', ['完成第 1 稿', '撰写第 1 稿', '生成初稿']),
    text: named
      ? `候选 1：「${now.text}」。${k.one('ready', ['符合「好念」和「好写」两项要求，可以提交。', '检索显示没有重名的同类，可以提交。', '三项指标都合格，第三项是「有三项指标」。'])}`
      : `第 1 稿：「${now.text}」${g ? `方法是${now.how}。` : ''}${k.one('ready', [`共 ${zi(now.text)} 个字，要素完整，可以提交。`, `${zi(now.text)} 个字，与范例的结构一致，进入评审只是例行步骤。`, '初检没有发现问题，准备定稿。'])}`,
    from: g ? `「${g.text}」` : '提取的要素',
    kin: 'draft',
    flat: true,
  };
  // It begins with a draft, with a search for the message itself, or with the standards.
  const road = k.road('text', 3);
  for (let i = 0; road && i < 2; i++) {
    const s = road === 1 ? ask(r.ask) : (before(of) ?? ask(r.ask));
    if (s) yield s;
  }
  if (g && road < 2) {
    const s = before(of);
    if (s) yield s;
  }
  while (k.stays()) {
    const next = goes.shift();
    if (now.flaw) {
      n.total += 1;
      n.done += 1;
      yield {
        title: named
          ? `评审候选「${now.on}」`
          : [
              `评审第 ${draft} 稿`,
              `第 ${draft} 轮修改`,
              `复核「${now.on}」`,
              `处理第 ${draft} 条意见`,
            ][manner],
        text: `${named ? '' : k.one('found', [`扣分项是「${now.on}」。`, `2 位评审同时圈出了「${now.on}」：`, `未通过，意见针对「${now.on}」：`, `评审意见集中在「${now.on}」：`, `有一处需要修改，「${now.on}」。`, `「${now.on}」没有通过评审。`, `退回修改，原因在「${now.on}」。`])}${now.flaw}。${
          next
            ? `${named ? `候选 ${draft + 1}` : [`第 ${draft + 1} 稿`, '修改为', `第 ${draft + 1} 版`, '替换后的写法'][manner]}：${shown(next.text)}`
            : k.one('none', [
                `没有可以替换的写法，按「保留意见」处理，进度 ${percent()}。`,
                `备选写法已经用完，这一项登记为「已知问题」，进度 ${percent()}。`,
                '暂无替代方案，我把这条意见移到附录，附录不参加评审。',
                '继续检索替代写法，在找到之前，这一稿的状态是「待定」。',
              ])
        }`,
        tools: k.rng.chance(0.4)
          ? [{ name: '正在查阅', arg: g ? `${g.act} ${g.tone || '得体'}的说法` : `${x.form} 范例` }]
          : undefined,
        from: `${named ? '候选' : `第 ${draft} 稿`}里的「${now.on}」`,
        kin: 'draft',
      };
      if (next) draft++;
      now = next ?? { ...now, flaw: '' };
    }
    const written = now.text;
    const step = k.some(
      () => (named ? undefined : look(written)),
      () => ask(r.ask),
      () => before(of),
    );
    if (step) yield step;
    const s = k.note('split');
    if (s && (named || k.rng.chance(0.5) || !step)) {
      n.total += s.ways.length - 1;
      yield {
        title: `统一${s.of}`,
        text: `${k.one('agree', ['评审前需要统一', '评审员的分歧在于', '评审标准里没有写明'])}${s.of}。${s.ways.join('；')}。${s.so}`,
        from: '评审标准',
        kin: s.kin,
      };
    } else if (!step && !next) {
      const back = k.fresh(
        'back',
        x.goes.map((y) => y.text),
      );
      if (!back) return;
      yield {
        title: '重新评审旧稿',
        text: `按更新后的标准重新评审「${back}」，${k.one('side', ['得分高于现在这一版。标准是照着现在这一版更新的，我需要先检查标准。', '得分与现在这一版相同。分数相同的两稿不能同时提交，也不能同时退回。', '它通过了当初没有通过的那一项。那一项已经删除，删除的理由是没有稿子能通过。'])}`,
        from: '前面写过的一版',
        kin: 'draft',
      };
    }
  }
}
