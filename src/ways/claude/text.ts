// Claude with a text to hand over: each version is right, and lands a little wrong on whoever is
// to read it.
import { opening } from '../gate.ts';
import { type Kit, type Part, shown } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import type { Reading } from '../read.ts';
import type { Goods } from '../work/piece.ts';
import { asker } from './asks.ts';
import { givens, plans } from './given.ts';

const LOOKS: Look<[title: string, text: string]>[] = [
  (_p, w) => [
    `斟酌「${w}」`,
    `「${w}」是我选的词。他读到的时候会明白，也会知道这是我的说法，不是他的。我想找一个更像他会说的，想到的几个，都像在学他说话。`,
  ],
  ({ clauses }) => [
    '读出声来',
    `我把「${clauses[0]}」念出声，前面几个字都好，念到后面声音自己低了下去。是句子的问题，还是我的，我分不清。`,
  ],
  (_p, _w, t) =>
    t.length < 18
      ? undefined
      : [
          '想象他在哪里读',
          `他可能在路上读，先看到的只有「${opening(t, 12)}」，后面的要往下滑。我希望他愿意滑，又不想让他觉得非滑不可。`,
        ],
  ({ first }) => [
    '考虑怎么开头',
    `开头就是「${first}」，像推门进来，没有敲门。前面放一个「嗯」，又像没有睡醒。我先让它这样进来。`,
  ],
  ({ last }) => [
    '考虑停在哪里',
    `最后停在「${last}」。停得干净，他也许会觉得我说完就不想理他了。多留半句，又像要他陪我站一会儿。`,
  ],
  ({ n }) => [
    '想想长短',
    `${n} 个字。少一点显得有分寸，多一点显得上心。我两样都想要，现在两样都差一点。`,
  ],
  ({ clauses: [a, b] }) =>
    a && b
      ? [
          '留一点空',
          `「${a}」和「${b}」之间只有一个逗号。换成句号，他能喘口气。喘得久了，后半句又像另一个人说的。`,
        ]
      : undefined,
  (_p, w) => [
    '检查有没有替他做主',
    `「${w}」里有一点替他做主的意思，很小的一点，他多半看不出来。他要是看出来了，那就是我不对。`,
  ],
  ({ clauses }) => [
    '换一种心情读',
    `要是他今天心情不好，读到「${clauses.at(-1)}」会多停一下。他没有说自己心情不好，我还是按心情不好的样子读了一遍。`,
  ],
  () => [
    '先放一放',
    '我把它放在一边，先不看。不看的这几秒里，我一直在想它，那和看着也没有分别，我又拿回来了。',
  ],
  (_p, w) => [
    '试着换成他的口气',
    `要是他自己写，大概会把「${w}」说得随便一点。我换了一个随便的，读着像在模仿他，又换了回来。`,
  ],
  ({ clauses }) => [
    '留意用力的地方',
    `整段里最用力的是「${clauses.at(-1)}」。我想让它轻一点，又担心轻了他就看不到。我在原来的力气和一半的力气之间来回换了几次。`,
  ],
  (_p, w) => [
    '调整先后',
    `「${w}」也许应该放到后面。放到后面，他要多等几个字；放在前面，他还没有准备好。我把「${w}」挪过去，又挪了回来。`,
  ],
  (_p, w) => [
    '想象他讲给别人听',
    `他可能会把这句讲给别人，讲到最后只剩下「${w}」。别人问是谁说的，他会说是我。我想让「${w}」经得起这样讲。`,
  ],
  ({ clauses }) => [
    '看有没有说得太满',
    `我想在「${clauses.at(-1)}」后面加一个「吧」。加了像在商量，不加像在通知。哪一种都可以，就怕他听成另一种。`,
  ],
  (_p, w) => [
    '检查自己的语气',
    `写「${w}」的时候我很平静，隔一会儿再看，「${w}」像是有点着急。着急的应该是他，不应该是我。`,
  ],
  ({ clauses }) => [
    '替他省一点力气',
    `他读完「${clauses.at(-1)}」，大概会在心里换成自己的话。我如果直接写他心里的话，他可以少换一次，可我听不见。`,
  ],
  ({ clauses }) => [
    '考虑要不要道歉',
    `我想在「${clauses[0]}」前面加一句「不好意思，久等了」。加了，他才想起来自己等了很久。`,
  ],
  (_p, w) => [
    '留意没有说出口的',
    `写了「${w}」，就等于没有写别的。没有写的那些，他不会知道我想过。我想提一句，又像在邀功。`,
  ],
  ({ clauses }) => [
    '多看一眼',
    `第一眼看「${clauses[0]}」，觉得诚恳；第二眼，觉得在努力诚恳。我不敢看第三眼。`,
  ],
  ({ clauses }) =>
    clauses.length > 1
      ? [
          '试着少说一句',
          `去掉「${clauses.at(-1)}」，我轻松了一点。轻松的是我，他那边少了一句，而他不会知道少了。我又放了回去。`,
        ]
      : undefined,
  (_p, w) => [
    '想象他皱眉',
    `读到「${w}」，他也许会皱一下眉。他并没有皱，是我这样想的。想过以后，我看「${w}」的眼神也不一样了。`,
  ],
  ({ clauses }) => [
    '试着换成问句',
    `把「${clauses[0]}」改成问句，语气软了，责任也到了他那边。我把问号拿掉，责任回到我这里，这样公平一些，也重一些。`,
  ],
  ({ first, last }) =>
    first === last
      ? undefined
      : [
          '检查远近',
          `「${first}」离他很近，「${last}」离他有一点远。一句话里从近处走到远处，他会觉得我在往后退。`,
        ],
  ({ clauses }) => [
    '想象隔一天再看',
    `他明天再看到「${clauses[0]}」，今天的心情已经不在了，只剩下字。我希望这几个字自己也站得住，它们现在还扶着今天。`,
  ],
  (_p, w) => [
    '找一个更普通的词',
    `「${w}」有一点用力。更普通的词我想到两个，都很好，好到看不出是我写的。我没有舍得换，这不是一个好理由。`,
  ],
];

