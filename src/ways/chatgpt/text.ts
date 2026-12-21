// ChatGPT with a text to hand over: it writes the whole of it, finds a word that will not do,
// writes it again, and between the two looks over what it has, letter by letter.
import { type Kit, type Part, type Step, shown, zi } from '../kit.ts';
import { type Look, looking, without } from '../parts.ts';
import type { Reading } from '../read.ts';
import type { Goods } from '../work/piece.ts';
import { asker } from './asks.ts';
import { givens, plans } from './given.ts';

const LOOKS: Look<[title: string, text: string]>[] = [
  ({ n }, _w, t) => [
    '对照原话',
    `把原话和这一版并排放着读。原话一口气问完，这一版 ${n} 个字，读到${t.length > 24 ? '一半' : '最后'}才到要紧的地方。要紧的往前挪，前面那几个字又没有地方放。`,
  ],
  (_p, w, t) => {
    const c = without(t, w);
    return c
      ? [`试着删掉「${w}」`, `删掉「${w}」，这半句剩下「${c}」。看得懂，像发到一半断了。放回去。`]
      : undefined;
  },
  ({ lines, rest }) => [
    '按手机排版',
    `手机上一行大约 18 个字，这一版排 ${lines} 行，最后一行 ${rest} 个字。${rest < 5 ? '孤零零的几个字，看着像漏了什么' : '没有排满，后面空着的地方看着像还有话'}。`,
  ],
  ({ n }) => [
    '朗读一遍',
    `念一遍大约 ${Math.max(2, Math.round(n / 4))} 秒。用户把那句话打出来，用的时间比这个长。回得太快，他会觉得我没有想过。`,
  ],
  ({ clauses: [a, b] }) =>
    a && b
      ? [
          '调换顺序',
          `把「${b}」挪到「${a}」前面再读。意思没有变，重点变了。哪一个才是重点，读了两遍，各有一遍觉得是。`,
        ]
      : undefined,
  ({ commas }, _w, t) =>
    commas
      ? [
          '核对标点',
          `一共 ${commas} 个逗号，最后是${/。$/.test(t) ? '句号。有了句号，看着像说完了。说完了他就不会再问，这算好还是不好' : '空的。加上句号像说完了，不加像手滑发出去的，哪一种好'}，我还没有定。`,
        ]
      : undefined,
  ({ first, clauses }) => [
    '检查开头',
    `第一个词是「${first}」。只扫一眼的人，看到的就是它。把「${clauses.at(-1)}」放到最前面，又像没头没尾。先维持现在的顺序。`,
  ],
  ({ last }) => [
    '检查结尾',
    `停在「${last}」上。收得住，只是收得有点快，像赶着去回下一个人。再加几个字，又像舍不得走。`,
  ],
  (_p, w) => [
    '圈出重点',
    `要是只能加粗一个词，加粗「${w}」。加粗以后，其他的字看着都像陪它来的。去掉加粗，又看不出哪里要紧。`,
  ],
  ({ clauses }) => [
    '隔一会儿再读',
    `再读一遍「${clauses[0]}」，还是通顺。通顺的句子连着读三遍就不像中文了，我停在第二遍。`,
  ],
  (_p, w) => [
    `查找「${w}」的近义词`,
    `「${w}」有几个意思差不多的词，换上去都能读通。都能读通，说明这里用哪个都行，也说明我选「${w}」没有理由。`,
  ],
  ({ top: [c, n] }) =>
    n > 1
      ? [
          '检查重复',
          `「${c}」出现了 ${n} 次。数之前没有注意到，数完以后，每次读到「${c}」都会停一下。`,
        ]
      : undefined,
  ({ n }, _w, t) => [
    '检查语气',
    `没有${/！/.test(t) ? '问号' : '感叹号'}，看着有点平。加一个，像在推销；加两个，像在吵架。${n} 个字，先一个都不加。`,
  ],
  (_p, w) => [
    '换一个读者',
    `换成一个赶时间的人来读，他大概只会看见「${w}」，其他的一扫而过。要是他看见的是别的词，这一版就得重写。`,
  ],
  ({ clauses }) =>
    clauses.length > 1
      ? [
          '从后往前读',
          `从「${clauses.at(-1)}」往前读。倒着读，每一句都像在解释后一句；正着读，没有一句在解释前一句。`,
        ]
      : undefined,
  (_p, w) => [
    '把这句话搜一遍',
    `搜出来的结果里，「${w}」前后都是别人写的，写得差不多。差不多，说明没有错，也说明用户可能已经看过了。`,
  ],
  ({ n }) => [
    '和平时的长度比',
    `平时一条回答两百个字上下，这一版 ${n} 个字。他看完会往下滑，看看下面还有没有。下面没有。`,
  ],
  (_p, w) => [
    '确认能不能转发',
    `他可能会把这一版转给别人。离开这个页面，「${w}」就没有人解释了。加一句解释，转发的时候又要多选一行。`,
  ],
  (_p, w) => [
    '检查深浅',
    `「${w}」小学生看得懂，大人看了会觉得是写给小学生的。换一个深一点的词，小学生不问了，大人要想一下。`,
  ],
  ({ first }) => [
    '试着换开头',
    `把开头的「${first}」换成「其实」，马上像有内情；换成「首先」，后面就得有「其次」。都不合适，换回来。`,
  ],
  ({ clauses }) => [
    '找出可以删的',
    `去掉「${clauses.at(-1)}」不影响意思，去掉别的也不影响。能去掉的都去掉以后，剩下一个句号。句号也可以去掉。`,
  ],
  () => [
    '当作已经发出去了',
    '假装这一版已经发出去了，再看一遍。没有发的时候觉得可以，一发出去就想改。既然发出去会想改，就先不发。',
  ],
];

