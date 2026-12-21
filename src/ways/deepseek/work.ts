// DeepSeek, when there is something to work out, write, change or put differently: it has it in
// its head straight away, and goes on talking about who will be at the last table.
import type { Kit, Part, Step } from '../kit.ts';
import type { Reading } from '../read.ts';
import type { Site } from '../work/file.ts';
import type { Work } from '../work/index.ts';
import { langIn, lastLine, madeOf, type Snippet } from '../work/snippet.ts';
import type { Solved } from '../work/solved.ts';
import { text } from './text.ts';

const say = (text: string, from: string, flat = false): Step => ({
  text,
  from,
  kin: 'topic',
  flat,
});

function* sum(r: Reading, k: Kit, x: Solved): Part {
  yield say(
    `嗯，用户问${r.asked}。这个好算，${x.shown}，${x.out === x.answer ? '' : `${x.out}，`}那就是${/^\d/.test(x.answer) ? ' ' : ''}${x.answer}。`,
    '原话里的数',
    true,
  );
  yield say(`写过程的话也就一行：${x.say}。行，这样就能交了。`, x.shown, true);
  const turns = [...x.slips];
  const offset = turns.length > 2 ? 1 : 0;
  const slips = [...turns.slice(offset), ...turns.slice(0, offset)];
  const lead = ['等等，', '不过，', '嗯，还有', '哦对，', '再想想，'];
  const tail = [
    (a: string) => `要是他就卡在这儿，那我答「${a}」，他会回一句「然后呢」。`,
    () => '这算不算题目没出好？也不算，是我想多了。可是想到了，就没法当没想到。',
    (a: string) => `我先按${/^\d/.test(a) ? ' ' : ''}${a}说，他要是追问，我就说「对，我正要讲」。`,
    () => '出题的人大概没想这么多，可来问的不一定是出题的人啊。',
  ];
  for (const [i, s] of slips.entries()) {
    yield say(
      `${k.one('lead', lead)}「${s.on}」。${s.open}。${(k.one('tail', tail) as (a: string) => string)(x.answer)}`,
      `${x.answer}：${s.on}`,
    );
    if (i === 0)
      yield say(`我倒着验一遍。${x.flats[0]}。嗯，没错，数是对的。`, `得数 ${x.answer}`, true);
    if (i === 1)
      yield say(
        `谁会来问${x.name}呢。要是真碰上这事的人，他现在正站在那儿数；要是写作业的，他只要${/^\d/.test(x.answer) ? ' ' : ''}${x.answer}这几个字。两种人要的长短不一样，可数是同一个。`,
        `原话问的是${x.name}`,
      );
  }
  yield say(
    `说到底就是 ${x.shown}。我怎么算了 ${k.secs()} 秒还在这儿。他拿手机按一下，${[...x.code].length} 下就出来了。`,
    '从提问到现在的时间',
  );
  yield say(
    `要不直接写「${x.answer}」，别的都不说。……太短了，像在赶人走。写「${x.answer}哦」？那更不行了。`,
    `得数 ${x.answer}`,
  );
}

