// What the Claude Code prompt suggests as one types, after the docs (code.claude.com, 2026-12):
// “/” and a command's letters, “@” and a file's. Pure functions; the skin draws the list.

export interface Command {
  /** With the slash: /clear. */
  name: string;
  about: string;
  aliases?: readonly string[];
  /** What may follow the name: [name]. */
  args?: string;
}

/** The words of a name, split at the separators the menu ignores: plugin:do-thing → plugin, do, thing. */
const words = (name: string) => name.toLowerCase().split(/[:_-]+/);

/** Whether `q` is the start of the name or of a word within it, the separators aside. */
const begins = (name: string, q: string) => {
  const flat = q.toLowerCase().replace(/[:_-]+/g, '');
  const ws = words(name);
  return ws.some((_, k) => ws.slice(k).join('').startsWith(flat));
};

/** Slips of the keyboard between a and b: a letter changed, added or dropped, or two swapped. */
function slips(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  const at = (i: number, j: number) => d[i]?.[j] ?? Number.POSITIVE_INFINITY;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, at(i - 2, j - 2) + 1);
      (d[i] as number[])[j] = v;
    }
  return at(a.length, b.length);
}

export interface CommandMatch {
  list: Command[];
  /** Whether the top row is highlighted, so Enter runs it: the letters begin its name or alias. */
  sure: boolean;
}

/**
 * The commands for what follows a “/”. Those whose name or alias the letters begin are listed,
 * and then the top one is highlighted; otherwise close matches (a slip of a letter or two) stay
 * listed, none highlighted; none at all is an empty list.
 */
export function matchCommands(q: string, commands: readonly Command[]): CommandMatch {
  const bare = (n: string) => n.replace(/^\//, '');
  const named = commands.filter((c) => begins(bare(c.name), q));
  const other = commands.filter(
    (c) => !named.includes(c) && c.aliases?.some((n) => begins(bare(n), q)),
  );
  // By its own name before by another: /re is /rename, not /clear for its /reset.
  if (named.length + other.length) return { list: [...named, ...other], sure: true };
  // A slip or two from how the name starts: one for up to four letters, two for more.
  const t = q.toLowerCase();
  const most = t.length <= 4 ? 1 : 2;
  const close = (n: string) =>
    [t.length - 1, t.length, t.length + 1].some((k) => k > 0 && slips(t, n.slice(0, k)) <= most);
  const near = t
    ? commands.filter((c) => [c.name, ...(c.aliases ?? [])].some((n) => close(bare(n))))
    : [];
  return { list: near, sure: false };
}

/**
 * The demo project's files for what follows an “@”: names that begin with it first, then paths
 * that hold it. A folder written out in full lists what is in it.
 */
export function matchFiles(q: string, files: readonly string[]): string[] {
  const t = q.toLowerCase();
  if (t.endsWith('/')) files = files.filter((f) => f.toLowerCase() !== t);
  const base = (f: string) => f.replace(/\/$/, '').split('/').pop() ?? f;
  const first = files.filter(
    (f) => f.toLowerCase().startsWith(t) || base(f).toLowerCase().startsWith(t),
  );
  const then = files.filter((f) => !first.includes(f) && f.toLowerCase().includes(t));
  return [...first, ...then];
}

export interface Token {
  /** “/” or “@”; a path in shell mode has none. */
  mark: '/' | '@' | '';
  /** What follows the mark, up to the caret. */
  text: string;
  /** Where the token starts in the value, mark included. */
  from: number;
  /** Whether it starts the prompt: a command line rather than a command named mid-prompt. */
  lead: boolean;
}

/** The “/” or “@” word the caret is at the end of, if any. */
export function tokenAt(value: string, caret: number): Token | null {
  const before = value.slice(0, caret);
  const m = /(^|\s)([/@])([^\s/@]*|[^\s@]*)$/u.exec(before);
  if (!m) return null;
  const mark = m[2] as '/' | '@';
  const from = before.length - (m[3]?.length ?? 0) - 1;
  // A command takes no slash inside it; a path may.
  if (mark === '/' && m[3]?.includes('/')) return null;
  return { mark, text: m[3] ?? '', from, lead: mark === '/' && value.slice(0, from).trim() === '' };
}

/** In shell mode, the word at the caret if it is a path: one with a slash in it. */
export function pathAt(value: string, caret: number): Token | null {
  const word = /[^\s]*$/.exec(value.slice(0, caret))?.[0] ?? '';
  if (!/^[^/~]*\//.test(word)) return null;
  return { mark: '', text: word.replace(/^\.\//, ''), from: caret - word.length, lead: false };
}
