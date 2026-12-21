// Claude: the answer is not hard, how to put it is. It settles what to say, then tries one first
// sentence after another; each is a little too much or too little, and the next leans the other way.
import { q } from '../../engine/text.ts';
import { wander } from '../far.ts';
import { cn, type Kit, type Part, type Step, type Way, zi } from '../kit.ts';
import { least, overlook } from '../parts.ts';
import type { Reading } from '../read.ts';
import { closing } from '../work/index.ts';
import { asker } from './asks.ts';
import { concerns, grasp } from './concerns.ts';
import { far } from './far.ts';
import { looker } from './text.ts';
import { type Try, tries } from './tries.ts';
import { work } from './work.ts';

/** What can be wrong with a first sentence that simply says it. */
const PLAIN: ((s: string) => string)[] = [
  (s) =>
    `一共 ${zi(s)} 个字，没有一个多余。没有多余的字，读起来像瓶子背面的说明，我想再添一点人说话的样子。`,
  () => '第一句就把答案说完了，后面的话会显得都是多余的。可我后面还有两句，我舍不得。',
  () => '意思是准的，只是太干净了。他读完会点头，然后发现没有什么可以接着问，谈话就结束了。',
  (s) =>
    `读出来是顺的，${zi(s) > 16 ? '中间要换一口气' : '一口气就能念完'}。我担心的是它太像背下来的，而他问的时候是在跟我说话。`,
  () => '他要的大概就是这一句。我看了它一会儿，想在前面放两三个字，让它别来得那么突然。',
  () =>
    '没有一个生词，他第一遍就能看懂。看得太快，他会以为我没有花时间，这不要紧，我只是有点在意。',
  () => '很清楚。清楚的话容易显得冷，我想试试同样的意思，换一个暖一点的说法。',
];

function writing(r: Reading, k: Kit) {
  const item =
    r.want === 'pick'
      ? (k.note('item')?.name.replace(/^[一几][条束副个本只张部]/, '') ??
        (/^(?:去处|地方|名字|礼物|.的)$/.test(r.it) ? '这个' : `这种${r.it}`))
      : '';
  const lines = tries(r, item);
  const left = concerns(r, k).filter((s) => !r.grave || !/玩笑/.test(s.title ?? ''));
  const near = (s: Step) => k.kinOf(s.text + s.title) !== 'any';
  /** What has been settled on the way, to be looked back on. */
  const kept: string[] = [];
  let last: Try | undefined;
  let count = 0;
  let shortest = '';

  /** Something true, and nothing wrong with it. */
  const sure = (): Step | undefined => {
    const n = k.note('more');
    if (!n) return undefined;
    k.settle(n.say);
    return {
      title: k.one('sureTitle', ['写下要点', '核对事实', '补一句确定的', '整理要点', '确认这一句']),
      text: `${n.say}。${k.one('sure', [
        '这一句可以直接写。',
        '照实说就好。',
        '放在第二段。',
        '和前面接得上，留着。',
        '平平的一句，正好让他歇一下。',
        '我核对过，没有问题。',
        '先写在这里，等前面的句子来找它。',
        '短，也准。',
        '他不问，我也想让他知道。',
        '这一句不用改。',
        '我把它放在最不显眼的地方。',
        '',
        '',
      ])}`,
      from: `说到的「${n.word}」`,
      kin: n.kin,
      flat: true,
    };
  };

  /** The answer itself, as a first sentence. */
  const plainly = (): Step | undefined => {
    const n = k.note('fact', false);
    if (!n) return undefined;
    const say = n.gist ?? n.say;
    k.settle(say);
    last = [1, say, ''];
    count++;
    return {
      title: k.one('plainTitle', ['直接说出来', '试着只说事实', '写一版最直接的', '先不加修饰']),
      text: `${k.one('plainLead', [`那就直接写${q(say)}。`, `有一版最省事：${q(say)}。`, `第一句改成${q(say)}。`, `先照事实写${q(say)}。`])}${k.one('plain', PLAIN)(say)}`,
      from: `说到的「${n.word}」`,
      kin: n.kin,
    };
  };

  /** One more go at the first sentence, leaning away from the last; `named`, only one that names it. */
  const go = (free = false, named = false): Step | undefined => {
    const want = last ? -last[0] : k.rng.chance(0.5) ? 1 : -1;
    const mine = (x: Try) => k.kinOf(x[1]) !== 'any' || k.kinOf(x[2]) !== 'any';
    const pool = lines.filter((x) => x[0] === want);
    const now =
      k.fresh(`own${want}`, pool.filter(mine)) ??
      (!named && (free || k.room() || !k.packs.length)
        ? k.fresh(
            `any${want}`,
            pool.filter((x) => !mine(x)),
          )
        : undefined);
    if (!now) return undefined;
    count++;
    if (!shortest || zi(now[1]) < zi(shortest)) shortest = now[1];
    const was = last && zi(last[1]) > 18 ? '上一句' : last && q(last[1]);
    const lead = !last
      ? k.one('first', [
          `第一句暂定${q(now[1])}。`,
          `我先写下${q(now[1])}，看看怎么样。`,
          `开头现在是${q(now[1])}。`,
          `先试试${q(now[1])}。`,
        ])
      : last[0] > 0
        ? k.one('soft', [
            `${was}说得太满，换一句轻的：${q(now[1])}。`,
            `上一句有点重，退一步，写成${q(now[1])}。`,
            `把${was}收回来，换成${q(now[1])}。`,
            `再轻一点：${q(now[1])}。`,
            `我不想这么肯定，改成${q(now[1])}。`,
          ])
        : k.one('firm', [
            `${was}太轻了，换一句实在的：${q(now[1])}。`,
            `上一句太飘，写得明确一点：${q(now[1])}。`,
            `不能停在${was}，改成${q(now[1])}。`,
            `退得太多了，往回走一步：${q(now[1])}。`,
            `这样等于没有表态，换成${q(now[1])}。`,
          ]);
    last = now;
    return {
      title: k.one('title', ['组织回复', '斟酌第一句', '检查语气', '重写开头', '再试一次']),
      text: lead + now[2],
      from: count > 1 ? '上一句开头的毛病' : '前面定下的写法',
      kin: mine(now) ? 'ask' : 'any',
    };
  };

  /** Something to settle about saying just this. */
  const own = (): Step | undefined => {
    const s = k.fresh('matter own', left.filter(near));
    return s && { ...s, kin: 'ask' };
  };

  /** Something to settle about the form. */
  const matter = (): Step | undefined =>
    (k.behind() || k.rng.chance(0.6) ? own() : undefined) ??
    k.any(() =>
      k.fresh(
        'matter',
        left.filter((x) => !near(x)),
      ),
    );

  /** All the first sentences so far, side by side. */
  const back = (): Step | undefined => {
    if (count < 3 || !shortest) return undefined;
    const text = k.fresh('look', [
      `开头已经试了${cn(count)}句，正文还没有写。最短的是${q(shortest)}，现在看反而顺眼。可能它没有变好，是我看别的看多了。`,
      `${kept.length ? `前面定下来的有${kept.slice(-2).join('，')}。` : ''}${cn(count)}句开头放在一起读，像${cn(count)}个人同时在说话。我只需要其中一个，又觉得每个人都有一点道理。`,
      `我把${cn(count)}句开头都删掉，直接从正文写起。读了一遍，像是他推门进来，我已经说到一半了。`,
      `${cn(count)}句里面，我最喜欢${q(shortest)}，可我说不出理由。说不出理由的喜欢，不应该交给他来承担。`,
    ]);
    return text
      ? { title: '回看前面的草稿', text, from: `前面试过的${cn(count)}句`, kin: 'draft' }
      : undefined;
  };

  return {
    sure,
    plainly,
    go,
    own,
    matter,
    back,
    knows: () => knows(k, kept),
    first: () => last?.[1] || k.held() || least(r),
  };
}

