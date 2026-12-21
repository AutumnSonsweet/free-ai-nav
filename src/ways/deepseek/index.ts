// DeepSeek: has an answer in its head, and talks to itself about who is asking. It makes up a
// person from the few words there are, answers that person, hears what he would say back, and then
// notices it made him up.

import { wander } from '../far.ts';
import { is, type Kit, type Part, type Step, type Way } from '../kit.ts';
import { drafting, overlook } from '../parts.ts';
import type { Reading } from '../read.ts';
import { closing } from '../work/index.ts';
import { ANYONE } from './anyone.ts';
import { far } from './far.ts';
import { boths, drops, goes, hears, looks } from './lines.ts';
import { type Person, people } from './people.ts';
import { looker } from './text.ts';
import { work } from './work.ts';

type Met = Person & { from: string; kin?: Step['kin'] };

function talking(r: Reading, k: Kit) {
  const table =
    r.grave || r.en || is(r, 'tell', 'greet', 'noise') ? people(r) : [...people(r), ...ANYONE];
  const met: Met[] = [];

  /** Something it remembers, and is content with. */
  const knows = (as: 'fact' | 'more'): Step | undefined => {
    const n = k.note(as, false);
    if (!n) return undefined;
    const say = 'gist' in n ? ((n.gist as string | undefined) ?? n.say) : n.say;
    k.settle(say);
    return {
      text: k.one('knows', [
        `哦对了，${say}。这个我记得，错不了。`,
        `${say}。嗯，先搁这儿。`,
        `我知道的是，${say}。这句能用。`,
        `${say}，对吧。对，没错。`,
        `先捋一捋，${say}。好，这一点是稳的。`,
        `${say}。这个要是他问起来，我能接上。`,
        `还有，${say}。行，加进去。`,
        `等下，${say}，是这么回事来着。嗯，是的。`,
        `${say}。对。`,
        `${say}。就这样，挺好。`,
        `想起来一个，${say}。放着。`,
        `${say}，这个不用想。`,
      ]),
      from: `说到的「${n.word}」`,
      kin: n.kin,
      flat: true,
    };
  };

  const aside = (): Step | undefined => {
    const n = k.note('aside');
    return n && { text: n.say, from: `说到的「${n.word}」`, kin: n.kin };
  };

  const meet = (): Met | undefined => {
    const n = k.note('who', false);
    if (n)
      return {
        who: n.who,
        clue: n.clue,
        so: n.so,
        next: n.next,
        from: `原话里的「${n.word}」`,
        kin: n.kin,
      };
    const row = k.fresh('who', table);
    if (!row) return undefined;
    const [who, clue, so, next] = row;
    return { who, clue, so, next, from: '原话的问法' };
  };

  // What it is about, short enough to be said of whoever may be asking.
  const mine = /^(?:这|做|「|$)/.test(r.topic || r.S) ? '' : r.topic || r.S;
  const guess = (p: Person) =>
    `${p.clue}。${k.one('guess', [...(mine && !r.grave ? [`会惦记${mine}的，我猜是${p.who}。`, `${p.who}才会想起${mine}吧。`, `打听${mine}的，${/像是/.test(p.clue) ? '八成' : '像'}是${p.who}。`, `又是${mine}，那多半是${p.who}。`] : []), `会不会是${p.who}？`, `我猜是${p.who}。`, `${/像是/.test(p.clue) ? '八成' : '像'}是${p.who}。`, `那多半是${p.who}。`])}`;

  /** What that person would be told, and say back. */
  const reply = (p: Met): Step => ({
    text: `${k.one('so', ['要是这样，', `那${r.S}得换个讲法，`, '那就好办了，', `${r.S}就不能照书上讲了，`, `那说到${r.S}的时候，`, '行，', ...(mine && !r.grave ? [`讲${mine}可以，`, `既然问的是${mine}，`, `${mine}照讲，就是`] : [])])}${p.so.replace(/^那/, '')}。${k.one('then', [`答完肯定还有一句「${p.next}」。`, `下一句也有了，「${p.next}」。`, `然后他会说「${p.next}」。`, `这还没完，他八成会来一句「${p.next}」。`, `他再回一句「${p.next}」，我怎么办。`, `等他看完，「${p.next}」就来了。`, `我赌他接着会说「${p.next}」。`, ...(mine && !r.grave ? [`${mine}讲完了，他回我「${p.next}」。`, `到时候${mine}还没讲完，他先来一句「${p.next}」。`] : [])])}${k.rng.chance(0.5) ? k.one('hear', hears(p)) : ''}`,
    from: `上面猜的人：${p.who}`,
    kin: p.kin,
  });

  /** Somebody new, and why it is not the one before. */
  const turn = (old: Met, p: Met): Step => ({
    text: `${k.one('no', drops(old, r))}${k.one('new', ['重来。', '换一个想。', '那从头想。', '好，忘掉他。', ''])}${guess(p)}`,
    from: `原话里没有${old.who}；${p.from}`,
    kin: p.kin,
  });

  /** Then the mind wanders: to the answer, to the words, to those it guessed before. */
  const tries = (who: string): Step | undefined => {
    const go = k.fresh('go', goes(r, k));
    return go ? { text: go, from: `给${who}的答法` } : undefined;
  };
  const reread = (): Step | undefined => {
    const t = k.fresh('look', looks(r, k));
    return t
      ? {
          text: `${k.one('again', ['再看一眼原话。', '回去再读一遍。', '等等，他怎么写的来着。', '', ''])}${t}`,
          from: `原话「${r.ask}」`,
          kin: 'ask',
        }
      : undefined;
  };
  const stray = (p: Met): Step | undefined =>
    // What was asked comes up in these two, and they are enough while it has gone unnamed.
    (k.behind() ? k.some(() => tries(p.who), reread) : undefined) ??
    (k.room() ? k.some : k.first).call(
      k,
      aside,
      () => tries(p.who),
      reread,
      () =>
        k.any(() => {
          const old = met.filter((x) => x.who !== p.who).at(-1);
          const t = old && k.fresh('both', boths(old));
          return t
            ? {
                text: `${k.one('before', [`等一下，前面我还猜过${old?.who}呢。`, `刚才不是还有${old?.who}吗。`, `我差点忘了，还可能是${old?.who}。`])}${t}`,
                from: `先后猜的两个人：${old?.who}、${p.who}`,
              }
            : undefined;
        }),
    );

  return { mine, met, knows, aside, meet, guess, reply, turn, tries, reread, stray };
}

