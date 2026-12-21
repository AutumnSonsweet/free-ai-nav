// One turn of a chat: the user's message and the thinking it set off. A saved turn holds the
// message, the seed, when it started, the messages sent while it thought, and where it was
// stopped; what it showed is kept beside it (log.ts).
import type { Pace } from '../engine/pace.ts';
import { fnv1a } from '../engine/random.ts';
import type { Prior } from '../engine/run.ts';
import type { BaseRender, Persona } from '../personas/common.ts';
import type { Log } from './log.ts';
import type { Cue } from './skin.ts';
import { Stream } from './stream.ts';

/** A message sent while it was thinking. */
interface Nudge {
  text: string;
  /** When it came, in ms after the turn started. */
  at: number;
}

/** What was set on the page when a turn was sent. */
export interface Setup {
  /** How hard it thinks, where the page lets one choose. */
  effort?: string;
  /** Tools it may not use. */
  deny?: string[];
  /** What a shell command printed. */
  out?: string;
}

export interface TurnRecord {
  text: string;
  seed: number;
  startedAt: number;
  /** The model it was sent to, by its whole name. */
  model: string;
  setup?: Setup;
  nudges: Nudge[];
  /** Set when stopped: how many beats it had made, and how long it had thought. */
  stop: { step: number; ms: number } | null;
  /** A plain reply, for a message that is not to be thought over: see engine/care.ts. */
  reply?: string[];
  /** Whether it goes on from where the turn before it was stopped. */
  goesOn?: true;
  /** Where the answer before this one had got to, when the question was asked again. */
  prior?: Prior;
  /** Which answer to the question this is, from 0, and the others, each with the turns after it. */
  nth?: number;
  others?: Branch[];
  /** What had been said before it, where that is not what stands before it in the chat. */
  history?: string[];
  /** What it showed. It is saved apart from the chat, and read when the chat is opened. */
  log?: Log;
}

/** An answer not on the page now: its turn, and those that followed it. */
export interface Branch {
  nth: number;
  turns: TurnRecord[];
}

/** The persona of any entry, whatever it keeps from beat to beat. */
// biome-ignore lint/suspicious/noExplicitAny: a persona's store type is its own business
export type AnyPersona<R extends BaseRender> = Persona<R, any>;

/** What the user said in a session before turn k, nudges included, oldest first. */
export const historyOf = (turns: readonly TurnRecord[], k: number): string[] =>
  turns[k]?.history ?? turns.slice(0, k).flatMap((t) => [t.text, ...t.nudges.map((n) => n.text)]);

/** 继续、接着想: asks it to go on from where it was stopped. */
const GO_ON =
  /^(?:请|你|那)?(?:继续|接着|往下)(?:想|说|思考|来|写|回答|答)?(?:吧|啊|呀|下去|一下)?[。.！!~～ ]*$|^(?:please )?(?:continue|go on|keep going|carry on|resume)[.! ]*$/i;
export const goesOn = (text: string, before: TurnRecord | undefined): boolean =>
  GO_ON.test(text.trim()) && before !== undefined && before.stop !== null && !before.reply;

/** A random seed for a new turn. */
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

export const paceOf = (
  record: TurnRecord,
  persona: Pick<AnyPersona<BaseRender>, 'pace' | 'paceAt'>,
): Pace => persona.paceAt?.(record.setup?.effort) ?? persona.pace;

/** The parts of a turn's newest step over the time it lasts, in ms after the turn started. */
export function streamOf<R extends BaseRender>(
  record: TurnRecord,
  persona: AnyPersona<R>,
  cues: Cue[],
): Stream | null {
  const last = record.log?.last;
  const pace = paceOf(record, persona);
  return last ? new Stream(cues, last, pace, fnv1a(`${record.seed} ${last.i}`)) : null;
}
