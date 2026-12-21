// Plays the thinking of a turn. This and the way it thinks load once the page is up: a saved chat
// is shown without them.

import type { EntryId } from '../data/ids.ts';
import { analyze } from '../engine/analyze.ts';
import { kindOf } from '../engine/kinds/index.ts';
import { type Beat, createRun, type Mind, type Run, type RunOptions } from '../engine/run.ts';
import type { BaseRender } from '../personas/common.ts';
import { direct } from '../personas/direct.ts';
import { think } from '../ways/index.ts';
import { read } from '../ways/read.ts';
import { english } from './english.ts';
import { talksIn } from './lang.ts';
import { type Log, logBeat, logUser, newLog } from './log.ts';
import { type AnyPersona, historyOf, paceOf, type TurnRecord } from './turn.ts';

export type TurnEvent<R> = { kind: 'nudge'; text: string } | { kind: 'beat'; beat: Beat; r: R };

/** The most steps thought again to go on from them; after more, it goes on from the last of these. */
const AGAIN = 1500;

/**
 * Plays turn `k` of a chat forward: beats come out once they are due, with the messages sent
 * during them in their places. What comes out is written to the turn's log. No beat is made before
 * it is due, so a message sent now is the very next thing the thinking reads.
 */
export class TurnPlayer<R extends BaseRender> {
  readonly record: TurnRecord;
  readonly log: Log<R>;
  /** What has been said by now, by number, in this turn and before it. */
  readonly said: number[];
  private readonly run: Run;
  private readonly render: (b: Beat) => R;
  /** Recorded nudges already applied to the run. */
  private applied = 0;
  /** How far into the thinking this turn starts: past 0 where it goes on from another. */
  private from = 0;
  /** What it goes on from is being thought again. */
  private again: Iterator<void> | null;

  constructor(
    turns: readonly TurnRecord[],
    k: number,
    persona: AnyPersona<R>,
    mind: Mind,
    kept: readonly number[] = [],
  ) {
    let start = k;
    while (turns[start]?.goesOn && start > 0) start--;
    const before = turns.slice(start, k);
    this.record = turns[k] as TurnRecord;
    /** The turn whose message it thinks about. */
    const first = turns[start] as TurnRecord;
    this.said = [...(before.length ? (first.log?.kept ?? []) : kept)];
    const read = persona.expand ?? ((text: string) => text);
    const text = read(first.text);
    // A message in English is thought about in English, once that has loaded.
    const en = talksIn(text) === 'en' ? english() : null;
    this.run = (en ? (o: RunOptions) => en.createRun(persona.id as EntryId, o) : createRun)({
      text,
      mind,
      seed: first.seed,
      startedAt: first.startedAt,
      history: historyOf(turns, start).map(read),
      ...persona.engine,
      pace: paceOf(first, persona),
      deny: first.setup?.deny,
      prior: first.prior,
      kept: this.said,
    });
    this.render = (en?.direct ?? direct)(persona, this.run, text);
    this.again = before.length ? this.rethink(before) : null;
    const made = before.at(-1)?.log?.made ?? this.run.at;
    this.log = newLog(this.run.heading, [...this.said], made);
    this.record.log = this.log;
  }

  /** Thinks what it goes on from again, unseen, up to where that was stopped, a step at a time. */
  private *rethink(before: readonly TurnRecord[]): Generator<void, undefined> {
    let steps = 0;
    for (const [k, r] of before.entries()) {
      const ms = r.stop?.ms ?? 0;
      this.applied = 0;
      while (steps < AGAIN && this.due(r, ms)) {
        steps++;
        yield;
      }
      this.from += ms;
      const next = before[k + 1] ?? this.record;
      this.run.goOn(next.text, this.from, next.startedAt, r.log?.made);
    }
    this.applied = 0;
    return undefined;
  }

