// Claude, when there is something to work out, write, change or put differently: the result is not
// the hard part, how to hand it over is.
import type { Kit, Part, Step } from '../kit.ts';
import type { Reading } from '../read.ts';
import type { Site } from '../work/file.ts';
import type { Work } from '../work/index.ts';
import { langIn, madeOf, type Snippet } from '../work/snippet.ts';
import type { Solved } from '../work/solved.ts';
import { text } from './text.ts';

const on = (title: string, text: string, from: string, more: Partial<Step> = {}): Step => ({
  title,
  text,
  from,
  kin: 'topic',
  ...more,
});
const flat = (title: string, text: string, from: string) => on(title, text, from, { flat: true });

function* sum(r: Reading, k: Kit, x: Solved): Part {
  yield flat(
    k.one('open', ['读一遍题目', '看看他要算什么', '先把数算出来']),
    `他问的是${x.name}。${x.shown}，${k.one('know', ['我心里已经有数，先想好怎么写给他。', '算出来很快，我不想让他觉得我是随手写的。', '结果不难，难的是写得让他一眼就信。'])}`,
    '原话里的数',
  );
  yield flat(
    k.one('settle', ['定下要写的内容', '想好怎么写', '先写主句']),
    k.one('plan', [
      `主句写「${x.answer}」，后面跟一行过程，${x.shown}。两行就够，他愿意验算也方便。`,
      `「${x.answer}」放在最前面，${x.shown} 放在后面。他着急就看前面，不着急可以看完。`,
      `先告诉他「${x.answer}」，再补一句是怎么来的。${x.shown}，短到不会打扰他。`,
    ]),
    `得数 ${x.answer}`,
  );
  const slips = [...x.slips].reverse();
  const says = [
    (f: string) =>
      `${f}。这一点我想告诉他，可他没有问。写在答案前面，像在找借口；写在后面，像是刚想起来。`,
    (f: string) =>
      `我注意到${f}。只写答案，他照做的时候才会发现，到那时会想我是不是也知道。我确实知道。`,
    (f: string) => `${f}。我想用括号写进去，括号里的字比外面的还多，看着像答案是附带的。`,
    (f: string) => `也许应该提一句${f}。提了，他会多想一层；不提，我会一直想着没有提。`,
    (f: string) =>
      `${f}。他大概也知道，只是没有说。我说出来，像在提醒；不说，像没有注意。我把这句话放在心里念了一遍，语气还是有点重。`,
    (f: string) =>
      `还有一处，${f}。放在答案旁边，答案看起来就没有刚才那么确定了，这对答案不太公平。`,
    (f: string) =>
      `${f}。我不确定这一点值不值得占他一行。写短一点，它就像一个警告；写长一点，它就像正文。`,
  ];
  for (const [i, s] of slips.entries()) {
    yield on(
      k.one('slip', [
        `考虑要不要提「${s.on}」`,
        `想到「${s.on}」`,
        `决定「${s.on}」写不写`,
        `为「${s.on}」留一句话`,
      ]),
      k.one('says', says)(s.fact),
      `${x.answer}：${s.on}`,
    );
    if (i === 0)
      yield flat(
        k.one('sure', ['确认过程', '再算一遍', '重走一遍']),
        `${k.one('again', ['我把过程重走了一遍，', '放下笔再算，', '换一种顺序看，'])}${x.flats[0]}。${k.one('holds', ['得数不用改，改的只是前后的话。', '数是稳的，我可以专心想怎么说。', '这一点我不用再担心了，我去担心别的。'])}`,
        x.shown,
      );
    if (i === 1)
      yield on(
        '斟酌第一句',
        `第一句是「答案是${/^\d/.test(x.answer) ? ' ' : ''}${x.answer}」。很清楚，只是「答案是」三个字像老师在念。去掉以后只剩「${x.answer}」，又像在菜市场报价。`,
        `「${x.answer}」`,
      );
  }
  yield* k.few(
    'sum end',
    [
      () =>
        on(
          '想想他算完以后',
          `他拿到「${x.answer}」，会去做下一件事。我是他路上的一步，应该短，也应该稳。我现在稳了，还没有短。`,
          `得数 ${x.answer}`,
        ),
      () =>
        on(
          '考虑要不要夸他',
          `我想说一句「这个问题问得清楚」，数都给全了，确实清楚。夸一道题清楚，听起来像是别的地方没有什么可夸的。`,
          `原话 ${r.size}`,
        ),
      () =>
        on(
          '检查等号',
          `${x.shown} 后面要写一个等号。等号很肯定，肯定得没有给他留商量的地方。用「就是」软一点，用「约」又不诚实。`,
          x.shown,
        ),
      () =>
        on(
          '检查有没有让他难堪',
          `他来问 ${x.shown}，也许只是手边没有计算器。我写得太详细，像在教他；一个字都不解释，他要是算得不一样，又不好意思再问。`,
          `原话 ${r.size}`,
        ),
      () =>
        on(
          '决定要不要写「答」',
          `小时候的应用题最后要写一个「答」。写上去，「答：${x.answer}」，很完整，也让他突然回到了三年级。`,
          '应用题的格式',
        ),
    ],
    3,
  );
}