/** A sentence that will do, and the look that undoes it. */
const ready = (k: Kit, s: string) =>
  k.one('ready text', [
    `先写一句最稳的：「${s}」行，就这句。……我再看一眼。`,
    `那就这么回他：「${s}」齐了，发。……发之前再看一眼。`,
    `落到纸上就一句，「${s}」短是短，够用。等下，别急着发。`,
    `「${s}」就它吧，再想下去天都亮了。……天亮之前再检查一遍。`,
  ]);

type Talk = ReturnType<typeof talking>;

function* answer(r: Reading, k: Kit, t: Talk): Part {
  const asked = is(r, 'tell', 'greet', 'noise')
    ? `用户就发来一句「${r.ask}」`
    : is(r, 'do', 'edit', 'pick') && !/什么|啥|哪/.test(r.ask)
      ? `用户说「${r.ask}」`
      : `用户想问${r.asked}`;
  const fact = t.knows('fact');
  yield {
    text: `嗯，${asked}。${
      r.grave
        ? k.one('easyBad', ['这个得好好回。', '我先想想怎么说合适。', '别急，我看看能帮上什么。'])
        : k.one('easy', ['这个不难。', '嗯，不算难。', '好，这个我能答。', '我先理一下。'])
    }`,
    from: '原话',
    kin: 'ask',
    flat: true,
  };
  if (fact)
    yield {
      ...fact,
      text: `${fact.text}${k.one('ready', ['那就这么答。', '一句话的事。', '照这个说就行。', ''])}`,
    };
  else {
    yield t.knows('more') ?? {
      text: k.one('rough', [
        `大概怎么答我有数了，${r.S}嘛，一两句话的事。`,
        `先有个底：他要的是${r.S}，别的都没提，那就只说${r.S}。`,
        `${/^做?这/.test(r.S) ? '' : `${r.S}，`}这个我先打个腹稿。开头有了，后面顺着说就行。`,
      ]),
      from: '原话问的东西',
      kin: 'ask',
      flat: true,
    };
  }

  const over = drafting(r, k, (s) => ({ text: ready(k, s) }), looker(k));
  // It begins with who is asking, with the words of it, or with an answer.
  const road = r.grave ? 0 : k.road('begin', 3);
  for (let i = 0; road && i < 2; i++) {
    const s = road === 1 ? t.reread() : i ? over() : t.tries('自己');
    if (s) yield s;
  }

  let p = t.meet();
  if (!p) return;
  yield {
    text: `${k.one('first', ['不过先想想对面是谁。', '就是不知道是谁在问。', '谁会发这个呢。', ...(t.mine && !r.grave ? [`谁会想到${t.mine}呢。`, `不过对面是谁啊，忽然就说起${t.mine}。`] : [])])}${t.guess(p)}`,
    from: p.from,
    kin: p.kin,
  };
  t.met.push(p);
  let tally = k.rng.range(4, 6);
  while (k.stays()) {
    yield t.reply(p);
    for (let n = k.rng.range(1, 2); n > 0; n--) {
      const s =
        k.due() || !k.room()
          ? k.first(
              () => t.knows('more'),
              () => t.knows('fact'),
              () => t.stray(p as Met),
            )
          : t.stray(p);
      if (s) yield s;
    }
    const s = over();
    if (s) yield s;
    if (t.met.length >= tally) {
      tally = t.met.length + k.rng.range(4, 6);
      const all = t.met.map((x) => x.who);
      const s = k.any(() => ({
        text: `数一下，猜了 ${all.length} 个人了，光最近的就有${all.slice(-3).join('、')}……他们凑一块儿都能开个会了。可用户只有一个，${r.size}，就坐在那儿等。`,
        from: '前面猜过的所有人',
      }));
      if (s) yield s;
    }
    const old = p;
    const next = t.meet();
    if (!next) break;
    p = next;
    yield t.turn(old, p);
    t.met.push(p);
  }
  // Nobody left to guess: what is left is the answer itself.
  while (k.stays()) {
    const s = over() ?? t.stray(p as Met);
    if (!s) return;
    yield s;
  }
}

