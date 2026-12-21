// Runs a chat page: turns messages into thinking, shows it beat by beat, keeps chats, and puts a
// chat back as it was when the page opens again. It thinks as long as the page is open, in view or
// not: out of view nothing is done, and back in view what came meanwhile is made and shown at once.
// Closing the page stops it, as the stop button does, and opening it again does not go on.
import type { EntryId } from '../data/ids.ts';
import { findModel, MODELS, type Model, modelFor, saidOf, startModel } from '../data/models.ts';
import { helpFor, stillHelp } from '../engine/care.ts';
import type { Mind } from '../engine/run.ts';
import { clip } from '../engine/text.ts';
import type { BaseRender } from '../personas/common.ts';
import { keepSaid, said } from '../ways/said.ts';
import { needEnglish } from './english.ts';
import { isBlank } from './kit.ts';
import { type Log, newLog } from './log.ts';
import {
  dropGone,
  dropMark,
  dropName,
  goneMarks,
  MARK_EVERY,
  markGone,
  markName,
  markStep,
  markTime,
  markTurn,
  takeMarks,
} from './mark.ts';
import type { remake, TurnEvent, TurnPlayer } from './player.ts';
import type { Answers, Controls, SearchHit, SessionItem, Skin, SkinView } from './skin.ts';
import type { Session, SessionStore } from './store.ts';
import type { Stream } from './stream.ts';
import {
  type AnyPersona,
  type Branch,
  goesOn,
  newSeed,
  streamOf,
  type TurnRecord,
} from './turn.ts';
import { StepWindow } from './window.ts';

/** What a page thinks with. */
export interface Thinker {
  mind: Mind;
  TurnPlayer: typeof TurnPlayer;
  remake: typeof remake;
}

export interface Entry<R extends BaseRender> {
  id: EntryId;
  persona: AnyPersona<R>;
  skin: Skin<R>;
  /** Loads what it thinks with, once the page is up. */
  load: () => Promise<Thinker>;
}

export interface ControllerOptions {
  /** The clock; tests move it. */
  now?: () => number;
  /** Called with the chat now on the page, or null for a new one. */
  onOpen?: (id: string | null) => void;
  /** The model a new chat starts with, by name or label, if not the entry's first. */
  model?: string | null;
}

/** What `start` is given to open a new chat even when one is still thinking. */
export const NEW_CHAT = 'new';

/** A random id. crypto.randomUUID would need HTTPS; getRandomValues works anywhere. */
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

/**
 * How often a chat thinking saves how far it has been shown. Between saves, and where a page being
 * closed does not finish saving its stop, what mark.ts wrote says how far that was.
 */
const KEEP_EVERY = 2_000;

/**
 * How long a frame may spend making what is due, in ms. Behind, as when the page is back in view
 * after a while, it spends longer, and shows nothing new until it has caught up.
 */
const BUDGET = 6;
const CATCH_UP = 40;

/** Tries again, a little later each time, what may fail for a moment. */
async function retried<T>(load: () => Promise<T>): Promise<T> {
  for (const wait of [500, 2000, 5000]) {
    try {
      return await load();
    } catch {
      await new Promise((then) => setTimeout(then, wait));
    }
  }
  return load();
}

/** How much of a message a search shows before and after what it found. */
const BEFORE = 16;
const AFTER = 48;

/** Lower case, letter for letter, so that a match's place in it is its place in `s`. */
const fold = (s: string) =>
  s.replace(/\p{Lu}/gu, (c) => {
    const l = c.toLowerCase();
    return l.length === c.length ? l : c;
  });

/** A UTF-16 index moved off the second half of a surrogate pair. */
const whole = (s: string, i: number) => (/[\uDC00-\uDFFF]/.test(s[i] ?? '') ? i - 1 : i);

/** The words around a match, on one line, cut with … where the message goes on. */
function snippetOf(text: string, at: number, len: number): NonNullable<SearchHit['snippet']> {
  const flat = (s: string) => s.replace(/\s+/g, ' ');
  const from = Math.max(0, whole(text, at - BEFORE));
  const to = Math.min(text.length, whole(text, at + len + AFTER));
  return {
    before: (from > 0 ? '…' : '') + flat(text.slice(from, at)).trimStart(),
    match: flat(text.slice(at, at + len)),
    after: flat(text.slice(at + len, to)).trimEnd() + (to < text.length ? '…' : ''),
  };
}

