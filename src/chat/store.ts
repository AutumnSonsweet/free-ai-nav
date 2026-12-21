// Chats live only in this browser, in IndexedDB. Where it cannot be opened (some private modes),
// or stops working while the page is open (site data cleared), the page still works, says that
// chats will not be kept, and forgets them on reload.
import { type EntryId, isEntryId } from '../data/ids.ts';
import { type Log, readLog } from './log.ts';
import { keysOf, mergeInto, turnKey } from './merge.ts';
import type { Branch, Setup, TurnRecord } from './turn.ts';

export interface Session {
  id: string;
  entry: EntryId;
  title: string;
  createdAt: number;
  updatedAt: number;
  /** The model picked for the next reply, as the picker shows it. */
  model: string;
  turns: TurnRecord[];
  /** Runs of turns, from … up to …, that a summary stands for on the page. */
  summed?: Summed[];
  /** Goes up with every save, so that a tab can tell when another has saved since. */
  rev?: number;
}

interface Summed {
  from: number;
  to: number;
  /** Whether the whole chat was compacted, rather than a part of it picked out. */
  whole?: boolean;
  /** What the user said the summary should keep to. */
  about?: string;
}

export interface SessionStore {
  /** Whether what is put here outlives the page. */
  readonly durable: boolean;
  /** This entry's chats, newest first. */
  list(entry: EntryId): Promise<Session[]>;
  /**
   * Saves a chat. What another tab saved of it meanwhile is brought into `session` first; true if
   * that changed what it shows.
   */
  put(session: Session): Promise<boolean>;
  /** Reads what the turns of a chat showed into those that do not have it yet. */
  recall(session: Session): Promise<void>;
  remove(id: string): Promise<void>;
  /** Deletes every chat of this entry. */
  clear(entry: EntryId): Promise<void>;
}

const DB = 'free-ai-nav';
const STORE = 'sessions';
/** What the turns showed, by chat and turn: apart, so that the list of chats is read quickly. */
const LOGS = 'logs';

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;

const isText = (x: unknown): x is string => typeof x === 'string';
const isTexts = (x: unknown): x is string[] => Array.isArray(x) && x.every(isText);

function readSetup(x: unknown): Setup | undefined {
  if (!isObj(x)) return undefined;
  const { effort, deny, out } = x;
  return {
    ...(isText(effort) && { effort }),
    ...(Array.isArray(deny) && { deny: deny.filter(isText) }),
    ...(isText(out) && { out }),
  };
}

/** The summed runs as read back: whole numbers, in order, none past the last turn. */
function readSummed(x: unknown, turns: number): Summed[] {
  if (!Array.isArray(x)) return [];
  let end = 0;
  const kept: Summed[] = [];
  for (const s of x) {
    if (!isObj(s) || !Number.isInteger(s.from) || !Number.isInteger(s.to)) continue;
    const { from, to } = s as unknown as Summed;
    if (from < end || to <= from || to > turns) continue;
    kept.push({
      from,
      to,
      ...(s.whole === true && { whole: true }),
      ...(isText(s.about) && { about: s.about }),
    });
    end = to;
  }
  return kept;
}

/**
 * A turn as read back, or null if it cannot be shown. A message sent during it that is unreadable
 * is left out alone; times are put in order, none before the start (as after the clock was set
 * back while it thought).
 */