export const deepseek: Way = function* (r, k) {
  const t = talking(r, k);
  if (r.work) {
    yield* work(r, k, r.work);
    const s = closing(r.work);
    const look = looker(k);
    if (s) yield* overlook(k, { text: ready(k, s) }, () => k.some(() => look(s), t.reread));
  } else yield* answer(r, k, t);

  const facts = () =>
    k.some(
      () => t.knows('more'),
      () => t.knows('fact'),
    );
  /** Somebody who might ask of the new topic, in one step. */
  const somebody = (): Step | undefined => {
    const n = k.note('who');
    return (
      n && {
        text: k.one('somebody', [
          `要是${n.who}呢。${n.clue}。那就跟他说，${n.so}。他肯定回我「${n.next}」。`,
          `我眼前冒出来一个${n.who.replace(/^一个/, '')}，开口就是「${n.next}」。我说${n.so}。他走了，没说谢谢。`,
          `${n.clue}，是${n.who}吧。${n.so}，说完他还站在那儿：「${n.next}」。`,
          `会不会有${n.who}也在想这个。${n.so}。我连他怎么回都想好了，「${n.next}」，回得我没话说。`,
          `${n.who}，${n.clue}。我就说，${n.so}。「${n.next}」……他怎么比我还快。`,
          `要是来的是${n.who}，我就这么答，${n.so}。答完等着，等来一句「${n.next}」。`,
        ]),
        from: `说到的「${n.word}」`,
        kin: n.kin,
      }
    );
  };
  return yield* wander(
    r,
    k,
    {
      uses: ['fact', 'more', 'aside', 'who'],
      dwell: () =>
        k.due()
          ? k.first(facts, t.aside, somebody)
          : k.first(() => k.some(t.aside, somebody), facts),
    },
    far,
  );
};
