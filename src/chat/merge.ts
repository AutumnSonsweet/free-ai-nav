// One chat open in two tabs: what each of them added is kept. A tab knows which turns it read or
// wrote last, so a turn it has never seen was added by the other, and one it has seen but the
// other no longer has was taken off there.
import type { Session } from './store.ts';
import { historyOf, type TurnRecord } from './turn.ts';

export const turnKey = (t: TurnRecord) => `${t.startedAt}:${t.seed}`;
export const keysOf = (s: Session) => new Set(s.turns.map(turnKey));

/** Whether one tab had got further with a turn than the other. */
const further = (a: TurnRecord, b: TurnRecord) =>
  a.nudges.length === b.nudges.length
    ? (a.stop?.ms ?? -1) > (b.stop?.ms ?? -1)
    : a.nudges.length > b.nudges.length;

/**
 * Brings what the other tab saved (`theirs`) into `ours`, in place; true if that changed what
 * `ours` shows. `known` is what ours held when it was last read or saved.
 */
export function mergeInto(ours: Session, theirs: Session, known: ReadonlySet<string>): boolean {
  const before = ours.turns.map(turnKey).join();
  // Each turn was thought with what stood before it where it was asked; that stays with it.
  const said = new Map<string, string[]>();
  for (const s of [theirs, ours])
    s.turns.forEach((t, k) => {
      said.set(turnKey(t), historyOf(s.turns, k));
    });
  const there = new Map(theirs.turns.map((t) => [turnKey(t), t]));
  const here = keysOf(ours);
  let changed = false;
  const turns: TurnRecord[] = [];
  for (const t of ours.turns) {
    const other = there.get(turnKey(t));
    // Taken off in the other tab; one still thinking here stays.
    if (!other && known.has(turnKey(t)) && t.stop) continue;
    const newer = other && t.stop && further(other, t);
    if (newer) changed = true;
    turns.push(newer ? other : t);
  }
  for (const t of theirs.turns) if (!here.has(turnKey(t)) && !known.has(turnKey(t))) turns.push(t);
  if (!turns.length) return false;
  turns.sort((a, b) => a.startedAt - b.startedAt);
  // A summary still stands for the same turns, wherever those are now.
  const at = new Map(turns.map((t, k) => [turnKey(t), k]));
  const nth = (k: number) => at.get(turnKey(ours.turns[k] as TurnRecord));
  const summed = ours.summed?.flatMap((s) => {
    const [from, last] = [nth(s.from), nth(s.to - 1)];
    return from === undefined || last === undefined ? [] : [{ ...s, from, to: last + 1 }];
  });
  if (summed) ours.summed = summed;
  ours.turns.splice(0, ours.turns.length, ...turns);
  ours.turns.forEach((t, k) => {
    const was = said.get(turnKey(t)) ?? [];
    const now = historyOf(ours.turns, k);
    if (t.history || (was.length === now.length && was.every((x, i) => x === now[i]))) return;
    // What it went on from no longer stands right before it.
    if (t.goesOn) delete t.goesOn;
    t.history = was;
  });
  return changed || before !== ours.turns.map(turnKey).join();
}
