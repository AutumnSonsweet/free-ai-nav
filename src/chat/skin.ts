// The contract between the chat controller and the five skins. Each skin draws its own product's
// page; the controller decides what happens and when.
import type { Model } from '../data/models.ts';
import type { BaseRender, Persona } from '../personas/common.ts';
import type { Session } from './store.ts';
import type { Setup } from './turn.ts';

/** What a skin may ask the controller to do. */
export interface Controls {
  submit(text: string): void;
  /** Answers turn number `turn` (from 0) again in its place; the answer it had is kept. */
  retry(turn: number): void;
  /** Shows answer number `nth` (from 0) to turn number `turn`, with what followed it. */
  answer(turn: number, nth: number): void;
  stop(): void;
  running(): boolean;
  /** A new chat. */
  fresh(): void;
  /** Opens a saved chat. */
  open(id: string): void;
  rename(id: string, title: string): void;
  remove(id: string): void;
  /** Deletes every chat of this entry. */
  clearAll(): void;
  pickModel(label: string): void;
  /** This entry's chats whose name or sent messages hold `query`, newest first; all for none. */
  search(query: string): SearchHit[];
  /** This entry's chats as saved, newest first, and the one on the page; to read, not to change. */
  chats(): readonly Session[];
  chat(): Session | null;
  /** Reads what a saved chat showed into it; until then its turns have only their messages. */
  recall(chat: Session): Promise<void>;
  /** Takes turn number `turn` and all after it off the chat. */
  rewind(turn: number): void;
  /** Puts a summary in place of the turns from `from` up to, not including, `to`. */
  sum(from: number, to: number, whole?: boolean, about?: string): void;
}

/** Which of a question's answers is on the page, from 0, and how many there are. */
export interface Answers {
  at: number;
  of: number;
}

export interface SessionItem {
  id: string;
  /** The name to show, cut to fit a list. */
  title: string;
  /** The whole name, to edit. */
  name: string;
  updatedAt: number;
  current: boolean;
  /** Whether it was given a name, rather than going by its first message. */
  named: boolean;
}

/** A chat a search found, with the words around the match where it is in a message, not the name. */
export interface SearchHit extends SessionItem {
  snippet?: { before: string; match: string; after: string };
}

/**
 * One part of a step, shown when its turn comes: a part that comes whole, text written into a
 * node a few characters at a time, or both. With text and no node, the time is taken all the same.
 */
export interface Cue {
  /** Puts it on the page. */
  show?: () => void;
  node?: Node;
  text?: string;
  /** Runs once it is all there. */
  after?: () => void;
  /** It comes a moment after the part before it, or as long after as a tool takes to answer. */
  wait?: 'moment' | 'tool';
}

export interface SkinView<R extends BaseRender> {
  /** Repaints the send button: send, stop, or idle. */
  refreshSend(): void;
  user(text: string, setup?: Setup): void;
  /** The reply to turn number `turn` (from 0) is waited for: the product's loading mark shows. */
  begin(turn: number): void;
  /** The thinking's heading takes the loading mark's place. */
  think(): void;
  /** Every frame while thinking, and once more when it stops. */
  head(ms: number, status: string, running: boolean): void;
  /**
   * Shows one beat, and says what of it comes over time. `replay` is for beats shown again after
   * a fold or a reload: no answer is typed and taken back, and passing notices stay away.
   */
  step(r: R, replay: boolean): Cue[];
  /** Clears the steps shown so far, leaving a line that n steps over `ms` were folded. */
  fold(n: number, ms: number): void;
  /** The turn is stopped; `answers` where the question was answered more than once. */
  stopped(answers?: Answers): void;
  /** A plain reply to the last message, as paragraphs, at once: nothing is thought or to be stopped. */
  reply(paragraphs: readonly string[]): void;
  /** Takes turn number `turn`, from its question on, and all after it off the page. */
  cut(turn: number): void;
  /** Scrolls to the end, unless the user scrolled up. */
  stick(): void;
  /** The saved chats of this entry, newest first. */
  sessions(list: SessionItem[]): void;
  /** The model picked for the next reply. */
  model(model: Model): void;
  /** What is set on the page now, to go with a message being sent. */
  setup?(text: string): Setup;
  /** A summary stands here for some of the chat. */
  summed?(whole: boolean, about?: string): void;
  /** Says, once, that chats on this page will not be kept. */
  unsaved(): void;
  /** Lets go of what it set up outside its own nodes, before another view replaces it. */
  dispose(): void;
  /**
   * Whether messages sent during thinking appear among the steps (a terminal) rather than as
   * bubbles of their own; if so, folding hides them with the steps around them.
   */
  readonly inlineUsers?: boolean;
}

interface SkinOptions {
  /** The model a reply would use now. */
  model: Model;
  /** Every model of this entry, in the picker's order; the skin shows what its picker offers. */
  models: readonly Model[];
}

export type Skin<R extends BaseRender> = (
  root: HTMLElement,
  // biome-ignore lint/suspicious/noExplicitAny: a persona's store type is its own business
  persona: Persona<R, any>,
  ctl: Controls,
  options: SkinOptions,
) => SkinView<R>;