/** Which answer to its question a turn is, where there is more than one. */
const answersOf = (t: TurnRecord): Answers | undefined =>
  t.others?.length ? { at: t.nth ?? 0, of: t.others.length + 1 } : undefined;

/** A turn on the page. */
interface Shown<R extends BaseRender> {
  record: TurnRecord;
  window: StepWindow<R>;
  status: string;
  /** Whether the heading has taken the loading mark's place. */
  headed: boolean;
  /** The newest step, still coming. */
  stream: Stream | null;
}

interface Live<R extends BaseRender> extends Shown<R> {
  /** None for a moment, where a message was sent before all had loaded. */
  player: TurnPlayer<R> | null;
  /** Steps on the page. */
  shown: number;
  /** What the heading is to say once what is queued is on the page. */
  next: string;
  /** How long it had thought when all that was due had last been made, in ms. */
  upTo: number;
  /** Whether more was due than a frame could make: it is being caught up with. */
  behind: boolean;
  /** Caught up with in the frame before: what came goes on the page in this one. */
  caught: boolean;
}

export class ChatController<R extends BaseRender> {
  private readonly root: HTMLElement;
  private readonly entry: Entry<R>;
  private readonly store: SessionStore;
  private readonly now: () => number;
  private readonly onOpen: (id: string | null) => void;
  private view!: SkinView<R>;
  private session: Session | null = null;
  private live: Live<R> | null = null;
  private model: Model;
  private sessions: Session[] = [];
  private raf = 0;
  private readonly ctl: Controls;
  /** The page's time: it moves on with the system clock, and never goes back. */
  private floor = 0;
  /** The system clock when `floor` last moved; null before the first reading. */
  private raw: number | null = null;
  /** Whether saving has failed, so the page has said chats will not be kept. */
  private unsaved = false;
  /** When the chat thinking last saved how far it had been shown, and last marked it. */
  private kept = 0;
  private marked = 0;
  /** Whether the chat holds turns from another tab that the page does not show yet. */
  private stale = false;
  /** Goes up with everything put on the page, so that a chat being read for it can tell. */
  private turned = 0;
  private thinker: Thinker | null = null;
  private loading: Promise<Thinker> | null = null;

  constructor(
    root: HTMLElement,
    entry: Entry<R>,
    store: SessionStore,
    options: ControllerOptions = {},
  ) {
    this.root = root;
    this.entry = entry;
    this.store = store;
    this.now = options.now ?? (() => Date.now());
    this.onOpen = options.onOpen ?? (() => {});
    this.model = findModel(entry.id, options.model ?? null) ?? startModel(entry.id);
    this.ctl = {
      submit: (text) => this.submit(text),
      retry: (turn) => this.retry(turn),
      answer: (turn, nth) => this.answer(turn, nth),
      stop: () => this.stop(),
      running: () => this.live !== null,
      fresh: () => this.fresh(),
      open: (id) => this.open(id),
      rename: (id, title) => this.rename(id, title),
      remove: (id) => this.remove(id),
      clearAll: () => this.clearAll(),
      pickModel: (label) => this.pickModel(label),
      search: (query) => this.search(query),
      chats: () => this.sessions,
      chat: () => this.session,
      recall: (chat) => this.store.recall(chat).catch(() => {}),
      rewind: (turn) => this.rewind(turn),
      sum: (from, to, whole, about) => this.sum(from, to, whole, about),
    };
  }