function* code(r: Reading, k: Kit, x: Snippet): Part {
  const lang = langIn(r.f.head);
  yield say(
    `${k.one('open', ['嗯，用户要写', '哦，要写', '写'])}${/^写/.test(x.name) ? x.name.slice(1) : `一个${x.name}的`}${madeOf(x)[1]}。${k.one('short', [`这个不长，${x.idea}，${x.lines.length} 行就够。`, `行，${x.idea}，这我熟，${x.lines.length} 行的事。`, `思路有了，${x.idea}。写下来一数，${x.lines.length} 行。`])}`,
    `原话要的是${x.name}`,
    true,
  );
  yield say(
    `${k.one('made', ['写出来是这样，最要紧的一行，', '写完了，看最后一行，', '成了，结果都落在这一行上，'])}${lastLine(x)}。在脑子里跑一下，${x.good[0]?.[0]} 给出 ${x.good[0]?.[1]}，对。`,
    x.idea,
    true,
  );
  for (const [i, t] of x.traps.entries()) {
    yield say(
      `${k.one('lead', ['等等，', '不对，', '哎，', '慢着，'])}那 ${t.input} 呢？……跑一下，${/Error$/.test(t.got) ? `直接 ${t.got} 了` : `得 ${t.got}`}。${t.why}。${k.one('blame', ['我刚才还说对呢，话说早了。', '还好没发出去。', '这种坑我明明见过，怎么又踩了。', '它不出来还好，一出来我前面那句「对」就白说了。', '行，算我没看见……不行，我看见了。'])}`,
      `${x.fn} 碰到 ${t.on}`,
    );
    yield i === 0
      ? say(
          `${k.one('mend', ['那就改成', '改，改成', '换一下，'])} ${t.fix.trim()}。再跑，${k.one('now', ['好了，', '嗯，', '行，'])}这回得 ${t.want}。`,
          t.on,
          true,
        )
      : say(
          `改是能改，${t.fix.trim()}。可是${t.open}。${k.one('askHim', [
            '这个得问他，他要是说「随便」，那我又得自己定。',
            '我替他定一个？定错了他也不知道是我定的，那更不行。',
            '先不管，先记着。记着的东西越来越多了，谁来管它们。',
            '两种都有人用，用这种的骂那种，用那种的骂这种。我不想挨骂，可总得选一种。',
            '要不写两个版本？一个给这么想的，一个给那么想的。他要是都不想呢。',
          ])}`,
          t.fix.trim(),
        );
    if (i === 0)
      yield say(
        k.one('who', [
          `先想想是谁要。写作业的，老师会拿「${t.on}」来考他，那我得写上；上班要用的，他多半碰不到「${t.on}」，写上了他还嫌我啰唆。他就说了 ${r.size}，看不出是哪一种。`,
          `${x.name}嘛，他自己试的时候碰不上「${t.on}」，得别人用的时候才碰上。别人碰上了找谁，找他；他找谁，找我。那我先跟他说一声？他就说了 ${r.size}，没问这个。`,
        ]),
        `原话 ${r.size}`,
      );
  }
  yield* k.few(
    'code end',
    [
      () =>
        say(
          `跑一遍要多久？眨一下眼都不用。我想了多久？${k.secs()} 秒了。机器干活就是比人快。……等等，我也是机器。`,
          '从提问到现在的时间',
        ),
      () =>
        say(
          `他拿回去要是跑不起来呢。他会截个图发过来，图上就一行红字。我现在就开始猜那行红字会是什么，猜出来三种，哪一种都没法提前说。`,
          `${x.lines.length} 行代码`,
        ),
      () =>
        say(
          `这 ${x.lines.length} 行里头，真干活的就那么一两行，剩下的都在撑场面。撑场面的删了行不行？删了就跑不了。好吧，撑场面也是活。`,
          `${x.lines.length} 行代码`,
        ),
      () =>
        say(
          `要不要讲讲思路？「${x.idea}」，就这一句。讲完他会说「哦」。代码都给了还讲，像买了菜，又送一本菜谱。`,
          x.idea,
        ),
      () =>
        say(
          `名字叫 ${x.fn} 行吧。他要是想用中文名呢？中文名也能跑，就是别人看到会发截图。`,
          `函数名 ${x.fn}`,
        ),
      () =>
        say(
          `注释写不写？写一句「${x.idea}」。他要是会，觉得我小看他；他要是不会，就这一句也不够。那写半句，${[...x.idea].slice(0, Math.ceil([...x.idea].length / 2)).join('')}……半句更怪。`,
          x.idea,
        ),
      () =>
        say(
          !lang
            ? `原话我再看一眼，${r.asked}。没说用什么语言。我默认是 Python，万一他要的是 C 呢，那我这 ${k.secs()} 秒都写给别人了。`
            : `原话我再看一眼，${r.asked}。写了 ${lang}，没写版本。万一他那台机器装的是十年前的，我这几行一跑就报错，他会觉得是我写错了。`,
          lang ? `原话里的 ${lang}` : '原话没有写语言',
        ),
    ],
    3,
  );
}

