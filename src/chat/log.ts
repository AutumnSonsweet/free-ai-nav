// What a turn showed, kept as it was shown: the page says it the same way again when it is opened
// later, whatever it has been taught to say since, and however long the turn went on. Only the
// last steps are kept; the page itself shows fewer.
import type { Beat, Prior } from '../engine/run.ts';
import type { BaseRender } from '../personas/common.ts';

/** A step as its skin was handed it, with when it came; or a message sent while it thought. */
export type Op<R> = { kind: 'beat'; r: R; at: number } | { kind: 'user'; text: string };

export interface Log<R = BaseRender> {
  /** When the thinking's heading came, in ms after the start. */
  heading: number;
  /** The newest steps and messages, and how many of both there were in all. */
  ops: Op<R>[];
  seq: number;
  /** Steps in all. */
  count: number;
  /** When the newest step came and its words came: it may have been stopped in the middle. */
  last: Pick<Beat, 'i' | 'at' | 'lag' | 'dur'> | null;
  /** How far the thinking was, with what it went on from. */
  made: Prior;
  /** What had been said before this turn, by number: to go on from it, it is thought again. */
  kept: number[];
}

/** How many of the newest steps and messages of a turn are kept. */
const KEEP = 200;
/** How many a closing page writes down, in case the rest was not saved in time. */
const TAIL = 3;

export const newLog = <R>(heading: number, kept: number[], made: Prior): Log<R> => ({
  heading,
  ops: [],
  seq: 0,
  count: 0,
  last: null,
  made,
  kept,
});

function add<R>(log: Log<R>, op: Op<R>): void {
  log.ops.push(op);
  log.seq++;
  if (log.ops.length > KEEP) log.ops.shift();
}

export const logUser = <R>(log: Log<R>, text: string) => add(log, { kind: 'user', text });

export function logBeat<R>(log: Log<R>, r: R, { i, at, lag, dur }: Beat, made: Prior): void {
  add(log, { kind: 'beat', r, at });
  log.count++;
  log.last = { i, at, lag, dur };
  log.made = made;
}

/** The end of a log, small enough to be written at every step. */
export const tailOf = (log: Log): Log => ({ ...log, kept: [], ops: log.ops.slice(-TAIL) });

/** A log that was saved some steps before `tail` was written, brought up to it. */
export function mend(log: Log | undefined, tail: Log | null): Log | undefined {
  if (!log || !tail || tail.seq <= log.seq) return log;
  const { kept } = log;
  return { ...tail, kept, ops: [...log.ops, ...tail.ops.slice(log.seq - tail.seq)].slice(-KEEP) };
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;

/** A log as read back; none where it cannot be shown. */
export function readLog(x: unknown): Log | undefined {
  if (!isObj(x) || !Array.isArray(x.ops) || !Array.isArray(x.kept)) return undefined;
  const { heading, seq, count, last, made } = x;
  if (!isNum(heading) || !isNum(seq) || !isNum(count) || !isObj(made)) return undefined;
  if (last !== null && !(isObj(last) && [last.i, last.at, last.lag, last.dur].every(isNum)))
    return undefined;
  const whole = x.ops.every(
    (op) =>
      isObj(op) &&
      (op.kind === 'user'
        ? typeof op.text === 'string'
        : isNum(op.at) && isObj(op.r) && typeof op.r.status === 'string'),
  );
  if (!whole) return undefined;
  return {
    heading,
    ops: x.ops as Op<BaseRender>[],
    seq,
    count,
    last: last as Log['last'],
    made: { step: Number(made.step) || 0, on: String(made.on ?? '') },
    kept: x.kept.filter((n): n is number => Number.isInteger(n)),
  };
}