function readTurn(x: unknown): TurnRecord | null {
  if (!isObj(x)) return null;
  const { text, seed, startedAt, model, nudges, stop } = x;
  const setup = readSetup(x.setup);
  const log = readLog(x.log);
  if (typeof text !== 'string' || !isNum(seed) || !isNum(startedAt) || !Array.isArray(nudges))
    return null;
  let at = 0;
  const kept: TurnRecord['nudges'] = [];
  for (const n of nudges) {
    if (!isObj(n) || typeof n.text !== 'string' || !isNum(n.at)) continue;
    at = Math.max(at, n.at);
    kept.push({ text: n.text, at });
  }
  let stopped: TurnRecord['stop'] = null;
  if (stop !== null) {
    if (!isObj(stop) || !isNum(stop.step) || !isNum(stop.ms) || stop.step < 0) return null;
    stopped = { step: Math.floor(stop.step), ms: Math.max(at, stop.ms) };
  }
  return {
    text,
    seed,
    startedAt,
    model: typeof model === 'string' ? model : '',
    ...(setup && { setup }),
    nudges: kept,
    stop: stopped,
    ...(isTexts(x.reply) && { reply: x.reply }),
    ...(x.goesOn === true && { goesOn: true }),
    ...(isObj(x.prior) &&
      isNum(x.prior.step) &&
      isText(x.prior.on) && { prior: { step: x.prior.step, on: x.prior.on } }),
    ...(isNum(x.nth) && { nth: x.nth }),
    ...(Array.isArray(x.others) && { others: x.others.flatMap(readBranch) }),
    ...(isTexts(x.history) && { history: x.history }),
    ...(log && { log }),
  };
}

/** The other answers to a question; one that cannot be read is left out. */
function readBranch(x: unknown): Branch[] {
  if (!isObj(x) || !isNum(x.nth) || !Array.isArray(x.turns)) return [];
  const turns = x.turns.map(readTurn);
  return turns.length && turns.every((t) => t !== null) ? [{ nth: x.nth, turns }] : [];
}

/**
 * A chat as read back, or null if nothing of it can be shown. A turn that cannot be read is left
 * out alone, and so is a turn still thinking that is not the last; the rest of the chat stays.
 */
export function readSession(x: unknown): Session | null {
  if (!isObj(x)) return null;
  const { id, entry, title, createdAt, updatedAt, model } = x;
  if (typeof id !== 'string' || !id || !isEntryId(entry) || !Array.isArray(x.turns)) return null;
  const read = x.turns.map(readTurn);
  const turns = read.filter(
    (t, k): t is TurnRecord => t !== null && (t.stop !== null || k === read.length - 1),
  );
  const first = turns[0];
  if (!first) return null;
  const last = turns[turns.length - 1] as TurnRecord;
  // Counted in turns, so they hold only while every turn could be read.
  const summed = turns.length === read.length ? readSummed(x.summed, turns.length) : [];
  return {
    id,
    entry,
    title: typeof title === 'string' ? title : first.text,
    createdAt: isNum(createdAt) ? createdAt : first.startedAt,
    updatedAt: isNum(updatedAt) ? updatedAt : last.startedAt,
    model: typeof model === 'string' ? model : '',
    turns,
    ...(summed.length && { summed }),
    ...(isNum(x.rev) && { rev: x.rev }),
  };
}

/** Every turn of a chat, those of the answers not on the page too. */
const turnsOf = (turns: readonly TurnRecord[]): TurnRecord[] =>
  turns.flatMap((t) => [t, ...(t.others ?? []).flatMap((b) => turnsOf(b.turns))]);

/** Turns as they are saved, without what they showed. */
const bare = (turns: readonly TurnRecord[]): TurnRecord[] =>
  turns.map(({ log: _, others, ...t }) => ({
    ...t,
    ...(others && { others: others.map((b) => ({ ...b, turns: bare(b.turns) })) }),
  }));

/** The keys of all a chat's logs. */
const logsOf = (id: string) => IDBKeyRange.bound([id], [id, []]);

const newest = (a: Session, b: Session) => b.updatedAt - a.updatedAt;

const done = (req: IDBRequest | IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    if (req instanceof IDBTransaction) {
      req.oncomplete = () => resolve();
      req.onerror = req.onabort = () => reject(req.error);
    } else {
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    }
  });

function openDb(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = factory.open(DB, 2);
    req.onupgradeneeded = ({ oldVersion }) => {
      if (oldVersion < 1)
        req.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('entry', 'entry');
      req.result.createObjectStore(LOGS);
    };
    req.onsuccess = () => {
      // Lets the database go when something else wants it gone or changed (site data cleared,
      // a newer page); this page then says its chats will not be kept.
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB is blocked'));
  });
}