  /** Opens the page on the saved chat `id` (as after a reload), else on a new chat. */
  async start(id?: string | null): Promise<void> {
    try {
      this.sessions = await this.store.list(this.entry.id);
    } catch {
      this.sessions = [];
      this.unsaved = true;
    }
    if (this.store.durable) await this.finish();
    else this.unsaved = true;
    const session = this.sessions.find((s) => s.id === id);
    if (session) await this.restore(session);
    else this.mount();
    void this.ready().catch(() => {});
    // Another tab or a minimised window: it goes on. A closed page: it stops, and stays stopped.
    addEventListener('pagehide', () => this.stop());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.catchUp();
    });
  }

  /** What the page thinks with; asked for again where it could not be loaded. */
  private ready(): Promise<Thinker> {
    this.loading ??= retried(this.entry.load).then(
      (thinker) => {
        this.thinker = thinker;
        return thinker;
      },
      (failed) => {
        this.loading = null;
        throw failed;
      },
    );
    return this.loading;
  }

  /** Does what the page that was here before had no time to save. */
  private async finish(): Promise<void> {
    const later = (change: Promise<void>, then: () => void) => void change.then(then, () => {});
    const gone = goneMarks();
    this.sessions = this.sessions.filter((s) => !gone.has(s.id));
    for (const id of gone) later(this.store.remove(id), () => dropGone(id));
    for (const { session: s, mend } of takeMarks(this.entry.id, this.sessions)) {
      await this.ctl.recall(s);
      const last = s.turns.at(-1);
      if (last) last.log = mend(last.log);
      const name = s.title;
      later(this.put(s), () => {
        dropMark(s.id);
        dropName(s.id, name);
      });
    }
  }

  /** Back in view: takes in what other tabs have saved meanwhile. */
  private async catchUp(): Promise<void> {
    if (!this.store.durable || this.unsaved) return;
    const list = await this.store.list(this.entry.id).catch(() => null);
    if (!list || this.live) return;
    const here = this.session;
    const there = here && list.find((s) => s.id === here.id);
    this.sessions = list;
    if (!here) this.listSessions();
    // Deleted in another tab, it stays on the page until one leaves it.
    else if (!there) this.sessions = [here, ...list];
    else if (there.rev === here.rev) {
      this.sessions = list.map((s) => (s === there ? here : s));
      this.listSessions();
    } else await this.refresh(there);
  }

  private mount(): void {
    this.turned++;
    this.live = null;
    this.view?.dispose();
    this.view = this.entry.skin(this.root, this.entry.persona, this.ctl, {
      model: this.model,
      models: MODELS[this.entry.id].list,
    });
    if (this.unsaved) this.view.unsaved();
    this.listSessions();
  }

  /**
   * The time now, as the page counts it: never earlier than a time it has already used. Where the
   * system clock is set back, time stands still for a moment and then goes on from there.
   */
  private clock(): number {
    const raw = this.now();
    this.floor = Math.max(this.floor, this.raw === null ? raw : this.floor + raw - this.raw);
    this.raw = raw;
    return this.floor;
  }

  /** How long the turn on the page has thought by now. */
  private elapsed({ record }: Shown<R>): number {
    return this.clock() - record.startedAt;
  }

  private submit(text: string): void {
    if (isBlank(text)) return;
    // What somebody in danger gets is a reply, at once, whatever was being thought about.
    const read = this.read(text);
    const reply =
      helpFor(read) ?? (this.session?.turns.some((t) => t.reply) ? stillHelp(read) : null);
    if (reply) this.stop();
    const live = this.live;
    if (live) {
      // Whatever was due is shown first; reading the message is the next thing the thinking does.
      // Still being caught up with, it is read once all before it has been made.
      const ms = this.elapsed(live);
      if (live.player && !live.behind) {
        live.player.nudge(text, ms, (e) => this.queue(live, e));
        live.window.user(text);
        this.show(live);
        markStep(this.session as Session);
      } else live.record.nudges.push({ text, at: ms });
      this.touch();
      this.view.refreshSend();
      return;
    }
    const at = this.clock();
    if (!this.session) {
      this.session = {
        id: newId(),
        entry: this.entry.id,
        title: text,
        createdAt: at,
        updatedAt: at,
        model: this.model.label,
        turns: [],
      };
      this.sessions.unshift(this.session);
    }
    const { turns } = this.session;
    const before = turns.at(-1);
    turns.push({
      ...this.record(text, at),
      ...(reply ? { reply, stop: { step: 0, ms: 0 } } : goesOn(read, before) && { goesOn: true }),
    });
    this.begin(turns.length - 1);
  }

  /** A message as it is read: in the terminal, a command stands for what it asks. */
  private read(text: string): string {
    return this.entry.persona.expand?.(text) ?? text;
  }

  /** A turn about to start. */
  private record(text: string, at: number): TurnRecord {
    const setup = this.view.setup?.(text);
    return {
      text,
      seed: newSeed(),
      startedAt: at,
      model: saidOf(this.model),
      ...(setup && { setup }),
      nudges: [],
      stop: null,
    };
  }

  /** Puts turn `k`, the last of the chat, on the page and sets it thinking, unless it is replied to. */
  private begin(k: number): void {
    const { turns } = this.session as Session;
    const record = turns[k] as TurnRecord;
    this.turned++;
    this.view.user(record.text, record.setup);
    if (record.reply) this.view.reply(record.reply);
    else {
      this.view.begin(k);
      const live: Live<R> = {
        ...this.blank(record),
        player: null,
        shown: 0,
        next: '',
        upTo: 0,
        behind: false,
        caught: false,
      };
      this.live = live;
      const wake = ({ TurnPlayer, mind }: Thinker) => {
        if (this.live === live)
          live.player = new TurnPlayer(turns, k, this.entry.persona, mind, said(this.entry.id));
      };
      // A message in English waits for the English way of thinking, the first time.
      const en = needEnglish(turns.slice(0, k + 1).map((t) => this.read(t.text)));
      if (this.thinker && !en) wake(this.thinker);
      else
        void Promise.all([this.ready(), en]).then(
          ([t]) => wake(t),
          () => {},
        );
    }
    this.touch();
    this.view.refreshSend();
    this.loop();
  }

  private blank(record: TurnRecord): Shown<R> {
    const window = new StepWindow(this.view);
    return { record, window, status: '', headed: false, stream: null };
  }

  private stop(): void {
    const live = this.live;
    if (!live) return;
    if (live.player) {
      // Out of view, or not caught up yet, it stops where the page had got to: on a page closed
      // while out of view, what is shown and the time it says it took agree.
      const away = live.behind || document.visibilityState === 'hidden';
      if (live.behind || live.caught) this.show(live);
      live.player.stop(away ? live.upTo : this.elapsed(live));
    } else {
      const ms = this.elapsed(live);
      live.record.log = newLog(0, said(this.entry.id), { step: 0, on: '' });
      live.record.stop = { step: 0, ms: Math.max(ms, live.record.nudges.at(-1)?.at ?? 0) };
    }
    const { stop } = live.record;
    if (this.session && stop && this.store.durable) markTime(this.session, stop.ms, stop);
    this.live = null;
    this.halt(live);
    this.view.refreshSend();
    this.touch();
  }

  /** Shows a turn stopped: what had come by then stays, half a sentence too. */
  private halt(turn: Shown<R>): void {
    // The time shown is the stop's, as a reload will show it.
    const ms = turn.record.stop?.ms ?? 0;
    turn.stream?.paint(ms);
    this.head(turn, ms);
    if (!turn.headed) this.view.think();
    this.view.head(ms, '', false);
    this.view.stopped(answersOf(turn.record));
    this.view.stick();
  }

  /**
   * Answers turn `turn` again in its place: the question as first sent, not a message sent while
   * it thought. The answer it had is kept, with the turns that followed it, for `answer` to bring
   * back. One still thinking is stopped first.
   */
  private retry(turn: number): void {
    const session = this.session;
    const was = session?.turns[turn];
    if (!session || !was) return;
    this.stop();
    const others = this.setAside(session, turn);
    session.turns.push({
      ...this.record(was.text, this.clock()),
      ...(was.goesOn && { goesOn: true }),
      ...(was.history && { history: was.history }),
      prior: was.log?.made ?? { step: was.stop?.step ?? 0, on: '' },
      nth: others.length,
      others,
    });
    this.view.cut(turn);
    this.begin(turn);
  }

  /** Shows answer `nth` to turn `turn`'s question, and what was said after it. */
  private answer(turn: number, nth: number): void {
    const session = this.session;
    const branch = session?.turns[turn]?.others?.find((b) => b.nth === nth);
    if (!session || !branch) return;
    this.stop();
    const others = this.setAside(session, turn).filter((b) => b.nth !== nth);
    const [first, ...rest] = branch.turns;
    if (!first) return;
    session.turns.push({ ...first, nth, others }, ...rest);
    this.view.cut(turn);
    this.draw(session, turn);
    this.touch();
    this.view.refreshSend();
  }

  /** Takes turn `turn` and those after it off the chat; gives every answer to it, by their order. */
  private setAside(session: Session, turn: number): Branch[] {
    const [was, ...after] = session.turns.splice(turn);
    const { others = [], nth = 0, ...bare } = was as TurnRecord;
    return [...others, { nth, turns: [bare, ...after] }].sort((a, b) => a.nth - b.nth);
  }

  /** A new chat; one still thinking is stopped first, as on leaving the page. */
  private fresh(): void {
    this.stop();
    this.session = null;
    this.mount();
  }

  private open(id: string): void {
    const session = this.sessions.find((s) => s.id === id);
    if (!session || session === this.session) return;
    this.stop();
    void this.restore(session);
  }

  /**
   * Shows a saved chat as it was. A turn saved still thinking (the page closed before its stop
   * was kept) is stopped where it was last saved.
   */
  private async restore(session: Session): Promise<void> {
    if (session.turns.some((t) => !t.log && !t.reply)) {
      const turned = ++this.turned;
      await this.ctl.recall(session);
      // Something else was opened or sent meanwhile.
      if (turned !== this.turned) return;
    }
    if (session.turns.some((t) => !t.log && !t.reply)) await this.ready().catch(() => {});
    this.stale = false;
    this.session = session;
    // A model since removed gives way to the one that replaced it, or the entry's first.
    this.model = modelFor(this.entry.id, session.model);
    session.model = this.model.label;
    // Nothing is shown earlier than what was shown before.
    this.clock();
    for (const t of session.turns)
      this.floor = Math.max(
        this.floor,
        t.startedAt + (t.stop?.ms ?? t.nudges.at(-1)?.at ?? 0),
        t.stop ? 0 : session.updatedAt,
      );
    this.mount();
    this.draw(session, 0);
    this.view.refreshSend();
  }

  /** Shows a chat another tab has added to, with what is being typed here left as it is. */
  private async refresh(session: Session): Promise<void> {
    const box = () => this.root.querySelector('textarea');
    const draft = box()?.value ?? '';
    await this.restore(session);
    const input = box();
    if (!input || !draft) return;
    input.value = draft;
    input.dispatchEvent(new Event('input'));
  }

  /** Puts the turns of a chat from `from` on back on the page, each as it was left. */
  private draw(session: Session, from: number): void {
    session.turns.forEach((record, k) => {
      if (k < from) return;
      const summed = session.summed?.find((s) => k >= s.from && k < s.to);
      if (summed) {
        if (k === summed.from) this.view.summed?.(summed.whole ?? false, summed.about);
        return;
      }
      this.view.user(record.text, record.setup);
      // Asked before this page knew what to reply, it is not thought about again.
      const reply = record.reply ?? helpFor(this.read(record.text));
      if (reply) {
        this.view.reply(reply);
        if (record.reply && record.stop) return;
        record.reply = reply;
        record.stop ??= { step: 0, ms: 0 };
        this.save(session);
        return;
      }
      this.view.begin(k);
      const ms = record.stop?.ms ?? Math.max(0, session.updatedAt - record.startedAt);
      const { persona } = this.entry;
      const made = !record.log;
      // Saved without what it showed, it is thought again.
      if (made) this.thinker?.remake(session.turns, k, persona, this.thinker.mind, ms);
      record.log ??= newLog(0, [], { step: 0, on: '' });
      const log = record.log as Log<R>;
      const stopped = record.stop !== null;
      record.stop ??= { step: log.made.step, ms: Math.max(ms, log.last?.at ?? 0) };
      if (made || !stopped) this.save(session);
      const turn = this.blank(record);
      if (!this.view.inlineUsers) for (const n of record.nudges) this.view.user(n.text);
      turn.window.load(log);
      for (const op of log.ops) if (op.kind === 'beat') turn.status = op.r.status;
      turn.stream = streamOf(record, persona, turn.window.sync('again'));
      this.halt(turn);
    });
  }

  /** Goes back to before turn `turn`; before the first, the chat is gone. */
  private rewind(turn: number): void {
    const session = this.session;
    if (!session?.turns[turn]) return;
    this.stop();
    if (turn === 0) {
      this.remove(session.id);
      return;
    }
    session.turns.length = turn;
    session.summed = session.summed?.filter((s) => s.to <= turn);
    this.redraw(session);
  }

  private sum(from: number, to: number, whole = false, about?: string): void {
    const session = this.session;
    if (!session || from < 0 || to <= from || to > session.turns.length) return;
    this.stop();
    const kept = (session.summed ?? []).filter((s) => s.to <= from || s.from >= to);
    session.summed = [...kept, { from, to, ...(whole && { whole }), ...(about && { about }) }].sort(
      (a, b) => a.from - b.from,
    );
    this.redraw(session);
  }

  /** Saves a chat whose turns have changed, and shows it again. */
  private redraw(session: Session): void {
    this.touch();
    void this.restore(session);
  }

  /** The heading: what it is on now, once the thinking has started. */
  private head(turn: Shown<R>, ms: number): void {
    if (!turn.headed && ms >= (turn.record.log?.heading ?? Number.POSITIVE_INFINITY)) {
      turn.headed = true;
      this.view.think();
    }
    this.view.head(ms, turn.status, true);
  }

  /** Puts what is queued on the page; the newest step, if it is new, comes over time. */
  private show(live: Live<R>): void {
    live.status = live.next;
    const steps = live.window.count;
    if (steps === live.shown) {
      live.window.sync();
      return;
    }
    live.shown = steps;
    live.stream?.finish();
    live.stream = streamOf(live.record, this.entry.persona, live.window.sync('live'));
  }

  private queue(live: Live<R>, e: TurnEvent<R>): void {
    if (e.kind === 'nudge') live.window.user(e.text);
    else {
      live.window.beat(e.r, e.beat.at);
      live.next = e.r.status;
    }
  }

  private loop(): void {
    if (this.live && !this.raf)
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        this.frame();
        this.loop();
      });
  }

  private frame(): void {
    const live = this.live;
    if (!live) return;
    const vt = this.elapsed(live);
    let due = 0;
    const emit = (e: TurnEvent<R>) => {
      due++;
      this.queue(live, e);
    };
    const was = live.behind || live.caught;
    if (live.player) {
      const done = live.player.advance(vt, emit, live.behind ? CATCH_UP : BUDGET);
      if (done) live.upTo = vt;
      live.caught = done && live.behind;
      live.behind = !done;
    }
    // The time goes on meanwhile. What came is put on the page in one go once it is all there, in
    // the next frame: one that has not been spent making it.
    if (live.behind || live.caught) {
      this.head(live, vt);
      return;
    }
    const fresh = due > 0 || was;
    if (fresh) this.show(live);
    const more = live.stream?.paint(vt);
    this.head(live, vt);
    // Follows what this frame wrote, the last letters of a line included.
    if (fresh || more) this.view.stick();
    if (fresh) this.keepStep(live);
    else if (more) this.markTime(vt);
  }

  /** Marks how far the words coming now have been shown; light enough to do while they come. */
  private markTime(ms: number): void {
    const at = this.clock();
    if (!this.session || !this.store.durable || at - this.marked < MARK_EVERY) return;
    this.marked = at;
    markTime(this.session, ms);
  }

  private pickModel(label: string): void {
    const model = findModel(this.entry.id, label);
    if (!model) return;
    this.model = model;
    this.view.model(model);
    if (this.session) {
      this.session.model = model.label;
      this.save(this.session);
    }
  }

  private rename(id: string, title: string): void {
    const session = this.sessions.find((s) => s.id === id);
    if (!session || isBlank(title)) return;
    const name = title.trim();
    session.title = name;
    if (this.store.durable) markName(id, name);
    this.keep(this.put(session).then(() => dropName(id, name)));
    this.listSessions();
  }

  private remove(id: string): void {
    this.sessions = this.sessions.filter((s) => s.id !== id);
    this.forget([id], this.store.remove(id));
    if (this.session?.id === id) this.drop();
    else this.listSessions();
  }

  private clearAll(): void {
    const ids = this.sessions.map((s) => s.id);
    this.sessions = [];
    this.forget(ids, this.store.clear(this.entry.id));
    this.drop();
  }

  /** Waits for chats to be deleted; a page left before that does it when it next opens. */
  private forget(ids: string[], change: Promise<void>): void {
    if (this.store.durable) ids.forEach(markGone);
    this.keep(change.then(() => ids.forEach(dropGone)));
  }

  /** A new chat in place of one just deleted, which is not saved again on the way out. */
  private drop(): void {
    this.live = null;
    this.session = null;
    this.mount();
  }

  /** Saves the current chat and moves it to the top. */
  private touch(): void {
    const session = this.session;
    if (!session) return;
    session.updatedAt = this.clock();
    if (this.live && this.store.durable) markTurn(session);
    this.sessions = [session, ...this.sessions.filter((s) => s !== session)];
    this.save(session);
    this.listSessions();
  }

  /** Saves the step that has come, and what has been said; the chat, every few seconds at most. */
  private keepStep(live: Live<R>): void {
    const session = this.session;
    const at = this.clock();
    if (!session) return;
    if (this.store.durable) markStep(session);
    if (live.player) keepSaid(this.entry.id, live.player.said);
    if (at - this.kept < KEEP_EVERY) return;
    this.kept = at;
    session.updatedAt = at;
    this.save(session);
  }

  private save(session: Session): void {
    this.keep(this.put(session));
  }

  /** Saves a chat, and shows what another tab had added to it, once nothing is thinking. */
  private async put(session: Session): Promise<void> {
    const changed = await this.store.put(session);
    // (Deleted in another tab and gone on with in this one, it is kept.)
    if (this.sessions.includes(session)) dropGone(session.id);
    if (this.session !== session) return;
    if (changed) this.stale = true;
    if (!this.live) {
      dropMark(session.id);
      if (this.stale) void this.refresh(session);
    }
  }

  /**
   * Waits on a change to the store. If it fails (storage full or blocked, or the site's data
   * cleared while the page is open), the page says once that chats will not be kept, and goes on
   * working until it closes.
   */
  private keep(change: Promise<void>): void {
    change.catch(() => {
      if (this.unsaved) return;
      this.unsaved = true;
      this.view.unsaved();
    });
  }

  /** Redraws the list of chats, and tells who asked which one is on the page. */
  private itemOf(s: Session): SessionItem {
    return {
      id: s.id,
      title: clip(s.title, 80),
      name: s.title,
      updatedAt: s.updatedAt,
      current: s === this.session,
      named: s.title !== s.turns[0]?.text,
    };
  }

  private listSessions(): void {
    this.onOpen(this.session?.id ?? null);
    this.view.sessions(this.sessions.map((s) => this.itemOf(s)));
  }

  /** Chats whose name, or a message sent in them, holds `query`, case aside; newest first. */
  private search(query: string): SearchHit[] {
    const q = fold(query.trim());
    if (!q) return this.sessions.map((s) => this.itemOf(s));
    const hits: SearchHit[] = [];
    for (const s of this.sessions) {
      if (fold(s.title).includes(q)) {
        hits.push(this.itemOf(s));
        continue;
      }
      for (const text of s.turns.flatMap((t) => [t.text, ...t.nudges.map((n) => n.text)])) {
        const at = fold(text).indexOf(q);
        if (at < 0) continue;
        hits.push({ ...this.itemOf(s), snippet: snippetOf(text, at, q.length) });
        break;
      }
    }
    return hits;
  }
}
