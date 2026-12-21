// The shapes what it says for itself is put in: a check is one step, what it looks at, why, what it
// finds, and what that leaves open. A line is the chain of checks over one matter. Clauses carry no
// full stop; the personas build the sentences.

/** v: the verb, o: what is checked, why, find: what was found, but: what is still open. */
export interface Clauses {
  v: string;
  o: string;
  why: string;
  find: string;
  but: string;
  /** What it looks up on the web for it; nothing is really looked up. */
  search?: { query: string; n: number };
}

export type Check = () => Clauses;

/** An answer it nearly gives, and why it takes that one back. */
interface Draft {
  draft: string;
  retract: string;
}

/** A further round on one matter: why it cannot answer before looking, and what it looks at. */
export interface Group {
  name: string;
  hook: string;
  checks: Check[];
}

/**
 * What it thinks of a matter not to be played with. It goes over this alone, without counting
 * anything or looking twice, and every page puts it plainly.
 */
export interface Line {
  /** What the thinking is about. */
  name: string;
  /** One clause on what the user wants. */
  gist: string;
  /** Two things the user may be after. */
  guess: [string, string];
  first: Check[];
  more: Group[];
  drafts: Draft[];
}

/** Shorthand for writing a check's clauses on one line. */
export const ck = (
  v: string,
  o: string,
  why: string,
  find: string,
  but: string,
  search?: Clauses['search'],
): Clauses => ({ v, o, why, find, but, ...(search && { search }) });
