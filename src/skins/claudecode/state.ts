// What the terminal keeps: settings and prompt history, in this browser for every session, and
// what lasts only while the page is open, across /clear and /resume.
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export type Effort = (typeof EFFORTS)[number];
/** What the models start at. */
export const USUAL: Effort = 'medium';

export const THEMES = [
  'auto',
  'dark',
  'light',
  'dark-daltonized',
  'light-daltonized',
  'dark-ansi',
  'light-ansi',
] as const;
export type Theme = (typeof THEMES)[number];

/** The permission modes in the order Shift+Tab cycles them, by their names in the settings. */
export const MODES = ['default', 'acceptEdits', 'plan', 'auto'] as const;
type Mode = (typeof MODES)[number];

export interface Saved {
  theme: Theme;
  /** Null: whatever the model starts at. */
  effort: Effort | null;
  /** The label of the model new sessions start with; null for the usual one. */
  model: string | null;
  mode: Mode;
  tips: boolean;
  /** Whether the spinner holds still. */
  still: boolean;
  verbose: boolean;
  gitignore: boolean;
  allow: string[];
  deny: string[];
  dirs: string[];
  /** The memory files written with /memory, by path. */
  memory: Record<string, string>;
  /** Prompts sent, oldest first. */
  history: string[];
}

const KEY = 'free-ai-nav:claudecode';
/** How many prompts the history keeps. */
const HISTORY = 200;

const oneOf = <X extends string>(xs: readonly X[], x: unknown): x is X => xs.includes(x as X);
const texts = (x: unknown) =>
  Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [];

/** The settings in this browser; the usual ones for any that are missing or unreadable. */
function read(): Saved {
  let x: Partial<Record<keyof Saved, unknown>> = {};
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (typeof kept === 'object' && kept !== null) x = kept;
  } catch {}
  const memory = typeof x.memory === 'object' && x.memory !== null ? x.memory : {};
  return {
    theme: oneOf(THEMES, x.theme) ? x.theme : 'dark',
    effort: oneOf(EFFORTS, x.effort) ? x.effort : null,
    model: typeof x.model === 'string' ? x.model : null,
    mode: oneOf(MODES, x.mode) ? x.mode : 'default',
    tips: x.tips !== false,
    still: x.still === true,
    verbose: x.verbose === true,
    gitignore: x.gitignore !== false,
    allow: texts(x.allow),
    deny: texts(x.deny),
    dirs: texts(x.dirs),
    memory: Object.fromEntries(
      Object.entries(memory).filter((e): e is [string, string] => typeof e[1] === 'string'),
    ),
    history: texts(x.history),
  };
}

/** The model picked as the default for new sessions, if one was. */
export const defaultModel = () => read().model;

export class State {
  readonly saved = read();
  mode: Mode = this.saved.mode;
  /** Whether the mode shows: once Shift+Tab was pressed, or where it is not the usual one. */
  cycled = this.mode !== 'default';
  /** The effort picked for this visit alone. */
  private once: Effort | null = null;
  /** What the input holds when the next view comes up. */
  draft = '';
  stash = '';
  /** Whether the next view opens on the list of chats: the one on the page was deleted from it. */
  resuming = false;
  /** Commands waiting for the turn to end, oldest first. */
  queue: string[] = [];
  readonly openedAt = Date.now();
  /** Files exported since the page opened, by name. */
  readonly exported = new Set<string>();

  get effort(): Effort {
    return this.once ?? this.saved.effort ?? USUAL;
  }

  get auto() {
    return this.once === null && this.saved.effort === null;
  }

  /** Sets the effort, and says whether it was kept as the default: max never is. */
  setEffort(level: Effort | null, keep: boolean): boolean {
    const kept = keep && level !== 'max';
    this.once = kept ? null : level;
    if (kept) this.set({ effort: level });
    return kept;
  }

  cycle() {
    this.mode = MODES[(MODES.indexOf(this.mode) + 1) % MODES.length] ?? 'default';
    this.cycled = true;
  }

  /** Keeps a prompt; the same one twice running is one entry. */
  remember(text: string) {
    const { history } = this.saved;
    if (history.at(-1) !== text) this.set({ history: [...history, text].slice(-HISTORY) });
  }

  set(change: Partial<Saved>) {
    Object.assign(this.saved, change);
    try {
      localStorage.setItem(KEY, JSON.stringify(this.saved));
    } catch {}
  }
}

const states = new WeakMap<HTMLElement, State>();

/** The one state of the page drawn in `root`. */
export function stateOf(root: HTMLElement): State {
  const s = states.get(root) ?? new State();
  states.set(root, s);
  return s;
}
