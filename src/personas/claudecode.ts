// Claude Code: a short line, then the tool it calls and what that gives. After a compaction only
// a summary is left.
import { saidOf, startModel } from '../data/models.ts';
import type { Pace } from '../engine/pace.ts';
import type { StepBeat } from '../engine/run.ts';
import { clip } from '../engine/text.ts';
import type { Tool } from '../ways/kit.ts';
import { type BaseRender, glitch, join, type Persona, tidy, Words } from './common.ts';

type TermLine =
  | { k: 'say'; text: string }
  | { k: 'tool'; name: string; arg: string; denied?: boolean }
  | { k: 'out'; text: string }
  /** What an edit changed: what it says of it, then lines that begin with + or -. */
  | { k: 'diff'; text: string; rows: string[] }
  | { k: 'todos'; items: string[] }
  | { k: 'rule'; text: string }
  | { k: 'draft'; text: string };

export interface ClaudeCodeRender extends BaseRender {
  lines: TermLine[];
  /** The spinner's verb. */
  verb: string;
  tokens?: number;
}

interface Store {
  tokens: number;
  words: Words;
}

/** How much longer it waits and pauses at each effort than at medium, the usual one. */
const EFFORT: Record<string, number> = { low: 0.6, medium: 1, high: 1.3, xhigh: 1.6, max: 2 };
const times = ([from, to]: Pace['wait'], by: number): Pace['wait'] => [from * by, to * by];

/** The prompt /init sends. */
const INIT = '分析这个代码库，写一份 CLAUDE.md';

const VERBS = [
  'Pondering',
  'Noodling',
  'Cogitating',
  'Percolating',
  'Ruminating',
  'Mulling',
  'Deliberating',
  'Marinating',
  'Simmering',
  'Finagling',
  'Flibbertigibbeting',
  'Reticulating',
  'Combobulating',
  'Moseying',
  'Puttering',
  'Schlepping',
  'Wibbling',
  'Germinating',
  'Incubating',
  'Churning',
  'Conjuring',
  'Ideating',
  'Musing',
  'Puzzling',
  'Stewing',
  'Unfurling',
  'Cerebrating',
  'Contemplating',
  'Philosophising',
  'Wrangling',
];

/** What it says for itself: what it weighs, and nothing of how well it does so. */
const SAYS: ((b: StepBeat) => string)[] = [
  (b) => join`${b.why}。${b.find}，但${b.but}。`,
  (b) => join`${b.o}：${b.find}。不过${b.but}。`,
  (b) => join`${b.find}。${b.but}。`,
];

/** A call and what it gave, as the lines of the terminal. */
function called({ name, arg = '', out = [] }: Tool, denied?: boolean): TermLine[] {
  if (name === 'Update Todos') return [{ k: 'todos', items: out.map((l) => l.replace(/^☐ /, '')) }];
  const tool: TermLine = { k: 'tool', name, arg, ...(denied && { denied }) };
  const [text = '', ...rows] = out;
  if (denied || !out.length) return [tool];
  if (/^(?:Update|Write)$/.test(name) && rows.length) return [tool, { k: 'diff', text, rows }];
  return [tool, { k: 'out', text: out.join('\n') }];
}

export const claudecode: Persona<ClaudeCodeRender, Store> = {
  id: 'claudecode',
  name: 'Claude Code',
  model: saidOf(startModel('claudecode')),
  effort: 'medium',
  placeholder: '',
  footer: '',
  engine: { context: 200_000, rate: 55 },
  // A terminal gets its words a line or so at a time; the spinner turns from the start.
  pace: {
    wait: [0.3, 0.6],
    lead: [0.5, 1],
    lag: [0, 0.05],
    speed: 300,
    chunk: 40,
    think: 0.045,
    gap: [3, 4],
    stall: { chance: 0.04, by: [0.5, 1.5] },
    react: [0.4, 1.2],
  },
  paceAt(effort) {
    const by = EFFORT[effort ?? ''] ?? 1;
    const { wait, lead, gap } = this.pace;
    return { ...this.pace, wait: times(wait, by), lead: times(lead, by), gap: times(gap, by) };
  },
  expand: (text) => (text.trim() === '/init' ? INIT : text),
  init: (seed) => ({ tokens: 1200, words: new Words(seed) }),
  render(b, s) {
    const lines: TermLine[] = [];
    const say = (text: string) => text && lines.push({ k: 'say', text: tidy(text) });
    const verb = VERBS[(b.i * 13 + 5) % VERBS.length] as string;
    s.tokens += 300 + ((b.i * 977) % 900);
    if (b.type === 'compact' && !b.sober) {
      lines.push({ k: 'rule', text: 'Conversation compacted (ctrl+o for history)' });
      lines.push({ k: 'out', text: 'Compacted (ctrl+o to see full summary)' });
      s.tokens = 4200;
      say(join`摘要里只有结论（${b.gist}），过程没有留下，接着往下做。`);
      return { status: 'Compacting conversation', lines, verb: 'Compacting conversation' };
    }
    if (b.type === 'thought') {
      if (b.step.text) lines.push({ k: 'say', text: b.step.text });
      for (const x of b.step.tools ?? []) lines.push(...called(x, b.denied));
    } else if (b.type === 'compact') {
      say(join`${b.gist}。前面想过的只留下了大意，再从头想一遍。`);
    } else if (b.type === 'almost') {
      lines.push({ k: 'draft', text: b.draft });
      say(`先不发：${b.retract}。`);
    } else if (b.open) {
      say(join`${b.open.gist}。用户可能${b.open.guess[0]}，也可能${b.open.guess[1]}。`);
    } else {
      if (b.resume) say(join`新消息看过了，回到${b.round}。`);
      if (b.lead) say(`${b.lead}。`);
      if (b.nudge) say(`用户发来了新消息「${clip(b.nudge, 40)}」。`);
      if (b.search)
        lines.push(
          ...called(
            { name: 'Web Search', arg: `"${b.search.query}"`, out: ['Did 1 search in 3s'] },
            b.denied,
          ),
        );
      say(s.words.pick('says', SAYS)(b));
    }
    const tries = 1 + (b.i % 4);
    return {
      status: verb,
      lines,
      verb,
      tokens: s.tokens,
      glitch: glitch(b.glitch, {
        timeout: `API Error (Request timed out) · Retrying in ${2 ** tries} seconds… (attempt ${tries}/10)`,
        busy: `API Error (529 overloaded_error) · Retrying in ${2 ** tries} seconds… (attempt ${tries}/10)`,
        limit: `Context left until auto-compact: ${Math.max(1, Math.round((1 - b.used / 0.85) * 100))}%`,
      }),
    };
  },
};