/** A thought about the subject itself: a name, a belief, a comparison, or how a word would sound. */
function knows(k: Kit, kept: string[]): Step | undefined {
  const order = k.road('known', 2)
    ? (['term', 'image', 'tone', 'myth'] as const)
    : (['tone', 'myth', 'term', 'image'] as const);
  for (const as of order) {
    const n = k.note(as);
    if (!n) continue;
    const step = (title: string, text: string): Step => ({
      title,
      text,
      from: `说到的「${n.word}」`,
      kin: n.kin,
    });
    switch (n.as) {
      case 'term':
        kept.push(`「${n.term}」放进括号`);
        return step(
          '决定讲到多深',
          k.one('term', [
            `这里有一个现成的词，「${n.term}」，意思是${n.plain}。写出来，想深究的人有词可查；不写，读起来更像在聊天。`,
            `${n.plain}，书上叫「${n.term}」。我犹豫要不要把这个名字给他。给了，他多认识一个词；不给，他之后查到，会奇怪我为什么没有提。`,
            `我写下「${n.term}」，又补了一句，${n.plain}。补的这句比词好懂，那这个词是写给谁看的，我想了一下。`,
            `「${n.term}」这个词我很喜欢，它说的是${n.plain}。喜欢不能算理由，我先用铅笔写上。`,
            `${n.plain}。知道「${n.term}」的人会觉得我绕，不知道的人会觉得刚好。我不知道他是哪一种。`,
            `「${n.term}」，就是${n.plain}。这个词可以放进括号里，只是括号里的字一般最先被看到。`,
            `我差点直接写了「${n.term}」。${n.plain}，多说这半句，他就不用再查一次。可是说了意思，名字又像是多出来的。`,
          ]),
        );
      case 'image':
        kept.push('比喻先不用');
        return step(
          '检查比喻',
          k.one('image', [
            `我想到一个比喻：${n.image}。它好懂，但会让人以为${n.wrong}。用它就得说明哪里不准确，说明比比喻还长，那还不如不用。`,
            `可以打个比方，${n.image}。读第二遍的时候我开始担心，万一有人真的以为${n.wrong}，那就是我教错的。`,
            `${n.image}。这样说他一下就懂了，也一下就懂错了，因为${n.wrong}这一点并不成立。我先把它放在旁边。`,
            `「${n.image}」，写出来我自己先笑了一下。然后想到，笑完以后他记住的可能是${n.wrong}。`,
          ]),
        );
      case 'myth':
        kept.push('误解只提半句');
        return step(
          '考虑常见的误解',
          k.one('myth', [
            `很多人以为${n.myth}，其实${n.truth}。用户没有这么说。提一句能帮到信的人，可没听过的人，会先记住那个错的说法。`,
            `有一种说法是「${n.myth}」，流传很广。${n.truth}，这一点我有把握。只是他没有提，我主动纠正，像是认定他也信。`,
            `「${n.myth}」，我猜他也听过。准确的说法是${n.truth}。怎么说才不像在指出谁错了，我写了两个版本，两个都像。`,
            `${n.truth}。和它相反的那个说法更有名：${n.myth}。我想只写对的这句，又怕他拿错的那句来问我。`,
          ]),
        );
      default:
        return step(
          k.one('tone', ['检查措辞', '考虑他会怎么读', '想象他读到这里', '斟酌分寸', '再读一遍']),
          n.say,
        );
    }
  }
  return undefined;
}

