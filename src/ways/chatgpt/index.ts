// ChatGPT: has an answer at once, and looks it over before sending. Each step picks a word of
// its own draft that promises too much and mends it; the mend is what the next step looks at.
import { q } from '../../engine/text.ts';
import type { Voice } from '../far.ts';
import { wander } from '../far.ts';
import { cn, is, type Kit, type Part, type Step, type Way, zi } from '../kit.ts';
import { least, overlook } from '../parts.ts';
import type { Reading, Want } from '../read.ts';
import { DOING } from '../words.ts';
import { closing } from '../work/index.ts';
import { asker, shaper } from './asks.ts';
import { time } from './clock.ts';
import { type Doubt, doubts } from './doubts.ts';
import { starters } from './drafts.ts';
import { edit } from './edit.ts';
import { far } from './far.ts';
import { looker } from './text.ts';
import { voiceOf } from './voice.ts';
import { work } from './work.ts';

const attr = (neg: string) => (neg.endsWith('的') ? neg : `${neg}的`);

/** What it says of a question before it has looked at it. */
function easy(r: Reading): string[] {
  const by: Partial<Record<Want, string[]>> = {
    why: ['问的是原因，给出原因就可以了，应该不用展开。', '这类问题一句话能说完。'],
    what: [
      `只要把${/^[「这]/.test(r.it) ? r.it : `「${r.it}」`}讲明白就行，不长。`,
      '要的是一个解释，一两句话就够。',
    ],
    fact: ['答案是固定的，写出来就可以结束。', '这种问题不用分析，直接写答案。'],
    is: voiceOf(r)?.easy ?? [
      '要的是一个「是」或者「不是」，最多再加半句。',
      '两个答案里选一个，很快。',
    ],
    should: [
      '他要的是一个主意，给一个就行，不用列表格。',
      '二选一，想好了直接说。',
      `「${r.mark}」后面只有一件事，给个方向就够了。`,
    ],
    versus: [`只有${r.a}和${r.b}两个选项，选一个，说一句理由。`],
    pick: ['直接给一个最好，不要反问一串。', '没有限定太多，给出一个就可以结束。'],
    how: ['要的是做法，三步以内说清楚。', '给几个步骤就行，不用讲道理。'],
    tell: r.grave
      ? ['他没有要我做什么，先回一句合适的，再看能帮上什么。']
      : ['这不是问题，回一句合适的话就行。', '他说了一件事，没有问什么，接一句就好。'],
    greet: ['一句话就能回，不用想太久。'],
    do: ['要求很清楚，照做就行。'],
    noise: [`一共 ${r.size}，没有问题，也没有要求，回一句就好。`],
  };
  return by[r.want] ?? [''];
}

function opening(r: Reading, k: Kit): string {
  const said = /^[「“]/.test(r.asked) ? r.asked : q(r.asked);
  const lead = is(r, 'noise', 'greet', 'tell')
    ? `用户发来${said}。`
    : is(r, 'do', 'pick') && !/什么|啥|哪/.test(r.ask)
      ? `用户的要求是${said}。`
      : `用户问${r.asked}。`;
  const long = r.around > 1 ? `前后还有 ${r.around} 句讲的是背景，真正要答的是这一句。` : '';
  return lead + long + k.one('easy', easy(r));
}

