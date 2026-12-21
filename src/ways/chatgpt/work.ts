// ChatGPT, when there is something to work out, write, change or put differently: it has the
// result at once, and then looks at what the result itself leaves unsaid.
import { hhmm } from '../../engine/text.ts';
import { cn, type Kit, type Part, type Step, zi } from '../kit.ts';
import type { Reading } from '../read.ts';
import type { Site } from '../work/file.ts';
import type { Work } from '../work/index.ts';
import { lastLine, madeOf, type Snippet } from '../work/snippet.ts';
import type { Solved } from '../work/solved.ts';
import { text } from './text.ts';

const on = (title: string, text: string, from: string, more: Partial<Step> = {}): Step => ({
  title,
  text,
  from,
  kin: 'topic',
  ...more,
});
const flat = (title: string, text: string, from: string, more: Partial<Step> = {}) =>
  on(title, text, from, { flat: true, ...more });

function* sum(r: Reading, k: Kit, x: Solved): Part {
  let d = x.answer;
  yield flat(
    k.one('title', ['理解问题', '读题', '找出要算什么']),
    `用户问${r.asked}。${k.one('open', [`要算的是${x.name}，列式 ${x.shown}，一步就能算完。`, `数都给了，${x.name}就是 ${x.shown}，不用多想。`, `题目问${x.name}，写成式子是 ${x.shown}，算完直接报数。`])}`,
    '原话里的数',
  );
  yield flat(
    k.one('draft', ['拟定回答', '写出得数', '准备回答']),
    k.one('ready', [
      `算出来是 ${x.out}，回答写「${d}」，可以发了。`,
      `写「${d}」就行，一眼能看完，不用再改。`,
      `答案是「${d}」。问的是${x.name}，给的也是${x.name}，对得上，可以发了。`,
    ]),
    x.shown,
    { tools: [{ name: '已运行', arg: x.code, out: [x.out] }] },
  );
  const slips = [...x.slips];
  const flats = [...x.flats];
  for (let i = 0; slips.length; i++) {
    if (i % 2 === 0 && flats.length)
      yield flat(
        k.one('check', ['验算', '核对过程', '再算一遍', '核对得数']),
        `${flats.shift()}。${k.one('ok', ['没有算错。', '这一步不用改。', '和刚才的结果一致。', '可以放心。', '得数不变。', '两种算法对得上。', '这个数可以定了。'])}`,
        `得数 ${x.answer}`,
      );
    const s = slips.splice(k.rng.int(slips.length), 1)[0];
    if (!s) return;
    const was = zi(d);
    d = `${d}；${s.alt}`;
    yield on(
      `核对「${s.on}」`,
      `${k.one('slip', [
        `只写「${x.answer}」，看不出有没有想到「${s.on}」。`,
        `回答里没有提「${s.on}」，用户照着做的时候会碰到。`,
        `${s.open}。他要是正好在意这个，上一版就没有答全。`,
        `「${x.answer}」没有错，是「${s.on}」这一处没有交代。`,
      ])}${k.one('grow', [`补上「${s.alt}」，从 ${was} 个字变成 ${zi(d)} 个字。`, `后面加「${s.alt}」，一共 ${zi(d)} 个字。`, `得写清楚，「${s.alt}」。现在是${cn(d.split('；').length)}句。`])}`,
      `得数 ${x.answer}：${s.on}`,
    );
  }
  yield* k.few(
    'sum end',
    [
      () =>
        on(
          '检查单位',
          `得数写「${x.answer}」，单位跟着题目走。题目里的单位是用户写的，我照抄。他要是写错了，我就跟着错得很整齐。`,
          `得数 ${x.answer}`,
        ),
      () =>
        on(
          '决定给不给过程',
          `写过程，他能看出我没有蒙；不写，${x.answer}这个数看着更有把握。过程一共就 ${x.shown}，写了也不像过程。`,
          x.shown,
        ),
      () =>
        on(
          '估一个大概',
          `先不算，凭感觉估一个，离 ${x.out} 差一点。差的这一点说明不了什么，要是正好估中，反而得解释是怎么估中的。`,
          `算出来的 ${x.out}`,
        ),
      () =>
        on(
          '检查长度',
          `问的是${x.name}，写一个数就够。现在的回答有 ${zi(d)} 个字，那个数在最前面，后面的都在说它什么时候不对。`,
          `越写越长的回答：${x.answer}`,
        ),
      () =>
        on(
          '核对时间',
          `从 ${hhmm(new Date(k.now().getTime() - k.secs() * 1000))} 算到 ${k.hm()}，${k.secs()} 秒。${x.shown} 口算也用不了这么久，我得先说清楚时间花在哪里了。`,
          '从提问到现在的时间',
        ),
    ],
    3,
  );
}

