// Keeps a long run light: only the last few dozen steps stay on the page, the rest fold into one
// line. Where the folds fall depends on the number of steps alone, so a reload shows the same.
import type { BaseRender } from '../personas/common.ts';
import type { Log, Op } from './log.ts';
import type { Cue, SkinView } from './skin.ts';
import { fill } from './stream.ts';

/** Steps on the page before a fold … */
export const LIMIT = 40;
/** … and after it. */
export const KEEP = 20;

/** The first step on the page once `n` have been shown. */
const startOf = (n: number) =>
  n > LIMIT ? (LIMIT - KEEP + 1) * Math.floor((n - KEEP) / (LIMIT - KEEP + 1)) : 0;

export class StepWindow<R extends BaseRender> {
  private readonly view: SkinView<R>;
  /** Steps shown in this turn, folded ones too. */
  private shown = 0;
  /** The first step still on the page. */
  private start = 0;
  /** What is on the page, or about to be, from `start` on. */
  private ops: Op<R>[] = [];
  /** How much of `ops` is on the page, and the fold it was drawn under. */
  private synced = 0;
  private syncedStart = 0;

  constructor(view: SkinView<R>) {
    this.view = view;
  }

  /** Steps shown in this turn, folded ones too. */
  get count() {
    return this.shown;
  }

  /** Queues a step; `sync` puts it on the page. */
  beat(r: R, at: number): void {
    this.ops.push({ kind: 'beat', r, at });
    this.shown++;
    this.trim();
  }

  /** A message sent while thinking. Bubbles go up at once; terminal lines are queued like steps. */
  user(text: string): void {
    if (this.view.inlineUsers) this.ops.push({ kind: 'user', text });
    else this.view.user(text);
  }

  /** Queues what a turn showed, as far as it is still on the page. */
  load({ ops, count }: Log<R>): void {
    this.ops = ops.filter((op) => op.kind === 'beat' || this.view.inlineUsers);
    this.shown = count;
    this.trim();
  }

  private trim(): void {
    const start = startOf(this.shown);
    if (start === this.start) return;
    this.start = start;
    let from = this.ops.length;
    for (let left = this.shown - start; left > 0 && from > 0; )
      if (this.ops[--from]?.kind === 'beat') left--;
    this.ops = this.ops.slice(from);
  }

  /**
   * Puts what was queued on the page, whole, but for the newest step if `last` says so: its parts
   * are handed back, to come over time (`live`) or as far as they had (`again`).
   */
  sync(last?: 'live' | 'again'): Cue[] {
    let from = this.synced;
    if (this.syncedStart !== this.start) {
      const first = this.ops[0];
      this.view.fold(this.start, first?.kind === 'beat' ? first.at : 0);
      this.syncedStart = this.start;
      from = 0;
    }
    let cues: Cue[] = [];
    let newest = last ? this.ops.length - 1 : -1;
    while (newest >= 0 && this.ops[newest]?.kind !== 'beat') newest--;
    for (let k = from; k < this.ops.length; k++) {
      const op = this.ops[k] as Op<R>;
      if (op.kind === 'user') {
        this.view.user(op.text);
        continue;
      }
      const step = this.view.step(op.r, k !== newest || last === 'again');
      if (k === newest) cues = step;
      else fill(step);
    }
    this.synced = this.ops.length;
    return cues;
  }
}