/** What a tab last read or saved of each chat: the turns it knew of. */
type Known = WeakMap<Session, ReadonlySet<string>>;

/** Readies `session` to be saved over `there`, which another tab may have saved since. */
function settle(session: Session, there: unknown, known: Known): boolean {
  const rev = isObj(there) && isNum(there.rev) ? there.rev : 0;
  const theirs = rev > (session.rev ?? 0) ? readSession(there) : null;
  const changed = theirs !== null && mergeInto(session, theirs, known.get(session) ?? new Set());
  session.rev = Math.max(rev, session.rev ?? 0) + 1;
  known.set(session, keysOf(session));
  return changed;
}

/** Every call fails by rejecting, never by throwing, even once the connection is closed. */
function idbStore(db: IDBDatabase): SessionStore {
  const known: Known = new WeakMap();
  /** How far each log was when it was last read or saved. */
  const saved = new WeakMap<Log, number>();
  const tx = (mode: IDBTransactionMode) => {
    const t = db.transaction([STORE, LOGS], mode);
    return { store: t.objectStore(STORE), logs: t.objectStore(LOGS), done: () => done(t) };
  };
  const inEntry = (entry: EntryId) =>
    new Promise<unknown[]>((resolve, reject) => {
      const req = tx('readonly').store.index('entry').getAll(entry);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return {
    durable: true,
    async list(entry) {
      const list = (await inEntry(entry))
        .map(readSession)
        .filter((s): s is Session => s !== null)
        .sort(newest);
      for (const s of list) known.set(s, keysOf(s));
      return list;
    },
    put: async (session) => {
      // One transaction, so no other tab can save between the reading and the writing.
      const { store, logs, done } = tx('readwrite');
      const req = store.get(session.id);
      let changed = false;
      req.onsuccess = () => {
        changed = settle(session, req.result, known);
        store.put({ ...session, turns: bare(session.turns) });
      };
      for (const t of turnsOf(session.turns)) {
        const { log } = t;
        if (!log || saved.get(log) === log.seq) continue;
        logs.put(log, [session.id, turnKey(t)]);
        saved.set(log, log.seq);
      }
      await done();
      return changed;
    },
    async recall(session) {
      const { logs, done } = tx('readonly');
      for (const t of turnsOf(session.turns)) {
        if (t.log || t.reply) continue;
        const req = logs.get([session.id, turnKey(t)]);
        req.onsuccess = () => {
          const log = readLog(req.result);
          if (!log || t.log) return;
          t.log = log;
          saved.set(log, log.seq);
        };
      }
      return done();
    },
    async remove(id) {
      const { store, logs, done } = tx('readwrite');
      store.delete(id);
      logs.delete(logsOf(id));
      return done();
    },
    async clear(entry) {
      const { store, logs, done } = tx('readwrite');
      const req = store.index('entry').openCursor(IDBKeyRange.only(entry));
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        logs.delete(logsOf(String(cursor.primaryKey)));
        cursor.delete();
        cursor.continue();
      };
      return done();
    },
  };
}

/** Keeps chats in memory only. */
export function memoryStore(): SessionStore {
  const all = new Map<string, Session>();
  const known: Known = new WeakMap();
  return {
    durable: false,
    list: async (entry) =>
      [...all.values()]
        .filter((s) => s.entry === entry)
        .sort(newest)
        .map((s) => {
          const copy = structuredClone(s);
          known.set(copy, keysOf(copy));
          return copy;
        }),
    put: async (session) => {
      const changed = settle(session, all.get(session.id), known);
      all.set(session.id, structuredClone(session));
      return changed;
    },
    recall: async () => {},
    remove: async (id) => void all.delete(id),
    clear: async (entry) => {
      for (const [id, s] of all) if (s.entry === entry) all.delete(id);
    },
  };
}

/** The browser's store, or one in memory where IndexedDB is missing or refuses. */
export async function openStore(
  factory: IDBFactory | undefined = globalThis.indexedDB,
): Promise<SessionStore> {
  if (!factory) return memoryStore();
  try {
    return idbStore(await openDb(factory));
  } catch {
    return memoryStore();
  }
}