function* code(r: Reading, k: Kit, x: Snippet): Part {
  const called = madeOf(x)[1];
  const lang = langIn(r.f.head);
  yield flat(
    k.one('open', ['理解这个请求', '先想他要什么', '读一遍他的要求']),
    // 做登录页面 is done in the language such things are written in.
    x.name.startsWith('做')
      ? `他想让我${x.name}，${lang ? `用 ${lang} 写，这他已经说了。我先把架子搭起来。` : `没有说用什么写。${x.made ? `我按最常见的写法来，写成${called}，他拿到就能看出是哪一种。` : '我先用 Python，读起来最接近平时说话。'}`}`
      : lang || called !== '函数'
        ? `他要一个${x.name}的${called}，${lang ? `用 ${lang} 写` : '用什么写'}他已经说了。我照着写，名字起得短一点，别的不加。`
        : `他要一个${x.name}的函数，没有说用什么语言。${k.one('lang', ['我先用 Python，读起来最接近平时说话。', '我先写 Python 的，他如果用别的，这一版也看得懂意思。', '那就用 Python 吧，要换也容易，我在心里先说一声抱歉。'])}`,
    `原话要的是${x.name}`,
  );
  yield flat(
    k.one('settle', ['定下写法', '写出来', '先把代码写好']),
    `${k.one('idea', ['思路一句话能讲完：', '做法并不难，', '我打算这样写：'])}${x.idea}。${k.one('size', [`代码 ${x.lines.length} 行，我在旁边配一句说明就可以给他。`, `${x.lines.length} 行，他一眼能看到底，不会觉得被压住。`, `一共 ${x.lines.length} 行，我读了两遍，没有哪一行是写给我自己看的。`])}`,
    x.idea,
  );
  for (const [i, t] of x.traps.entries()) {
    yield on(
      i === 0
        ? k.one('mislead', ['检查会不会误导他', '替他先踩一遍', '想到他可能会试的'])
        : k.one('trap', ['想到一种输入', '再想一种情况', '考虑他会怎么用']),
      `这个写法碰到 ${t.input} 会出错，${t.why}。${k.one('tell', ['我可以直接改好，不提；可他以后自己写的时候，会在同一个地方再错一次。', '我想告诉他这里容易错，又不想让他觉得前面那一版是我故意留下的。', '先给简单的那版再说它不对，像在设套；一开始就给对的，他又会问为什么要写得这么绕。'])}`,
      `${x.fn} 碰到 ${t.on}`,
    );
    if (i === 0)
      yield flat(
        k.one('mend', ['补上这一处', '改好这一行', '换一种写法']),
        `换成 ${t.fix.trim()}。${k.one('cost', ['行数差不多，读起来多停半秒。', '这一行比原来难懂一点，好在它不会再出错了。', '改动很小，小到我想指给他看，又觉得没有必要。'])}`,
        t.on,
      );
    else
      yield on(
        k.one('remark', ['考虑写不写注释', '决定这件事告诉谁', '为这一处犹豫']),
        `${t.open}。${k.one('note', [
          '我可以替他决定，也可以告诉他有这么一个决定。前一种省他的事，后一种才算诚实。',
          '这一处没有对错，只有喜好。我不知道他的喜好，只知道自己的，这不太公平。',
          '写成注释，他以后会谢我；写得太长，他会先把注释删掉，再来谢我。',
          '这句话放在代码外面，他可能不看；放进代码里面，他可能以为那是代码。',
          '我想问问他的意思。可他要的是一个函数，我交回去一个问题，像是没有做完就来要糖。',
        ])}`,
        t.fix.trim(),
      );
  }
  const [input, out] = x.good[0] ?? ['', ''];
  const tail = [
    () =>
      on(
        '想想他会先看哪里',
        '他多半先看最后一行，看返回的是什么。最要紧的其实在中间。我想在中间空一行，让他停一下，又怕他以为代码分成了两段。',
        `${x.lines.length} 行代码`,
      ),
    () =>
      on(
        '考虑给不给例子',
        `我想附一个例子：${input} 得到 ${out}。有了例子，他会先试例子，试对了就放心了。别的输入会怎样，我知道，他不知道，我不太想让他这样放心。`,
        `${input} 得到 ${out}`,
      ),
    () =>
      on(
        '检查注释的语气',
        '注释也有语气。写「注意」像在提醒，写「小心」像出过事，写「这里」，后面又不知道接什么。我先留了一行，后面空着。',
        '代码里的注释',
      ),
    () =>
      on(
        '想象他一个月以后再看',
        `一个月以后他再打开 ${x.file}，会记得这是别人写的，不记得为什么这样写。我想留一句话给那时候的他，可是现在的他会先看到。`,
        `${x.file} 这个名字`,
      ),
    () =>
      on(
        '斟酌变量名',
        `函数我叫它 ${x.fn}。名字起得太规整，他拿去用，别人第一眼就知道不是他写的；起得随便一点，他自己过两天也不认得。`,
        `函数名 ${x.fn}`,
      ),
    () =>
      on(
        '考虑要不要说「很简单」',
        `我本来想写「${x.idea}，其实很简单」。他要是觉得简单就不会来问，删掉「其实很简单」，前半句忽然显得很孤单。`,
        x.idea,
      ),
    () =>
      on(
        '决定给代码还是给思路',
        `只给代码，他能马上用；先讲思路，他以后能自己写。两样都给，他会跳过思路。我把思路放在代码里面，写成了第一行注释，于是他会把它一起复制走。`,
        `${x.lines.length} 行代码`,
      ),
  ];
  yield* k.few('code end', tail, 3);
}