/** Short clauses of a long message, other than the one that asks. */
function backs(r: Reading): string[] {
  const xs = r.f.raw
    .split(/[。！？!?，,；;\n]/)
    .map((x) => x.trim())
    .filter(
      (x) => !r.ask.includes(x) && x.length > 3 && x.length <= 16 && !/[「」『』“”"]/.test(x),
    );
  return xs.length ? xs : ['这些情况'];
}

/** The draft, and the steps that write it, add to it and mend it. */
function drafting(r: Reading, k: Kit) {
  const used = new Set<string>();
  const check = k.one('check', ['检查', '核对', '再看', '推敲', '细看']);
  let d = '';
  let prev = '';
  /** Whether what is written so far does say something of what was asked. */
  let real = false;
  const write = (next: string, so: boolean) => {
    prev = d;
    d = next;
    real = so;
  };
  /** How the mended draft is shown: whole when short, by its length when it has grown. */
  const settle = () => {
    const [n, was] = [zi(d), zi(prev)];
    if (n > 36)
      return k.one('long', [
        '补在后面，回答又长了一截。',
        '加上这一句，前面那几句就显得短了。',
        `回答现在有${cn(d.split(/[，；。]/).length)}个短句，一口气念不完了。`,
        '补上了。比刚才长，也比刚才难删。',
      ]);
    if (n < was)
      return k.one('short', [
        `改短成${q(d)}。`,
        `收成${q(d)}，干净一点。`,
        `只留${q(d)}，别的先不要。`,
        `删到只剩${q(d)}。`,
        `现在是${q(d)}，少了一截。`,
      ]);
    return k.one('same', [
      `改成${q(d)}。`,
      `那就写${q(d)}。`,
      `回答变成${q(d)}。`,
      `换成${q(d)}再看。`,
      `改写${q(d)}，意思没有变。`,
      `划掉，写${q(d)}。`,
      `先用${q(d)}顶上。`,
      `再来一版，${q(d)}。`,
    ]);
  };
  const grown = (add: string) =>
    k.one('grow', [
      `补上「${add}」，回答一共 ${zi(d)} 个字。`,
      `后面加一句「${add}」，从 ${zi(prev)} 个字变成 ${zi(d)} 个字。`,
      `加上「${add}」，现在有${cn(d.split(/[，；]/).length)}个短句。`,
      `得写上「${add}」。${zi(d)} 个字了。`,
      `「${add}」，这一句不能少，接在最后。`,
      `把「${add}」放进去，句号往后挪。现在 ${zi(d)} 个字。`,
      `先加「${add}」，读起来像补丁，也确实是补丁。`,
    ]);

  /** A plain true thing, looked up and kept. */
  const found = (): Step | undefined => {
    const n = k.note('more');
    if (!n) return undefined;
    k.settle(n.say);
    const keep = zi(d) < 60;
    if (keep) write(d ? `${d}；${n.say}` : n.say, true);
    return {
      title: k.one('foundTitle', ['核对资料', '查找资料', '补充事实', '查看搜索结果', '确认细节']),
      text: `${n.say}。${
        keep
          ? k.one('keep', [
              '这一条查得到，写进回答。',
              '和前面不冲突，加在后面。',
              `可以用，回答现在 ${zi(d)} 个字。`,
              '来源有好几个，说法一致，加上。',
              '这句不用改，直接放进去。',
            ])
          : k.one('aside', [
              '这一条查得到，先记在旁边。',
              '和前面说的对得上，回答不用改。',
              '来源有好几个，说法一致。',
              '回答已经够长，这句留着备用。',
              '没有疑问，往下看。',
            ])
      }`,
      tools: k.rng.chance(0.4) ? [{ name: '已搜索', arg: n.look ?? n.word }] : undefined,
      from: `说到的「${n.word}」`,
      kin: n.kin,
      flat: true,
    };
  };

  /** Where what is written does not hold. */
  const but = (): Step | undefined => {
    const n = k.note('but', real);
    if (!n) return undefined;
    write(d ? `${d}；${n.add}` : n.add, real || n.kin === 'topic');
    return {
      title: n.title,
      text: n.doubt + (prev ? grown(n.add) : settle()),
      from: `说到的「${n.word}」`,
      kin: n.kin,
    };
  };

  /** One word of the draft that promises too much. */
  const doubt = (): Step | undefined => {
    const open: Doubt[] = doubts(r, k).filter((x) => !used.has(x.on.source) && x.on.test(d));
    const fresh = (prev && d.startsWith(prev) ? d.slice(prev.length) : d) || d;
    const x = open.find((y) => y.on.test(fresh)) ?? open[0];
    if (!x) return undefined;
    used.add(x.on.source);
    const said = x.say();
    const word = d.match(x.on)?.[0];
    write(x.to(d), real);
    return {
      title: x.title.replace(/^检查/, check),
      text: said + settle(),
      tools: x.search ? [{ name: '已搜索', arg: x.search }] : undefined,
      from: `上一版回答里的「${word}」`,
      kin: real ? 'draft' : undefined,
    };
  };

  /** The answer again, from something else that is known. */
  const again = (from = '改到头的上一版'): Step | undefined => {
    const n = k.note('fact', false);
    if (!n) return undefined;
    const was = zi(d);
    used.clear();
    k.settle(n.gist ?? n.say);
    prev = '';
    d = n.say;
    real = true;
    return {
      title: k.one('again', ['换一种写法', '重新组织', '换一个开头', '改写回答', '另起一版']),
      text: was
        ? k.one('againText', [
            `${was} 个字，再往下加就不像回答了。换一种写法，从${q(d)}开始。`,
            `放下这一版，另写${q(d)}，${zi(d)} 个字，干净一些。`,
            `另起一行，写${q(d)}，先不看前面的。`,
            `也可以从这里说起：${q(d)}。前面 ${was} 个字先收起来。`,
            `换成${q(d)}。这句是确定的，短，读起来也顺。`,
          ])
        : `先写${q(d)}，${zi(d)} 个字。`,
      from,
      kin: 'topic',
      flat: true,
    };
  };

  return {
    get d() {
      return d;
    },
    get real() {
      return real;
    },
    write,
    settle,
    found,
    but,
    doubt,
    again,
  };
}

type Draft = ReturnType<typeof drafting>;
type Look = ReturnType<typeof looker>;

/** From the first answer to the point where everything known about it has been put in. */
function* answer(r: Reading, k: Kit, x: Draft, look: Look): Part {
  const [asking, shaping] = [asker(r, k), shaper(r, k)];
  yield {
    title: k.one('open', ['理解问题', '理解需求', '明确问题']),
    text: opening(r, k),
    from: '原话',
    kin: 'ask',
    flat: true,
  };

  // What he tells is answered with what he said; what is known about it comes after.
  const told = is(r, 'tell', 'greet', 'noise');
  const fact = told ? undefined : k.note('fact', false);
  let item = r.want === 'pick' ? k.note('item') : undefined;
  const known = fact || item || told ? undefined : k.note('more');
  const first =
    fact?.say ?? (item ? `${item.name}，${item.say}` : (known?.say ?? k.one('start', starters(r))));
  if (fact) k.settle(fact.gist ?? fact.say);
  x.write(first, Boolean(fact ?? item ?? known) || is(r, 'tell', 'greet', 'noise', 'do'));
  yield {
    title: k.one('draft', ['拟定回答', '写出回答', '准备回答']),
    text: k.one('ready', [
      `写成${q(first)}，${zi(first)} 个字，意思完整，可以发了。`,
      `先给${q(first)}。问的答了，没问的没有提，正好。`,
      `${q(first)}，这一句够用，发之前照例检查一遍。`,
      `直接写${q(first)}。${zi(first)} 个字里没有要解释的词。`,
      `先写${q(first)}。读了一遍，通顺，没有生词，准备发送。`,
      `回答是${q(first)}。一共 ${zi(first)} 个字，一眼能看完，应该不用再改。`,
    ]),
    from: fact ? `原话里的「${fact.word}」` : '原话要的东西',
    kin: x.real ? 'draft' : 'any',
    flat: true,
  };

  // It begins with an answer, with the words of the message, or with the shape the answer is to have.
  const ask = () => asking(r.ask);
  const shape = () => (r.mood === 'bad' ? undefined : shaping(r.ask));
  const road = k.road('begin', 3);
  for (let i = 0; road && i < 2; i++) {
    const s = road === 1 ? ask() : (shape() ?? ask());
    if (s) yield s;
  }

  /** Looks at the thing recommended, and puts another in its place. */
  const other = (): Step | undefined => {
    const old = item;
    if (!old?.flaw) return undefined;
    item = k.note('item');
    const now = item ? `${item.name}，${item.say}` : undefined;
    if (now) x.write(now, true);
    return {
      title: `核对「${old.name.replace(/[《》「」]/g, '')}」`,
      text: `${old.flaw}。${
        now
          ? k.one('swap', [
              `换成${q(now)}。`,
              `把这一条撤下来，推荐${q(now)}。`,
              `再想一个，${q(now)}。`,
              `那就${q(now)}。`,
              `前面的不算，从这里重新开始：${q(now)}。`,
              `先换一个，写${q(now)}。`,
              `把它划掉，改写${q(now)}。`,
              `不推荐这个了，现在是${q(now)}。`,
            ])
          : k.one('kept', [
              '没有更合适的可以换，先留着它，把这句话也写上。',
              '别的我也想过了，各有各的不合适，先不换。',
              '推荐还是它，缺点也一起告诉他，他自己掂量。',
            ])
      }`,
      from: `上一版回答里的「${old.name}」`,
      kin: 'draft',
    };
  };

  const { claim, subj, neg } = r;
  const odd = k.rng.range(2, 4);
  for (let turn = 1; k.stays(); turn++) {
    if (turn === odd && neg && is(r, 'why', 'is')) {
      yield* premise(r, k, x, claim, subj, neg);
      continue;
    }
    if (turn === odd + 1) {
      const cond = r.conds.find((c) => !x.d.includes(c));
      if (cond) {
        x.write(`${x.d}（${cond}）`, x.real);
        yield {
          title: '核对条件',
          text: `用户写了「${cond}」，回答里一个字都没有提。去掉这个条件也能这么答，说明我没有用上它。先放进括号里：${q(x.d)}。`,
          from: `原话里的「${cond}」`,
        };
        continue;
      }
      if (r.around > 1) {
        yield {
          title: '回看背景',
          text: `用户在这一句前后还写了 ${r.around} 句，提到了「${k.one('back', backs(r))}」。${q(x.d)}里没有用上，看着像没有读完就回了。`,
          from: '长消息里的其他句子',
          kin: 'ask',
        };
        continue;
      }
    }
    const s = k.due()
      ? k.first(x.found, x.again, other, x.but, () => k.some(x.doubt, () => look(x.d), ask))
      : k.first(
          () => (turn % 3 === 1 ? k.some(ask, shape, () => look(x.d)) : undefined),
          other,
          () => k.some(x.but, x.doubt),
          () => (k.rng.chance(0.5) ? k.any(() => time(r, k, x.d)) : undefined),
          x.again,
          x.found,
          () => k.any(() => time(r, k, x.d)),
          () => k.some(() => look(x.d), ask, shape),
        );
    if (!s) return;
    yield s;
  }
}

/** Whether what the question takes for granted is so. */
function* premise(r: Reading, k: Kit, x: Draft, claim: string, subj: string, neg: string): Part {
  const S = subj.replace(/[里上中]$/, '').replace(/^人(?=.{2})/, '');
  const he = /^[他她它我]/.test(S);
  // Of 喝凉水 it is the people who do it that can be found, not the act.
  const does = DOING.test(S);
  const rare = he ? neg : does ? `${S}${attr(neg)}人` : attr(neg) + S;
  yield {
    title: '核对前提',
    text: `${k.one('odd0', ['回头看问题本身。', '一直没有看过问题对不对。', '前面都在看回答，没有看问题。'])}用户${r.want === 'why' ? `已经认定${claim}` : `问的是${claim}`}，我也没有核对。只要找得到${he ? `${S}${neg}的时候` : rare}，${k.one('odd1', ['前面写的就要打折扣', '这几版就都站不住', '原因就不用找了'])}。`,
    tools: [{ name: '已搜索', arg: rare }],
    from: `原话里的「${claim}」`,
    kin: 'ask',
  };
  x.write(
    `${he ? '多数时候' : `多数${does ? '人' : S}`}是这样，${x.d.replace(`${claim}，`, '')}`,
    x.real,
  );
  yield {
    title: '查看搜索结果',
    text:
      k.one('odd', [
        `有几条标题里真的写着「${neg}」。点开之前不知道说的是不是同一回事，不过有就是有。`,
        `结果比我想的多。排第一的那条，问的人和用户正好相反，他问的是为什么${neg}。`,
        `找到一条，是六年前有人提的问题，下面没有人回答。没有人回答，不等于没有${rare}。`,
      ]) + x.settle(),
    from: `搜到的「${rare}」`,
    kin: 'ask',
  };
}

/** The sentence the work comes down to, ready to go. */
const sent = (k: Kit, t: string) => ({
  title: k.one('sent', ['写出回答', '整理回答', '准备发送']),
  text: k.one('sent text', [
    `给用户的回答写成「${t}」可以发了。`,
    `附一句说明：「${t}」连同结果一起发。`,
    `最后写上「${t}」结果在前，说明在后，齐了。`,
  ]),
});

export const chatgpt: Way = function* (r, k) {
  const x = drafting(r, k);
  const look = looker(k);
  const asking = asker(r, k);
  const ask = () => asking(r.ask);
  const shaping = shaper(r, k);
  if (r.work || r.want === 'edit') {
    yield* r.work ? work(r, k, r.work) : edit(r);
    const t = r.work ? closing(r.work) : (k.note('fact', false)?.say ?? least(r));
    if (t)
      yield* overlook(k, sent(k, t), () =>
        k.first(
          () =>
            k.some(
              () => look(t),
              ask,
              () => shaping(r.ask),
            ),
          () => k.any(() => time(r, k, t)),
        ),
      );
  } else yield* answer(r, k, x, look);
  const voice: Voice = {
    uses: ['fact', 'more', 'but'],
    dwell: () => {
      const facts = () => k.some(x.found, () => x.again('换了话题'));
      return k.due() ? k.first(facts, x.but) : k.first(x.but, facts);
    },
  };
  return yield* wander(r, k, voice, far);
};