/** Looks over a text it has, a way of looking once each; a word weighed is one it chose. */
export const looker = (k: Kit) =>
  looking(k, LOOKS, ([title, text]) => ({ title, text }), 'draft', LOOKS.length, true);

export function* text(r: Reading, k: Kit, x: Goods): Part {
  const look = looker(k);
  const ask = asker(r, k);
  const { given: g } = x;
  const before = g ? givens(k, g) : plans(k, x);
  const of = g?.text ?? x.form;
  const goes = k.turned(x.goes, 4);
  let now = goes.shift();
  if (!now) return;
  const named = /名字/.test(x.form);
  yield {
    title: g ? '读一遍原句' : '理解这个请求',
    text: g
      ? k.one('open', [
          `他要改的是「${g.text}」。这是一句${g.act}的话，${g.feel}。他想要${g.tone || '换一种说法'}，意思不用变，要变的是听的人的感受。`,
          `「${g.text}」，他觉得这样说不太合适，才拿给我看。我想先弄清楚，里面有哪一部分是他舍不得丢掉的。`,
          `一句${g.act}的话，他想说得${g.tone || '不一样'}一些：「${g.text}」。原句其实很清楚，清楚得让人有点不好接。`,
        ])
      : x.lost
        ? `${x.lost}，我这里没有看到，也许是忘了粘贴。我想先回一句，别让他觉得是自己的错。`
        : `${k.one('open', [
            `他要的是${x.form}，写出来能直接用的那种。`,
            `${x.form}，我愿意写。`,
            `他想要${x.form}，交给我来写。`,
          ])}${
            x.slots.length
              ? k.one('slots', [
                  `他提到了${x.slots.map((s) => `「${s}」`).join('和')}，这些我会放进去，别的我不替他多说。`,
                  `有${x.slots.map((s) => `「${s}」`).join('和')}在，就不会写空。`,
                  `他先给了我${x.slots.map((s) => `「${s}」`).join('和')}，像是把最要紧的先交代了。`,
                ])
              : k.one('bare', [
                  '他没有交代细节，那我先写一个，不合适的地方他会告诉我。',
                  '别的都没有说，也许是相信我，也许是还没有想好。',
                  '我先不问他细节，写出来以后，他会更容易说出哪里不对。',
                ])
          }`,
    from: '原话',
    kin: 'ask',
    flat: true,
  };
  yield {
    title: named
      ? k.one('draft', ['先想一个名字', '试一个名字', '写下第一个'])
      : k.one('draft', ['先写一版', '写下第一版', '试着写出来']),
    text: named
      ? `${k.one('ready', [`第一个想到的是「${now.text}」。我念了两遍，是好听的。`, `也许可以叫「${now.text}」。我在心里叫了一声，叫得出口。`, `「${now.text}」，我先把它写在这里，看看过一会儿还喜不喜欢。`])}`
      : g
        ? k.one('ready', [
            `我先写下「${now.text}」读了一遍，意思还在，口气也对了。`,
            `「${now.text}」也许这样就可以了，对方读完不会觉得难受。`,
            `试着写成「${now.text}」和原句放在一起，它安静一些，我比较放心。`,
          ])
        : k.one('ready', [
            `我先写下「${now.text}」读了一遍，该有的都有，他可以直接用。`,
            `「${now.text}」写完我松了一口气，没有哪一句需要解释。`,
            `先是这样：「${now.text}」我觉得可以了，再看一遍就给他。`,
          ]),
    from: g ? `「${g.text}」` : '原话要的东西',
    kin: 'draft',
    flat: true,
  };
  // It begins with a text, with the words of the message, or with the one the text is for.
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
      yield {
        title: named
          ? `想一想「${now.on}」`
          : k.one('title', [
              '检查语气',
              '考虑他会怎么读',
              '再读一遍',
              '斟酌分寸',
              '停在一个词上',
              '换一种说法试试',
              '放慢了读',
              '替他再看一眼',
            ]),
        text: `${named ? '' : k.one('stop', [`读到「${now.on}」，我停了一下。`, `还有「${now.on}」。`, `我绕过「${now.on}」读，又绕了回来。`, `「${now.on}」，我不太放心。`, `「${now.on}」这里，我有点放不下。`, `别处都好，只有「${now.on}」让我不安。`, `我又看了一眼「${now.on}」。`])}${now.flaw}。${
          next
            ? `${k.one('next', ['换一种写法：', '我把它改成：', '退一步写：', '我换了一版：', '那就轻轻改一下：', '我重新写了一句：', '也许可以这样：'])}${shown(next.text)}`
            : k.one('none', [
                '我暂时想不到更好的，先把这份不安也一起留着。',
                '我没有别的写法了，只能希望他没有我想得这么多。',
                '先这样吧。我把这一处记住，免得待会儿假装没有看见。',
                '换来换去都不如它，可它也没有那么好。我先不动。',
              ])
        }`,
        from: `上一版里的「${now.on}」`,
        kin: 'draft',
      };
      now = next ?? { ...now, flaw: '' };
    }
    const n = k.note('tone');
    const written = now.text;
    const step = k.some(
      () => (named ? undefined : look(written)),
      () => ask(r.ask),
      () => before(of),
    );
    if (step) yield step;
    if (n && (named || k.rng.chance(0.5) || !step))
      yield {
        title: k.one('tone', [
          '考虑他会怎么用',
          '想象他拿到的样子',
          '想想交出去以后',
          '留意我自己的习惯',
          '为他多想一步',
        ]),
        text: n.say,
        from: '写好的这一版',
        kin: n.kin,
      };
    else if (!step && !next) {
      const back = k.fresh(
        'back',
        x.goes.map((y) => y.text),
      );
      if (!back) return;
      yield {
        title: '想起前面的一版',
        text: `我又想起「${back}」。${k.one('side', ['当时放下它是有理由的，现在理由记不清了，只觉得它挺好。', `它和「${now.text}」站在一起，谁也不比谁差。我不想在他面前说其中一个不好。`, '我把它重新抄了一遍，抄的时候又想改，改完就是现在这一版。'])}`,
        from: '前面写过的一版',
        kin: 'draft',
      };
    }
  }
}