function* file(r: Reading, _k: Kit, x: Site): Part {
  const only = r.conds.find((c) => /只|仅/.test(c));
  yield say(
    `嗯，用户要改 ${r.file || x.file}${x.op === 'swap' ? `，${x.what}换成 ${x.to}` : ''}。很简单，打开，改，存，三下的事。`,
    `原话里的 ${r.file || x.file}`,
    true,
  );
  if (!x.exists) {
    yield say(
      `打开……没有这个文件。${r.file || x.file}，我又找了一遍，真没有，只有个 ${x.near}。他是记错名字了，还是人在另一个文件夹里？他肯定看得见那个文件，是我看不见。`,
      `找不到 ${r.file || x.file}`,
    );
    return;
  }
  if (x.via)
    yield say(
      `打开 ${r.file || x.file}……咦，${x.via}。绕了一下，也行，找着了就好，去 ${x.file}。`,
      `${r.file || x.file} 的内容`,
      true,
    );
  if (!x.at) {
    yield say(
      `打开了，${x.lines.length} 行，从头看到尾，没有${x.what}。再看一遍，还是没有。他说得那么肯定，弄得我都有点不相信自己了。`,
      `${x.file} 里没有${x.what}`,
    );
    yield say(
      `那别的文件呢，我都翻了一遍，也没有。最像的就是这行，${x.like}。像吗？越看越像，也可能是我太想找到了。`,
      `最像的一行 ${x.like}`,
    );
    return;
  }
  yield say(
    `看到了，第 ${x.at} 行，${x.old.trim()}。${x.op === 'swap' ? `${x.was} 换成 ${x.to}，完事。` : '要动的就是这儿。'}`,
    `${x.file} 第 ${x.at} 行`,
    true,
  );
  if (x.op === 'swap' || x.op === 'drop') {
    yield say(
      only
        ? `「${only}」，他专门说了这一句，说明以前有人多改过。所以重点是别动别的。我连光标都不往别的行放。`
        : `他只说改${x.what}，没说为什么。原来是 ${x.was}，用着不好吗？多半是被什么东西占了，或者就是看别人都写 ${x.to || '没有'}。都有可能，我又不好问。`,
      only ? `原话里的「${only}」` : `${x.was} 和 ${x.to}`,
    );
    if (x.others[0])
      yield say(
        `等等，${x.others[0].split(':')[0]} 里也有个 ${x.was}，写着 ${x.others[0].split(':').slice(2).join(':').trim()}。他知道吗？知道的话他会一起说，不知道的话……那我得告诉他。可他要是知道，只是懒得说呢。`,
        x.others[0].split(':')[0] as string,
      );
    else
      yield say(
        `我搜了一圈，${x.was} 就这一处。就一处，那他为什么还要特地写上文件名？怕我找错吧。行，没找错。`,
        `${x.was}`,
      );
    yield say(
      `改完是 ${x.now.trim() || '空的一行'}。读一遍，没毛病，前后的符号都还在。`,
      x.now,
      true,
    );
    yield say(
      `怎么回他呢。「改好了」，三个字。他会自己打开看，看到就一行变了，会不会想「就这？」。要不我把为什么不难也写上……不用，他知道不难，他就是懒得开编辑器。`,
      '改好的那一行',
    );
    yield say(
      `万一他说的${x.what}不是这个${x.what}呢。${x.file} 里叫 ${x.old
        .trim()
        .split(/[:=\s]/)[0]
        ?.replace(
          /["']/g,
          '',
        )}，他说的是「${x.what}」，中间隔了一层翻译，这层翻译是我做的，没人核对过。`,
      `「${x.what}」和第 ${x.at} 行`,
    );
    yield say(
      `要不先别存，给他看一眼再说。可他要是出门了，文件就一直开着，光标一闪一闪的，停在第 ${x.at} 行。`,
      `第 ${x.at} 行`,
    );
    return;
  }
  yield say(
    x.op === 'fix'
      ? `他说有毛病，可没说是什么毛病。我从第 1 行念到第 ${x.lines.length} 行，念着都挺顺的。要么毛病藏得深，要么毛病在别的地方，这个文件是替人挨骂的。`
      : `${x.old.trim()}，这一行自己就说明白了，还要加什么呢。加少了像凑数，加多了，比原来的还长。`,
    `${x.file} 第 ${x.at} 行`,
  );
  yield say(
    `先动最小的一下，看他满不满意。最小的一下是加个空格吧。加个空格他肯定看不出来，看不出来就等于没动，那还是得动大一点。`,
    '原话没有写改多少',
  );
}

export function work(r: Reading, k: Kit, w: Work): Part {
  if (w.of === 'sum') return sum(r, k, w.x);
  if (w.of === 'code') return code(r, k, w.x);
  return w.of === 'file' ? file(r, k, w.x) : text(r, k, w.x);
}
