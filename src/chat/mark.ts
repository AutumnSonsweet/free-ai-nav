// How far the chat on the page has been shown, and which chats were just deleted or renamed, written
// where a closing page can still write it. IndexedDB saves in its own time, and a page being left
// often does not wait for it; localStorage is written at once. What is here is taken in when the
// chats are next read, and then let go.
import type { EntryId } from '../data/ids.ts';
import { type Log, mend, newLog, readLog, tailOf } from './log.ts';
import { readSession, type Session } from './store.ts';
import type { TurnRecord } from './turn.ts';

/** How often the time shown so far is written while words are coming, in ms. */
export const MARK_EVERY = 250;

const TURN = 'free-ai-nav:turn:';
const TIME = 'free-ai-nav:time:';
const STEP = 'free-ai-nav:step:';
const NAME = 'free-ai-nav:name:';
const GONE = 'free-ai-nav:gone:';
/** A message longer than this is left to IndexedDB alone, so that writing it holds nothing up. */
const LONG = 50_000;

function box(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
function put(key: string, value: unknown): void {
  try {
    box()?.setItem(key, JSON.stringify(value));
  } catch {
    // Full, or not allowed: there is only what IndexedDB has then.
  }
}
function drop(...keys: string[]): void {
  try {
    for (const key of keys) box()?.removeItem(key);
  } catch {}
}
function read(key: string): unknown {
  try {
    return JSON.parse(box()?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

/** Writes the turn going on, with the messages sent during it. */
export function markTurn(session: Session): void {
  const record = session.turns.at(-1);
  if (!record || record.text.length > LONG) return;
  const { summed: _, ...about } = session;
  const { others: __, log, ...rest } = record;
  // What it has said is in the newest step's mark; what it began with is only here.
  const turn = { ...rest, log: log && newLog(log.heading, log.kept, log.made) };
  put(TURN + session.id, { ...about, turns: [turn], turn: session.turns.length - 1 });
}

/** Writes how long the turn going on has been shown for, and where it was stopped, once it is. */
export function markTime(session: Session, ms: number, stop: TurnRecord['stop'] = null): void {
  const record = session.turns.at(-1);
  if (record) put(TIME + session.id, { at: record.startedAt, seed: record.seed, ms, stop });
}

/** Writes the newest steps of the turn going on. */
export function markStep(session: Session): void {
  const record = session.turns.at(-1);
  if (record?.log)
    put(STEP + session.id, { at: record.startedAt, seed: record.seed, log: tailOf(record.log) });
}

export const dropMark = (id: string) => drop(TURN + id, TIME + id, STEP + id);

/** Writes what a chat was just named, until that is saved. */
export const markName = (id: string, name: string) => put(NAME + id, name);

/** Lets go of that name, unless it was named again since. */
export function dropName(id: string, name: string): void {
  if (read(NAME + id) === name) drop(NAME + id);
}

/** Writes that a chat was deleted, until it is. */
export function markGone(id: string): void {
  drop(TURN + id, TIME + id, STEP + id, NAME + id);
  put(GONE + id, true);
}

export const dropGone = (id: string) => drop(GONE + id);

/** The ids some keys of these kinds are for. */
function marked(...kinds: string[]): Set<string> {
  const ids = new Set<string>();
  try {
    for (const key of Object.keys(box() ?? {}))
      for (const p of kinds) if (key.startsWith(p)) ids.add(key.slice(p.length));
  } catch {}
  return ids;
}

/** The chats deleted on a page that closed before they were. */
export const goneMarks = () => marked(GONE);

/** Which turn a mark is of. */
interface Of {
  at: number;
  seed: number;
}

interface Time extends Of {
  ms: number;
  stop: TurnRecord['stop'];
}

const isOf = (mark: Of, t: TurnRecord) => mark.at === t.startedAt && mark.seed === t.seed;

/** A chat that marks have changed, and what brings the log of its last turn up to them. */
interface Taken {
  session: Session;
  mend(log: Log | undefined): Log | undefined;
}

/** Takes the marks left by this entry's chats into `list`, and gives the chats they changed. */
export function takeMarks(entry: EntryId, list: Session[]): Taken[] {
  const changed: Taken[] = [];
  for (const id of marked(TURN, TIME, STEP, NAME)) {
    const raw = read(TURN + id) as { turn?: number } | null;
    const kept = readSession(raw);
    const time = read(TIME + id) as Time | null;
    const step = read(STEP + id) as (Of & { log: unknown }) | null;
    let session = list.find((s) => s.id === id);
    if ((session ?? kept)?.entry !== entry) continue;
    const turn = kept?.turns[0];
    // Its log so far has nothing in it, and gives way to the one saved.
    const bare = turn?.log;
    delete turn?.log;
    if (kept && turn) {
      const last = session?.turns.at(-1);
      if (!session) {
        // The page closed before its first save was done.
        if (raw?.turn !== 0) continue;
        session = kept;
        list.unshift(kept);
      } else if (last?.startedAt === turn.startedAt && last.seed === turn.seed) {
        if (turn.nudges.length > last.nudges.length) last.nudges = turn.nudges;
      } else if (session.turns.length === raw?.turn) session.turns.push(turn);
    }
    const last = session?.turns.at(-1);
    if (!session || !last) continue;
    const name = read(NAME + id);
    if (typeof name === 'string') session.title = name;
    if (time && !last.stop && isOf(time, last)) {
      // Closed with no time to say where it stopped: what came since the last mark is shown too.
      if (time.stop) last.stop = time.stop;
      const ms = time.stop?.ms ?? time.ms + MARK_EVERY;
      session.updatedAt = Math.max(session.updatedAt, last.startedAt + ms);
    }
    const tail = step && isOf(step, last) ? (readLog(step.log) ?? null) : null;
    changed.push({ session, mend: (log) => mend(log ?? bare, tail) });
  }
  return changed;
}