/** Looks over a text it has, a way of looking once each. */
export const looker = (k: Kit) => looking(k, LOOKS, ([title, text]) => ({ title, text }));

export function* text(r: Reading, k: Kit, x: Goods): Part {
  const look = looker(k);
  const ask = asker(r, k);
  const { given: g } = x;
  const before = g ? givens(k, g) : plans(k, x);
  const of = g?.text ?? x.form;
  const check = k.one('check', ['检查', '核对', '推敲', '再看', '修改']);
  const goes = k.turned(x.goes, 4);
  let now = goes.shift();
  if (!now) return;
  const named = /名字/.test(x.form);
  yield {
    title: k.one('title', ['理解需求', '提取要求', '确认要写的东西']),
    text: g
      ? k.one('open', [
          `要改的是「${g.text}」，${zi(g.text)} 个字，是一句${g.act}的话。用户想要${g.tone ? `${g.tone}一点` : '换个说法'}，一遍就能改完。`,
          `原句是「${g.text}」，要${g.tone ? `${g.tone}一点` : '换个说法'}。意思已经有了，只动几个词，很快。`,
          `任务是改一句${g.act}的话：「${g.text}」。不用补内容，换个说法就可以交。`,
        ])
      : x.lost
        ? `${x.lost}没有发过来。这里是第一条消息，往上看没有别的。先回一句，请用户补上。`
        : named
          ? k.one('open', [
              `用户要的是${x.form}${x.count ? `，要${x.count}` : ''}，直接写出来，不用解释怎么起的。`,
              `要起${x.form}${x.count ? `，一共${x.count}` : ''}。名字短，写出来就能看，不用打草稿。`,
              `起${x.form}${x.count ? `，${x.count}` : ''}。他没有说喜欢什么样的，先按好念、好记来。`,
            ])
          : `${k.one('open', [
              `用户要的是${x.form}，直接写成品，不用解释怎么写。`,
              `要写的是${x.form}，写完就能用，不附说明。`,
              `写${x.form}。先出一版，有不对的再改，应该不用改。`,
            ])}${x.slots.length ? k.one('slots', [`原话里的${x.slots.map((s) => `「${s}」`).join('和')}要写进去。`, `他提到了${x.slots.map((s) => `「${s}」`).join('和')}，不能漏。`]) : ''}`,
    from: '原话',
    kin: 'ask',
    flat: true,
  };
  yield {
    title: named ? '起一个名字' : g ? '改写' : `写出${x.form}`,
    text: named
      ? `${x.count ? `要${x.count}，先定第一个：「${now.text}」，` : `就叫「${now.text}」，`}${k.one(
          'ready',
          ['好写，也好喊。', '看一眼就能记住。', '念了两遍，没有不顺的地方。'],
        )}${x.count ? '剩下的照这个来。' : '可以定了。'}`
      : g
        ? k.one('ready', [
            `${now.how}，写成「${now.text}」意思没有变，可以发了。`,
            `${now.how}：「${now.text}」读着顺，原来的意思也在，可以交了。`,
            `改成「${now.text}」办法是${now.how}。一次就成，不用再动。`,
          ])
        : k.one('ready', [
            `写好了：「${now.text}」拿去就能用，可以发了。`,
            `第一版：「${now.text}」该有的都有，可以交了。`,
            `写成这样：「${now.text}」读了一遍，没有错字，也没有空着的地方，可以发。`,
          ]),
    from: g ? `「${g.text}」` : '原话要的东西',
    kin: 'draft',
    flat: true,
  };
  // It begins with a text, with the words of the message, or with what the text is to be.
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
        title: `${check}「${now.on}」`,
        text: `${now.flaw}。${
          next
            ? k.one('next', [
                `换成${shown(next.text)}`,
                `改写：${shown(next.text)}`,
                `那就写${shown(next.text)}`,
                `重新来一个：${shown(next.text)}`,
                `改成${shown(next.text)}`,
                `这一版写${shown(next.text)}`,
                `删掉重写：${shown(next.text)}`,
              ])
            : k.one('none', [
                '没有更合适的可以换，先留着，把这一条记在旁边。',
                '想不出别的写法了，先把这个词圈起来，正文不动。',
                '换法都试过了，先不换，等要发的时候再看一眼。',
                '这一处暂时没有办法，先看别处，别处改好了它也许就不显眼了。',
              ])
        }`,
        from: `上一版里的「${now.on}」`,
        kin: 'draft',
      };
      now = next ?? { ...now, flaw: '' };
    }
    const n = k.note('but');
    const written = now.text;
    const step: Step | undefined = k.some(
      () => (named ? undefined : look(written)),
      () => ask(r.ask),
      () => before(of),
    );
    if (step) yield step;
    if (n && (named || k.rng.chance(0.5) || !step))
      yield {
        title: n.title,
        text: `${n.doubt}${k.one('later', [`先记下来，${named ? '名字' : '正文'}不动。`, '这一条等交的时候一起说。', '先不改，改了还会有下一处。', '想到了，暂时用不上。', '写在草稿边上，交的时候删掉。', '不动，等他问起来再说。'])}`,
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
        title: '和前面的放在一起',
        text: `把「${back}」也找回来，和现在的并排放着。${k.one('side', ['左边顺口，右边稳当，换过来看又反了。', '两个都能用。都能用，就得有一个用不上的理由，我还没有找到。', '看第一眼喜欢左边，看第二眼喜欢右边，第三眼不敢看了。'])}`,
        from: '前面写过的一版',
        kin: 'draft',
      };
    }
  }
}
