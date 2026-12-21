// What a topic knows. A note hangs on a word and is used only once that word has come up, in the
// message or in an earlier step. `as` says what it is good for; each way of thinking asks for its
// own kinds, so no two of them say the same thing about one word. In any text, {x} is the word
// the note was hung on, as it was written, {S} the subject of the question, and {a} {b} {it} {act}
// {form} {size} {ask} are what the reading has under those names.
import type { Sort, Want } from '../ways/read.ts';

export interface Hook {
  on: RegExp;
  /** Not when the message has these. */
  not?: RegExp;
  /** The kinds of question it can answer; left out, any. */
  want?: Want[];
  /** The sorts of subject it is true of; left out, any. */
  sort?: readonly Sort[];
  /** How the user seems to feel about what he tells. */
  mood?: 'good' | 'bad' | 'plain';
  /** Words it brings up, which later notes may hang on. */
  leaves?: string;
}

export interface Uses {
  /** The plain answer to what people ask of it: a sentence for ChatGPT, the gist for the others. */
  fact: { say: string; gist?: string };
  /** One more true thing about it, said flatly; what to look for when it is looked up. */
  more: { say: string; look?: string };
  /** ChatGPT. Where an answer does not hold, and the few words to add to it. */
  but: { title: string; doubt: string; add: string };
  /**
   * All but Gemini. Something to recommend, and what is wrong with it;
   * `on` is the sort of thing asked for.
   */
  item: { name: string; say: string; flaw?: string };
  /** Claude. How it would sound to bring the word up. */
  tone: { say: string };
  /** Claude. A name that may be too much to write out, and what it means. */
  term: { term: string; plain: string };
  /** Claude. A wrong belief, and what is so instead. */
  myth: { myth: string; truth: string };
  /** Claude. A comparison, and what it gets wrong. */
  image: { image: string; wrong: string };
  /** Gemini. Something counted or defined in several ways, and what follows from that. */
  split: { of: string; ways: string[]; so: string };
  /** DeepSeek. Somebody who might ask: the clue, what to tell them, what they ask next. */
  who: { who: string; clue: string; so: string; next: string };
  /** DeepSeek. A thought beside the point that still belongs. */
  aside: { say: string };
  /** Claude Code. A test run over cases: how many, how many fail, why, and the change made. */
  cases: { by: string; n: number; bad: number; why: string; fix: string };
  /** Claude Code. Something about it that can be worked out: what is worked out, and what comes of it. */
  run: { plan: string; code: string; out: string; so: string };
}

export type Use = keyof Uses;
export type NoteOf<A extends Use> = Hook & Uses[A] & { as: A };
export type Note = { [A in Use]: NoteOf<A> }[Use];

/**
 * One large subject. Its notes are used only for a message that is about it: `theme` holds the
 * words that name things of the subject, not words that merely turn up there (咸 is no reason to
 * talk of food).
 */
export interface Pack {
  name: string;
  theme: RegExp;
  not?: RegExp;
  notes: Note[];
}

/** What a way of thinking has to go by. */
export interface Topics {
  packs: Pack[];
  /** On words that turn up in any message: asked after the packs. */
  everyday: Note[];
  /** On the kind of question, or the sort of thing it is about, alone. */
  common: Note[];
}

/** note('but', /孩子/, { title, doubt, add }) */
export const note = <A extends Use>(as: A, on: RegExp, what: Uses[A] & Omit<Hook, 'on'>): Note =>
  ({ as, on, ...what }) as unknown as Note;

// The same in fewer words, for the topics: one function a use, what it says in order.
type Extra = Partial<Omit<Hook, 'on'>>;
const to = (want: Want | Want[] | undefined): Extra => (want ? { want: [want].flat() } : {});

/** The answer, its gist, the kinds of question it answers, and the words it brings up. */
export const fact = (
  on: RegExp,
  say: string,
  gist: string,
  want?: Want | Want[],
  leaves?: string,
) => note('fact', on, { say, gist, leaves, ...to(want) });
export const more = (on: RegExp, ...says: string[]) => says.map((say) => note('more', on, { say }));
export const but = (on: RegExp, title: string, doubt: string, add: string, x: Extra = {}) =>
  note('but', on, { title, doubt, add, ...x });
/** `ways` are parted by ；. */
export const split = (on: RegExp, of: string, ways: string, so: string, x: Extra = {}) =>
  note('split', on, { of, ways: ways.split('；'), so, ...x });
export const who = (
  on: RegExp,
  name: string,
  clue: string,
  so: string,
  next: string,
  x: Extra = {},
) => note('who', on, { who: name, clue, so, next, ...x });
export const aside = (on: RegExp, say: string, x: Extra = {}) => note('aside', on, { say, ...x });
export const tone = (on: RegExp, say: string, x: Extra = {}) => note('tone', on, { say, ...x });
export const term = (on: RegExp, name: string, plain: string) =>
  note('term', on, { term: name, plain });
export const myth = (on: RegExp, wrong: string, truth: string) =>
  note('myth', on, { myth: wrong, truth });
export const image = (on: RegExp, like: string, wrong: string) =>
  note('image', on, { image: like, wrong });
export const run = (on: RegExp, plan: string, code: string, out: string, so: string) =>
  note('run', on, { plan, code, out, so });
export const cases = (on: RegExp, by: string, n: number, bad: number, why: string, fix: string) =>
  note('cases', on, { by, n, bad, why, fix });

export const pack = (
  name: string,
  theme: RegExp,
  notes: (Note | Note[])[],
  not?: RegExp,
): Pack => ({ name, theme, notes: notes.flat(), not });