  /** Whether what it goes on from has been thought again, doing so until `end`. */
  private ready(end: number): boolean {
    while (this.again) {
      if (this.again.next().done) this.again = null;
      else if (performance.now() > end) return false;
    }
    return true;
  }

  /** The next thing due by `ms` after the start of `record`, or up to its stop, if any. */
  private due(record: TurnRecord, ms: number): TurnEvent<R> | null {
    const { from, run } = this;
    const { nudges, stop } = record;
    const until = stop ? Math.min(ms, stop.ms) : ms;
    // A message that came while the last beat made was showing cuts that beat short.
    const n = nudges[this.applied];
    if (n && n.at <= until && n.at + from < run.t) {
      this.applied++;
      run.nudge(n.text, n.at + from);
      return { kind: 'nudge', text: n.text };
    }
    if (stop ? run.at.step >= stop.step : run.t - from > until) return null;
    const made = run.next();
    const r = this.render(made);
    return { kind: 'beat', r, beat: from ? { ...made, at: made.at - from } : made };
  }

  /**
   * Every event due by `ms` after the start, or up to the stop; handed out one by one, for `budget`
   * ms at most. Where it goes on from a long turn, nothing comes until that has been thought again.
   * Whether all that was due has been handed out: if not, the next call goes on from there.
   */
  advance(ms: number, emit: (e: TurnEvent<R>) => void, budget = Number.POSITIVE_INFINITY): boolean {
    const end = performance.now() + budget;
    if (!this.ready(end)) return false;
    for (let e = this.due(this.record, ms); e; e = this.due(this.record, ms)) {
      if (e.kind === 'nudge') logUser(this.log, e.text);
      else logBeat(this.log, e.r, e.beat, this.run.at);
      emit(e);
      if (performance.now() > end) return false;
    }
    return true;
  }

  /**
   * The time something happens, `ms` after the start by the clock, kept from coming before what is
   * already shown (the clock may have been set back).
   */
  private after(ms: number): number {
    return Math.max(0, ms, this.log.last?.at ?? 0, this.record.nudges.at(-1)?.at ?? 0);
  }

  /**
   * A message sent `ms` after the start, while it thinks. Everything due by then is handed out
   * first; the message is then the next thing it reads.
   */
  nudge(text: string, ms: number, emit: (e: TurnEvent<R>) => void): void {
    // Two messages at one moment have a step between them, here as when it is thought again.
    const at = this.after(ms);
    this.advance(at, emit);
    this.record.nudges.push({ text, at });
    this.applied++;
    this.run.nudge(text, at + this.from);
    logUser(this.log, text);
  }

  /** Stops it `ms` after the start; what was not shown by then never will be. */
  stop(ms: number): void {
    this.record.stop = { step: this.log.made.step, ms: this.after(ms) };
  }
}

/** How much of a turn whose log is gone is thought again: four hours are some 1500 steps. */
const REMADE = 4 * 3_600_000;

/** Writes the log of a turn that has none, as it would be thought now. */
export function remake<R extends BaseRender>(
  turns: readonly TurnRecord[],
  k: number,
  persona: AnyPersona<R>,
  mind: Mind,
  ms: number,
): void {
  new TurnPlayer(turns, k, persona, mind).advance(Math.min(ms, REMADE), () => {});
}

/** A message of no kind in particular: every rule is asked about it. */
const ANY = '你觉得呢';
const idle = () =>
  new Promise<void>((then) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => then());
    else setTimeout(then, 100);
  });

/**
 * Thinks about a message nobody sent, a little at each idle moment. The rules are compiled where
 * they are first used, and on a phone that would hold up the page as the first words come.
 */
export async function warmUp(mind: Mind): Promise<void> {
  const now = new Date();
  await idle();
  kindOf(analyze(ANY), now);
  await idle();
  read(ANY, now);
  const steps = think(ANY, { ...mind, seed: 1, clock: () => now });
  for (let n = 0; n < 4; n++) {
    await idle();
    steps.next();
  }
}