type Writing = ReturnType<typeof writing>;

function* answer(r: Reading, k: Kit, w: Writing): Part {
  yield {
    title: k.one('open', ['理解用户想要什么', '理解这个请求', '先想他要什么', '读一遍原话']),
    text: k.one('grasp', grasp(r)),
    from: '原话',
    kin: 'ask',
    flat: true,
  };
  const n = k.note('fact', false);
  if (n) {
    const say = n.gist ?? n.say;
    k.settle(say);
    yield {
      title: k.one('settle', ['定下要说的内容', '先想清楚答案', '写下要点', '确认答案']),
      text: `${k.one('settleLead', ['要说的其实就是一句：', '答案我先记在这里：', '内容是清楚的，', '先把事情本身写下来：'])}${say}。${k.one('settleEnd', ['接下来只要想怎么开口，应该很快。', '剩下的是措辞，不会太久。', '有了它，其他的都好说。', '我再顺一遍语气就可以给他。'])}`,
      from: `原话里的「${n.word}」`,
      kin: 'topic',
      flat: true,
    };
  } else {
    const s = w.sure() ?? w.go(true);
    if (s) yield { ...s, flat: true };
  }
  // It begins with what to say, with the words he used, or with how it is all to look.
  const asking = asker(r, k);
  const ask = () => asking(r.ask);
  const road = k.road('begin', 3);
  for (let i = 0; road && i < 2; i++) {
    const s = road === 1 ? ask() : (w.matter() ?? ask());
    if (s) yield s;
  }
  const look = looker(k);
  const over = () => look(w.first());
  // Without a topic, what there is to settle about the saying of it comes up as often as the rest.
  const others = k.packs.length ? [ask] : [w.matter, ask];
  for (let turn = 1; k.stays(); turn++) {
    const s =
      k.behind() && turn % 2 === 0
        ? k.first(w.knows, () => w.go(false, true), w.own, ask)
        : turn % 2 === 0
          ? k.first(() => k.some(over, ask), w.sure, w.knows, w.matter, w.go)
          : k.due()
            ? k.first(w.sure, w.plainly, w.knows, w.go, w.matter, over)
            : turn % 5 === 0
              ? k.first(w.back, w.knows, w.go, w.matter, over)
              : k.first(
                  () => k.some(w.knows, () => w.go(), ...others),
                  w.matter,
                  w.plainly,
                  w.sure,
                  over,
                );
    if (!s) return;
    yield s;
  }
}

export const claude: Way = function* (r, k) {
  k.aim = 0.6;
  const w = writing(r, k);
  if (r.work) {
    yield* work(r, k, r.work);
    const t = closing(r.work);
    const look = looker(k);
    const asking = asker(r, k);
    if (t)
      yield* overlook(
        k,
        {
          title: k.one('sent', ['写下要告诉他的话', '想想怎么交给他', '准备一句说明']),
          text: k.one('sent text', [
            `我打算这样告诉他：「${t}」读着是清楚的，可以给他了。`,
            `东西做好了，还差一句话：「${t}」我想让他不用问第二遍。`,
            `交给他的时候，我会说「${t}」说完我就不再多说了。`,
          ]),
        },
        () =>
          k.some(
            () => look(t),
            () => asking(r.ask),
            w.matter,
          ),
      );
  } else yield* answer(r, k, w);
  return yield* wander(
    r,
    k,
    {
      uses: ['fact', 'more', 'tone', 'term', 'myth', 'image'],
      dwell: () =>
        k.due() ? k.first(w.sure, w.plainly, w.knows) : k.first(w.knows, w.plainly, w.sure),
    },
    far,
  );
};
