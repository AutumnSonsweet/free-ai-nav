// Thinks about a message the way one product does. Nothing is asked of any server: the same message
// and seed always give the same steps.
import { fnv1a } from '../engine/random.ts';
import type { Topics } from '../topics/note.ts';
import { verbatim } from './gate.ts';
import { DOUBLED, Kit, type Step, tidyText, type Way } from './kit.ts';
import { read } from './read.ts';
import { clashes } from './settled.ts';

export interface Thinking {
  way: Way;
  /** What it knows. */
  topics: Topics;
  /** The place of this way among the others: each begins with facts of its own. */
  turn: number;
  seed: number;
  /** Read each time a step needs to know what time it is. */
  clock: () => Date;
  /**
   * What this way has said of earlier messages, by number: the rest is said first, and what is said
   * now is added to the list.
   */
  kept?: number[];
}

/** 这件事, outside any marks: where what he wrote can stand before it. */
const OF_IT =
  /(?<=^[^「」]*(?:「[^「」]*」[^「」]*)*)(?<=^|[^\p{Script=Han}]|[的把将是了在说])(?:这件事|这个问题|这个题目|这句话)(?!本身|里)/u;
/** His words, as long as a thought can hold them. */
const quotes = (ask: string): string => verbatim(ask, 14);

/** The steps one after another. The same message, seed, times and list give the same steps. */
export function* think(
  text: string,
  { way, topics, turn, seed, clock, kept = [] }: Thinking,
): Generator<Step, never> {
  const r = read(text, clock());
  const k = new Kit(r, seed ^ fnv1a(text), clock, topics, turn, kept);
  // 做这件事 stands for what could not be cut out of the message. In marks it would be his words,
  // and he never wrote it: what he did write goes there.
  const his = r.act === '做这件事' ? verbatim(r.ask, 12) : '';
  const told = (s: string) => tidyText(his ? s.replaceAll('「做这件事」', () => his) : s);
  // Where it is not sure what it is about, the thoughts say so in his own words, once. Of a
  // translation they quote what is to be translated.
  let owed = !r.topic && !r.grave && !/^(?:greet|noise|calc|edit)$/.test(r.want) && quotes(r.ask);
  const quoted = (s: string) => {
    if (!owed) return s;
    const his = owed.slice(1, 7);
    const said = s.includes(his)
      ? s
      : OF_IT.test(s)
        ? s.replace(OF_IT, (m) => `${owed}${m}`)
        : k.log.length
          ? `原话是${owed}。${s}`
          : s;
    if (said.includes(his)) owed = '';
    return said;
  };
  for (const steps = way(r, k); ; ) {
    const { value: s } = steps.next();
    // What no other words were found for is left out, rather than say what is not so.
    const all = [s.text, ...(s.tools ?? []).map((x) => x.arg ?? '')].join('\n');
    if (clashes(all, r.f.raw)) continue;
    yield {
      ...s,
      text: quoted(told(s.text)),
      kin: k.saw(s),
      title: s.title && told(s.title),
      tools: s.tools?.map((x) => ({ ...x, arg: x.arg?.replace(DOUBLED, '「$1」') })),
    };
  }
}