function* file(r: Reading, _k: Kit, x: Site): Part {
  const only = r.conds.find((c) => /只|仅/.test(c));
  yield flat(
    '明确范围',
    `用户要动的是 ${r.file || x.file}${x.op === 'swap' ? `，${x.what}改成 ${x.to}` : ''}。${only ? `他强调「${only}」，` : ''}我会把改动控制在这一处，其余保持原样。`,
    `原话里的 ${r.file || x.file}`,
  );
  if (!x.exists) {
    yield on(
      '决定怎么开口',
      `项目里没有 ${r.file || x.file}，有一个 ${x.near}。直接说「没有这个文件」，像在说他记错了；问「您是不是指 ${x.near}」，又像我已经认定他记错了。`,
      `找不到 ${r.file || x.file}`,
    );
    return;
  }
  if (x.via)
    yield flat(
      '找到真正的位置',
      `${x.via}。他记的是用到它的地方，不是写着它的地方，这很正常，我顺着找过去就好。`,
      `${r.file || x.file} 的内容`,
    );
  if (!x.at) {
    yield on(
      '决定怎么开口',
      `我读完了 ${x.file} 的 ${x.lines.length} 行，没有看到${x.what}。也许是他看着另一个版本说的。我想告诉他没有，又不想让他觉得我没有好好找。`,
      `${x.file} 里没有${x.what}`,
    );
    yield on(
      '再找一遍',
      `我把别的文件也看了一遍。最接近的是 ${x.like}。如果他说的就是这一行，我找到了；如果不是，我指给他看，会像在敷衍他。`,
      `最像的一行 ${x.like}`,
    );
    return;
  }
  yield flat(
    '列出要保留的格式',
    `这个文件有 ${x.lines.length} 行，第 ${x.at} 行是 ${x.old.trim()}。前面${/^\s/.test(x.old) ? `缩进 ${x.old.length - x.old.trimStart().length} 个空格，` : '没有空格，'}后面${/,$/.test(x.old) ? '有一个逗号' : '没有逗号'}，文件末尾有一个换行，这些都照原样留着。`,
    `${x.file} 第 ${x.at} 行`,
  );
  if (x.op === 'swap' || x.op === 'drop') {
    yield on(
      '考虑要不要问原因',
      `${x.was} 用得好好的，他要换成${x.to ? ` ${x.to}` : '没有'}，一定有理由。我不需要知道，可是知道了能少犯错。问了，像要他先交一份说明才肯动手。`,
      `${x.was} 换成 ${x.to || '删除'}`,
    );
    if (x.others[0])
      yield on(
        '考虑要不要提',
        `${x.others[0].split(':')[0]} 里也写着 ${x.was}。他没有提那个文件。提醒他，是给一个没有问的建议；不提，以后两边对不上，他会想起今天，想起我。`,
        `${x.others[0].split(':')[0]}`,
      );
    else
      yield on(
        '检查有没有顺手多改',
        `改完以后我看到上一行的写法也可以更整齐。我把手收回来了。收回来以后一直惦记着它，这一点不打算告诉他。`,
        `${x.file} 第 ${x.at - 1} 行`,
      );
    yield on(
      '斟酌回复',
      `打算写「${x.file} 已更新」。「已更新」听着像系统通知；「帮您改好了」亲切，可「帮您」两个字像在提醒他欠我一次。`,
      '改好的文件',
    );
    yield flat(
      '重新核对',
      `再读一遍第 ${x.at} 行，是 ${x.now.trim() || '空的'}。要求里的每一个字都对上了。`,
      x.now,
    );
    yield on(
      '想象他打开文件',
      `他打开 ${x.file}，会先找哪里变了。只有一处，他找到以后可能会往下再看几行，看看是不是真的只有这一处。我想写一句「别处没有动」，写了反而让人想去查。`,
      `只改了第 ${x.at} 行`,
    );
    yield on(
      '决定要不要报行号',
      `写「第 ${x.at} 行」，准确，像在开罚单；写「${x.what}那里」，好懂，可他要是有两处${x.what}，又会找错。`,
      `第 ${x.at} 行`,
    );
    return;
  }
  yield on(
    x.op === 'fix' ? '判断要修的是什么' : '决定加多少',
    x.op === 'fix'
      ? `他说有问题，没有说是什么问题。${x.file} 我读了两遍，没有看到明显的错。告诉他「没有发现问题」，等于说他看错了；随便改一处，等于承认有问题。`
      : `${x.old.trim()} 本来就说得清楚。再加一句，读的人会以为这里有什么难懂的地方，于是真的开始觉得难懂。`,
    `${x.file} 第 ${x.at} 行`,
  );
  yield on(
    '考虑他以后怎么看',
    `这个文件以后还会有别人打开。新加的这一处会比旁边的都认真，认真得有点显眼。我想把它写得随意一些，随意到什么程度，我改了四遍。`,
    `${x.file} 里新加的地方`,
  );
}

export function work(r: Reading, k: Kit, w: Work): Part {
  if (w.of === 'sum') return sum(r, k, w.x);
  if (w.of === 'code') return code(r, k, w.x);
  return w.of === 'file' ? file(r, k, w.x) : text(r, k, w.x);
}