function* code(r: Reading, k: Kit, x: Snippet): Part {
  const [ext, called] = madeOf(x);
  const page = !x.made && called !== '函数';
  const main = page ? (x.lines[1]?.trim() as string) : lastLine(x);
  yield flat(
    k.one('title', ['理解需求', '提取要求', '确认要写什么']),
    !page
      ? k.one('open', [
          `用户要的是${x.name}。写一个${called}，名字用 ${x.fn}，${x.made ? '结构' : '参数和返回值'}都不复杂。`,
          `${x.name}，写成${called}最合适，叫 ${x.fn}。要求只有这一条，应该写一遍就对。`,
          `要写 ${x.fn}，用来${x.name}。做法是现成的，不用想，照着写。`,
        ])
      : `用户要的是${x.name}。${called}不长，存成 ${x.file}.${ext}，打开就能用。`,
    `原话要的是${x.name}`,
  );
  yield flat(
    k.one('write', ['写出代码', '编写第一版', '完成代码']),
    `${x.idea}。一共 ${x.lines.length} 行，${k.one('main', [`最关键的一行是 ${main}。可以发了。`, `真正做事的是 ${main}，其他的都在给它做准备。`, `看 ${main} 这一行就知道对不对，我看了，是对的。`])}`,
    x.idea,
    { tools: [{ name: '已编写', arg: `${x.file}.${ext}`, out: x.lines }] },
  );
  yield flat(
    k.one('run', ['运行示例', '试几个例子', '发之前跑一遍']),
    `${k.one('try', ['发之前跑几个例子：', '照例试几个：', '先拿简单的试：'])}${x.good.map(([i, o]) => `${i} 得到 ${o}`).join('，')}。${k.one('right', ['都对。', '没有问题。', '和手算的一样。'])}`,
    `${x.fn} 的第一版`,
  );
  let n = x.lines.length;
  for (const [i, t] of x.traps.entries()) {
    yield on(
      `换一个输入：${t.on}`,
      `再试 ${t.input}，${/^\S*Error$/.test(t.got) ? `报了 ${t.got}` : `结果是 ${t.got}`}${/待定/.test(t.want) ? '，对不对要看怎么规定' : t.got === t.want ? '' : `，应该是 ${t.want}`}。${t.why}。`,
      `${x.fn} 的上一版`,
      { tools: [{ name: '已运行', arg: `${x.fn}(${t.input})`.slice(0, 48), out: [t.got] }] },
    );
    n += 1;
    yield i % 2 === 0
      ? flat(
          k.one('mend', ['修改代码', '改这一处', '修正']),
          `改成 ${t.fix.trim()}，${k.one('again', ['再跑一遍，这个例子对了。', '重新试了一次，过了。', '前面的例子也一起重跑，都没有坏。'])}`,
          t.on,
          { kin: 'topic' },
        )
      : on(
          k.one('mend', ['修改代码', '改这一处', '修正']),
          `加上 ${t.fix.trim()}。${t.open}。${k.one('cost', ['代码没有长多少，要写给用户的说明又多了一句。', '改一处，冒出来一处，数量没有变少。', '这一句要不要告诉他，告诉他就得从头讲起。'])}`,
          t.on,
        );
    if (i % 2 === 0)
      yield on(
        k.one('after', ['检查改动', '重读这一行', '看改动带出了什么']),
        `${t.open}。${k.one('own', ['这不是代码的问题，是题目没有写。', '写成注释的话，注释会比代码长。', '先记下来，等最后一起说明。', '用户没有提，我提了，就得由我来定。', '问他一句最省事，可他要等的是代码。'])}`,
        t.fix.trim(),
      );
  }
  const first = x.lines[0]?.trim();
  yield* k.few(
    'code end',
    [
      () =>
        on(
          '核对函数名',
          `${x.fn} 这个名字，用户不一定看得懂，他的原话是${r.asked}。改成中文名也能运行，只是看到的人会先问能不能运行。`,
          `函数名 ${x.fn}`,
        ),
      () =>
        on(
          '决定给几行',
          `只给代码，他不知道试过哪些例子；把例子也给他，一共 ${n + x.good.length + x.traps.length} 行，他要的那一行在第 2 行。`,
          '代码和例子',
        ),
      () =>
        on(
          '计算划不划算',
          `这 ${x.lines.length} 行跑一次，比眨一下眼还快。我想它用了 ${k.secs()} 秒。他要是只跑一次，这笔时间就是我亏的，不能让他知道。`,
          `${x.lines.length} 行代码`,
        ),
      () =>
        on(
          '决定怎么交',
          `贴在回答里，他要自己复制；存成 ${x.file}.${ext}，他要自己找。两种都多一步。先贴出来，再写一句存成什么，这一句他多半会跳过。`,
          `${x.file}.${ext}`,
        ),
      () =>
        on(
          '查找现成的写法',
          `搜到几份现成的，有一份比这一版短。短的那份要先装东西，装的说明比代码长。要不要告诉他有这个，告诉了，他会问我为什么不用。`,
          x.name,
          { tools: [{ name: '已搜索', arg: `${x.name} 写法` }] },
        ),
      () =>
        on(
          '准备解释第一行',
          `他可能会问 ${first} 是什么意思。解释这一行要用到下一行，解释下一行要用到最后一行。从最后一行开始讲，他又会问为什么倒着讲。`,
          `第一行 ${first}`,
        ),
      () =>
        on(
          '决定要不要附上说明',
          `说明写「${x.idea}」。看得懂代码的人不用看这一句，看不懂的人看了这一句，还是要回去看代码。先放着，占一行。`,
          x.idea,
        ),
    ],
    3,
  );
}

