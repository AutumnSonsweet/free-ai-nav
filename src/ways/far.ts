// What happens once the question itself has been thought through: a word of one step leads to the
// next, one thing at a time. Every so often what it stood on is found not to hold, and it starts
// over. The longer it has been going, the less what it says has to do with anything.
import type { Pack, Use } from '../topics/note.ts';
import type { Kit, Step, Tool } from './kit.ts';
import type { Reading } from './read.ts';

/** A line and its heading; what stands in braces is put in where it is said. */
type Line = readonly [
  title: string,
  text: string,
  ...tools: (readonly [string, string, ...string[]])[],
];

/** What one way says between topics, from the first minutes to the second hour. */
export interface Far {
  /** Takes up a word, {w}, of the step before. */
  hop: readonly (readonly Line[])[];
  /** Goes back to something said earlier, {say}, for a word in it. */
  back: readonly Line[];
  /** Two steps: what does not hold, and where that leaves it. */
  over: readonly (readonly (readonly [Line, Line])[])[];
  /** Beside the point. */
  odd: readonly (readonly Line[])[];
}

/** What a way makes of the notes of a topic. */
export interface Voice {
  uses: readonly Use[];
  dwell: () => Step | undefined;
}

/** From when on it counts as how far gone, in minutes. */
const LEVELS = [0, 10, 25, 60];
/** Seconds from one turning over to the next; twice that when the message is about something bad. */
const OVER = 300;

export function* wander(r: Reading, k: Kit, v: Voice, far: Far): Generator<Step, never> {
  const been = new Set<Pack>(k.packs);
  /** The word it went by last. */
  let here = '';
  const every = r.grave ? OVER * 2 : OVER;
  let over = every * Math.max(1, Math.ceil(k.secs() / every)) + k.rng.range(-20, 25);
  // Of something bad it does not make light, however long it goes on.
  const level = () =>
    Math.min(LEVELS.filter((m) => k.secs() / 60 >= m).length - 1, r.grave ? 1 : 3);
  const about = () =>
    r.grave
      ? '这件事'
      : /算式|道谢|打招呼|告别|自我介绍/.test(r.S) || r.S.length > 14
        ? '用户的问题'
        : r.S;

  // Worked out once: the message may be very long.
  const ask =
    r.ask.length > 28 ? `${Array.from(r.ask.slice(0, 44)).slice(0, 22).join('')}……` : r.ask;
  const put = (l: Line, more: Record<string, string | number>, from: string): Step => {
    const all: Record<string, string | number> = {
      S: about(),
      here: here ? `「${here}」` : about(),
      ask,
      size: r.size,
      n: k.log.length + 1,
      min: Math.max(1, Math.round(k.secs() / 60)),
      secs: k.secs(),
      hm: k.hm(),
      tops: been.size,
      ...more,
    };
    const say = (s: string) => s.replace(/\{(\w+)\}/g, (_, w: string) => String(all[w] ?? ''));
    const tools = l.slice(2) as (readonly [string, string, ...string[]])[];
    return {
      title: l[0] ? say(l[0]) : undefined,
      text: say(l[1]),
      tools: tools.length
        ? tools.map(([name, arg, ...out]): Tool => ({ name, arg: say(arg), out: out.map(say) }))
        : undefined,
      from,
      kin: 'topic',
    };
  };
  /** A line for how far gone it is, or one from before that has not been used. */
  const line = <T>(key: string, by: readonly (readonly T[])[]): T => {
    const at = Math.min(level(), by.length - 1);
    const pools = [...by.keys()].sort((x, y) => Number(x > at) - Number(y > at) || y - x);
    for (const i of pools.filter((x) => x <= at)) {
      const l = k.fresh(`${key}${i}`, by[i] as readonly T[]);
      if (l) return l;
    }
    // All of them used once: round again through everything, so that none comes back soon.
    return k.one(key, by.slice(0, at + 1).flat());
  };

  /** The message and everything said so far, newest first; a word may lead on from any of them. */
  const heard = [r.zh || r.ask, ...k.spoken()];
  /** Those that lead nowhere; nor will they until everything may be said again. */
  const spent = new Set<string>();
  let first = true;
  /** A topic and the word of `said` that leads to it. */
  const from = (said: string): [string, Pack] | undefined => {
    const open = k.ways(v.uses, said);
    // It would rather go somewhere it has not been.
    const fresh = open.filter(([, p]) => !been.has(p));
    return open.length
      ? ([...k.rng.pick(fresh.length ? fresh : open)] as [string, Pack])
      : undefined;
  };

  for (;;) {
    const at = heard.findIndex((said) => {
      if (spent.has(said)) return false;
      const leads = from(said) !== undefined;
      if (!leads) spent.add(said);
      return leads;
    });
    const said = heard[at] ?? '';
    const found = from(said);
    if (!found) {
      // Nothing is left to be said of anything it said: all of it may come again.
      k.renew();
      spent.clear();
      heard.push(ADRIFT);
      continue;
    }
    const [word, to] = found;
    yield at && said !== ADRIFT
      ? put(k.one('back', far.back), { w: word, say: clause(said, word) }, `前面说到的「${word}」`)
      : put(
          line(
            'hop',
            first || said === ADRIFT
              ? [far.hop[0]?.filter(([, s]) => !/上一|刚|只出现/.test(s)) ?? []]
              : far.hop,
          ),
          { w: word },
          `说到了「${word}」`,
        );
    first = false;
    k.visit(to, word);
    here = word;
    been.add(to);
    if (been.size > k.topics.packs.length / 2) been.clear();
    for (let n = k.rng.range(3, 6); n > 0; n--) {
      const s = v.dwell();
      if (!s) break;
      yield s;
      heard.unshift(s.text);
      if (k.secs() >= over) {
        // Turn over something it was sure of, and everything since.
        over += every + k.rng.range(-25, 25);
        const old = k.settled.length ? k.rng.pick(k.settled.slice(0, -1).slice(-30)) : undefined;
        if (old) {
          const at = { at: old.at, say: old.say, since: k.log.length - old.at };
          const [a, b] = line('over', far.over);
          yield put(a, at, `第 ${old.at} 步`);
          yield put(b, at, `推翻了第 ${old.at} 步`);
        }
      } else if (k.rng.chance([0.12, 0.2, 0.3, 0.42][level()] as number))
        yield put(line('odd', far.odd), {}, '想到这里的一步一步');
    }
  }
}

/** Where it goes on from when nothing said so far leads anywhere. Nobody said this. */
const ADRIFT = '手机的屏幕亮着，时间是晚上';

/** The part of a text that has the word, without what stands around it. */
const clause = (said: string, word: string) =>
  said
    .split(/[，。；：？！、「」『』\n]/)
    .find((x) => x.includes(word))
    ?.trim() || word;
