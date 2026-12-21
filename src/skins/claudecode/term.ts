// What the commands and dialogs may use of the terminal, and what they read of its chats.
import { part } from '../../chat/kit.ts';
import type { Log } from '../../chat/log.ts';
import type { Controls, Cue } from '../../chat/skin.ts';
import type { Session } from '../../chat/store.ts';
import { fill } from '../../chat/stream.ts';
import { type AnyPersona, streamOf, type TurnRecord } from '../../chat/turn.ts';
import type { Model } from '../../data/models.ts';
import type { ClaudeCodeRender } from '../../personas/claudecode.ts';
import type { Demo } from './demo.ts';
import { type Line, messageLines, stepLines } from './lines.ts';
import type { Screen } from './screen.ts';
import type { State } from './state.ts';

export interface Term {
  ctl: Controls;
  persona: AnyPersona<ClaudeCodeRender>;
  state: State;
  demo: Demo;
  screen: Screen;
  models: readonly Model[];
  /** The one new sessions start with unless another was made the default. */
  usual: Model;
  /** The model the next reply uses. */
  model(): Model;
  /** How long the turn on the page has thought, where one is thinking. */
  thought(): number;
  /** Prints a command's answer under the line that ran it. */
  answer(...rows: (string | Node)[]): void;
  /** The same for what went wrong. */
  fail(text: string): void;
  /** Puts text in the prompt. */
  type(text: string): void;
  /** Shows the page as the settings now have it. */
  look(): void;
  /** Makes a summary of some turns, which takes a moment, and puts it in their place. */
  sum(from: number, to: number, then?: { whole?: boolean; about?: string; type?: string }): void;
}

/** A model's name as the API writes it: claude-opus-5-5. */
export const apiName = (m: Model) => m.name.toLowerCase().replace(/[ .]+/g, '-');

/** 847 · 2.6k · 120k */
export const count = (n: number) =>
  n < 1000 ? String(Math.round(n)) : `${(n / 1000).toFixed(n < 100_000 ? 1 : 0)}k`;

/** About how many tokens a text is: one for a Chinese character, one for four other letters. */
export function tokensIn(text: string): number {
  const wide = text.match(/[⺀-鿿豈-﫿＀-￯]/g)?.length ?? 0;
  return Math.ceil(wide + (text.length - wide) / 4);
}

/** How long a turn has thought: to its stop, or `thought` for the one still going. */
export const spent = (turn: TurnRecord, thought: number) => turn.stop?.ms ?? thought;

/** A step's lines as parts to come over time, each in its place at the end of `parent`. */
export function cuesOf(parent: Node, lines: readonly Line[]): Cue[] {
  return lines.flatMap(({ node, wait, typed }) => [
    part(parent, node, wait),
    ...(typed
      ? [{ node: typed.into, text: typed.text, ...(typed.after && { after: typed.after }) }]
      : []),
  ]);
}

/** One message, or one step with when it came. */
export interface Told {
  nodes: HTMLElement[];
  /** When a step came, in ms after the epoch; null for a message. */
  at: number | null;
}

/**
 * Turn `k` of a chat again, message first: of the steps kept, the last `most` as lines, the newest
 * as far as it had come, with how many came before them and the tokens the turn took.
 */
export function tell(
  t: Pick<Term, 'persona' | 'thought'>,
  chat: Session,
  k: number,
  most = Number.POSITIVE_INFINITY,
): { told: Told[]; hidden: number; tokens: number } {
  const turn = chat.turns[k] as TurnRecord;
  if (turn.reply) {
    const said = turn.reply.map((text) => {
      const row = document.createElement('div');
      row.className = 'cc-say';
      row.textContent = `● ${text}`;
      return row;
    });
    return {
      told: [{ nodes: [...messageLines(turn.text, turn.setup), ...said], at: null }],
      hidden: 0,
      tokens: 0,
    };
  }
  const ms = spent(turn, t.thought());
  const { ops = [], count: steps = 0 } = (turn.log as Log<ClaudeCodeRender> | undefined) ?? {};
  const hidden = Math.max(0, steps - most);
  const told: Told[] = [{ nodes: messageLines(turn.text, turn.setup), at: null }];
  let tokens = 0;
  let n = steps - ops.filter((op) => op.kind === 'beat').length;
  const first = Math.max(n, hidden);
  for (const op of ops) {
    if (op.kind === 'user') {
      if (n >= first) told.push({ nodes: messageLines(op.text), at: null });
      continue;
    }
    tokens = op.r.tokens ?? tokens;
    n++;
    if (n <= first) continue;
    const box = document.createElement('div');
    const cues = cuesOf(box, stepLines(op.r));
    const stream = n === steps ? streamOf(turn, t.persona, cues) : null;
    if (stream) stream.paint(ms);
    else fill(cues);
    told.push({ nodes: [...box.children] as HTMLElement[], at: turn.startedAt + op.at });
  }
  return { told, hidden: first, tokens };
}

/** The turns of the chat on the page that no summary stands for. */
export function unsummed(chat: Session | null): number[] {
  return (chat?.turns ?? [])
    .map((_, k) => k)
    .filter((k) => !chat?.summed?.some((s) => k >= s.from && k < s.to));
}