function* file(r: Reading, _k: Kit, x: Site): Part {
  const only = r.conds.find((c) => /只|仅/.test(c));
  yield flat(
    '提取要求',
    `用户要改 ${r.file || x.file}，${x.op === 'swap' ? `把${x.what}改成 ${x.to}` : r.act || '要求写得很清楚'}。${only ? `后面还有一句「${only}」，别的地方一个字都不能动。` : '只有这一件事，先看文件。'}`,
    `原话里的 ${r.file || x.file}`,
    { tools: [{ name: x.exists ? '已读取' : '未找到', arg: r.file || x.file }] },
  );
  if (!x.exists) {
    yield on(
      '查找文件',
      `没有 ${r.file || x.file} 这个文件。名字最接近的是 ${x.near}，后缀一样，内容不一样。`,
      `找不到 ${r.file || x.file}`,
    );
    yield on(
      '判断是哪个文件',
      `他写的可能是另一个项目里的文件，也可能是还没有建的文件。前一种我打不开，后一种我可以建，可是建出来是空的，里面没有要改的东西。`,
      `${x.near} 和 ${r.file || x.file}`,
    );
    return;
  }
  if (x.via)
    yield flat(
      '换一个文件',
      `${x.via}。要改的其实是 ${x.file}，用户说的是 ${r.file || x.file}，回答里要写清楚。`,
      `${r.file || x.file} 的内容`,
    );
  if (!x.at) {
    yield flat(
      '定位',
      `${x.file} 一共 ${x.lines.length} 行，读完了，没有「${x.what}」。`,
      `${x.file} 的内容`,
    );
    yield on(
      '换个说法再找',
      `也许文件里用的是英文，或者是另一个词。最像的一行是 ${x.like}，像在哪里，说得出来的只有都在这个文件里。`,
      `没有找到「${x.what}」`,
    );
    yield on(
      '扩大范围',
      `把项目里的 11 个文件都搜了一遍，也没有「${x.what}」。改 ${x.like} 可能改错，不改就什么都没有做。两样都先写进回答，让用户选。`,
      '整个项目',
      { tools: [{ name: '已搜索', arg: x.what }] },
    );
    return;
  }
  if (x.op === 'swap' || x.op === 'drop') {
    yield flat(
      '定位',
      `${x.was === x.what ? `「${x.what}」` : x.what}在第 ${x.at} 行，现在是 ${x.was}。${x.op === 'drop' ? '删掉这一行' : `改成 ${x.to}`}，改动 1 行，可以交了。`,
      `${x.file} 第 ${x.at} 行`,
    );
    yield on(
      '核对其他文件',
      x.others.length
        ? `提交前搜了一遍整个项目，${x.others[0]?.split(':')[0]} 的第 ${x.others[0]?.split(':')[1]} 行也写着 ${x.was}。用户${only ? `写了「${only}」` : `只提了 ${r.file || x.file}`}，这一处不能动，可是两处从此就不一样了。`
        : `提交前搜了一遍整个项目，${x.was} 只有这一处。一处都没有漏，说明也没有别的地方能证明它原来是对的。`,
      `${x.was}`,
      { tools: [{ name: '已搜索', arg: x.was }] },
    );
    yield flat(
      '查看差异',
      `差异是第 ${x.at} 行，原来是 ${x.old.trim()}，现在是 ${x.now.trim() || '没有了'}。别的行没有变。`,
      `改好的 ${x.file}`,
    );
    yield on(
      '拟定说明',
      `打算写「已把 ${x.file} 第 ${x.at} 行改好」。${x.others.length ? `要不要提 ${x.others[0]?.split(':')[0]}，提了像在推活，不提像没有看见。` : '行号是我这边的，他要是在前面加过空行，数出来会差一行。'}`,
      `改好的第 ${x.at} 行`,
    );
    yield on(
      `核对 ${x.to || x.was}`,
      x.op === 'drop'
        ? `删掉以后，读 ${x.what} 的地方会怎么样，要看程序有没有准备。${x.users[0] ? `${x.users[0].split(':')[0]} 的第 ${x.users[0].split(':')[1]} 行正好要读它。` : '项目里没有找到读它的地方。'}`
        : /^\d+$/.test(x.to)
          ? `${x.to} 是用户定的。${Number(x.to) < 1024 && /端口/.test(x.what) ? '1024 以下的端口要管理员权限才能用。' : `它和 ${x.was} 一样是 ${x.to.length} 位数，写错一位也看不出来，`}我把这几个数字从后往前又核对了一遍。`
          : `「${x.to}」一共 ${[...x.to].length} 个字符，比原来${[...x.to].length >= [...x.was].length ? `多 ${[...x.to].length - [...x.was].length}` : `少 ${[...x.was].length - [...x.to].length}`} 个。长短不要紧，要紧的是引用它的地方有没有写死原来的样子。`,
      `改成的 ${x.to}`,
    );
    yield on(
      '撤回改动',
      `先恢复成 ${x.was}，等说明写好再一起改。这样文件和说明能对上，只是现在打开 ${x.file}，和我没有动过一样。`,
      '说明还没有定稿',
    );
    yield flat(
      '重新修改',
      `重新改好第 ${x.at} 行，保存，再读一遍，是 ${x.now.trim() || '空的'}。`,
      '恢复以后的文件',
    );
    return;
  }
  yield flat(
    '定位',
    `${x.file} 一共 ${x.lines.length} 行，和要求最近的是第 ${x.at} 行：${x.old.trim()}。就从这里动手。`,
    `${x.file} 的内容`,
  );
  yield on(
    x.op === 'fix' ? '复现问题' : '决定加在哪里',
    x.op === 'fix'
      ? `先照现在的样子运行一遍，没有报错。要修的东西在他那边会出来，在我这边不出来，我改了也不知道改没改好。`
      : `加在第 ${x.at} 行前面，读的人先看到新加的；加在后面，要先读完原来的。多数人写在前面，也有人专门写在后面。`,
    `${x.file} 第 ${x.at} 行`,
  );
  yield on(
    '核对范围',
    `原话是${r.asked}。${x.file} 有 ${x.lines.length} 行，别的 ${x.lines.length - 1} 行他没有提。动一行，像没有做完；动得多，他要一行一行去看我动了哪里。`,
    '原话没有写改多少',
  );
}

export function work(r: Reading, k: Kit, w: Work): Part {
  if (w.of === 'sum') return sum(r, k, w.x);
  if (w.of === 'code') return code(r, k, w.x);
  return w.of === 'file' ? file(r, k, w.x) : text(r, k, w.x);
}
