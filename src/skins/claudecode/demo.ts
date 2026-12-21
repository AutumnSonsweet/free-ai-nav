// The demo project the prompt runs in, ~/projects/demo, and a shell that only looks at it: what
// shell mode runs. Nothing is ever changed; what would is refused as a shell refuses it.

import { FILES } from '../../data/project.ts';

export const CWD = '~/projects/demo';
const HOME = '/home/user';
export const ROOT = `${HOME}/projects/demo`;

/** Directories outside the project that exist, and what `ls` shows in them. */
const OUTSIDE: Readonly<Record<string, string[]>> = {
  '/': ['home', 'tmp'],
  '/tmp': [],
  '/home': ['user'],
  [HOME]: ['projects'],
  [`${HOME}/projects`]: ['demo'],
};

const ignored = (path: string) => path === '.env' || path.endsWith('.log');

export interface Printed {
  out: string;
  failed: boolean;
}
const ok = (out = ''): Printed => ({ out, failed: false });
const no = (out: string): Printed => ({ out, failed: true });

interface Place {
  kind: 'file' | 'dir' | 'outside' | 'none';
  /** From the project's root, or the whole path outside it. */
  path: string;
}

export class Demo {
  private readonly added: () => Record<string, string>;
  /** `added` gives the files written since, by path: the project's CLAUDE.md. */
  constructor(added: () => Record<string, string> = () => ({})) {
    this.added = added;
  }

  private files(): Record<string, string> {
    return { ...FILES, ...this.added() };
  }

  /** Every file and folder for the @ list, those at the top first; folders end in /. */
  list(respectIgnore: boolean): string[] {
    const files = Object.keys(this.files()).filter((f) => !respectIgnore || !ignored(f));
    const inside = files.filter((f) => f.includes('/'));
    const folders = [...new Set(inside.map((f) => f.slice(0, f.indexOf('/') + 1)))];
    return [
      ...files.filter((f) => !f.includes('/')).sort(),
      ...folders.sort().flatMap((d) => [d, ...inside.filter((f) => f.startsWith(d)).sort()]),
    ];
  }

  /** Where a path leads. */
  find(path: string): Place {
    const full = path.startsWith('~')
      ? HOME + path.slice(1)
      : path.startsWith('/')
        ? path
        : `${ROOT}/${path}`;
    const parts: string[] = [];
    for (const p of full.split('/')) {
      if (p === '..') parts.pop();
      else if (p && p !== '.') parts.push(p);
    }
    const abs = `/${parts.join('/')}`;
    if (abs === ROOT) return { kind: 'dir', path: '' };
    if (abs in OUTSIDE) return { kind: 'outside', path: abs };
    if (!abs.startsWith(`${ROOT}/`)) return { kind: 'none', path: abs };
    const inside = abs.slice(ROOT.length + 1);
    const files = Object.keys(this.files());
    if (files.includes(inside)) return { kind: path.endsWith('/') ? 'none' : 'file', path: inside };
    const folder = files.some((f) => f.startsWith(`${inside}/`));
    return { kind: folder ? 'dir' : 'none', path: inside };
  }

  /** Runs a line as bash would in the project, one command after another. */
  run(line: string): Printed {
    const out: string[] = [];
    let failed = false;
    let skip = false;
    for (const { text, next } of split(line)) {
      if (!skip) {
        const r = this.one(text);
        // Of what goes into a pipe, only the complaints are seen.
        if (r.out && (next !== '|' || r.failed)) out.push(r.out);
        failed = r.failed;
      }
      skip = next === '&&' ? failed : next === '||' ? !failed : false;
    }
    return { out: out.join('\n'), failed };
  }

  private one(text: string): Printed {
    const { args, to, open } = words(text);
    if (open) return no(`bash: unexpected EOF while looking for matching \`${open}'`);
    if (to === '') return no("bash: syntax error near unexpected token `newline'");
    if (to) return no(`bash: ${to}: Permission denied`);
    const [cmd = '', ...rest] = args;
    const paths = rest.filter((a) => !a.startsWith('-'));
    const flags = rest.filter((a) => /^-[a-zA-Z]+$/.test(a)).join('');
    switch (cmd) {
      case '':
      case 'true':
        return ok();
      case 'false':
        return no('');
      case 'pwd':
        return ok(ROOT);
      case 'echo':
        return ok(rest.join(' '));
      case 'whoami':
        return ok('user');
      case 'ls':
        return this.ls(paths, flags);
      case 'cat':
        return this.cat(paths);
      case 'cd': {
        const dir = paths[0] ?? '~';
        const { kind } = this.find(dir);
        if (kind === 'file') return no(`bash: cd: ${dir}: Not a directory`);
        return kind === 'none' ? no(`bash: cd: ${dir}: No such file or directory`) : ok();
      }
      case 'git':
        return this.git(rest);
      case 'rm':
      case 'rmdir':
      case 'touch':
      case 'mkdir':
      case 'mv':
      case 'cp':
        return this.refuse(cmd, paths);
    }
    if (!cmd.includes('/')) return no(`bash: ${cmd}: command not found`);
    const { kind } = this.find(cmd);
    if (kind === 'none') return no(`bash: ${cmd}: No such file or directory`);
    return no(`bash: ${cmd}: ${kind === 'file' ? 'Permission denied' : 'Is a directory'}`);
  }

  /** What is in a folder of the project, or outside it, hidden names only where asked for. */
  private names({ kind, path }: Place, hidden: boolean): string[] {
    if (kind === 'outside') return OUTSIDE[path] ?? [];
    const base = path && `${path}/`;
    const inside = Object.keys(this.files()).filter((f) => f.startsWith(base));
    const all = new Set(inside.map((f) => f.slice(base.length).split('/')[0] ?? ''));
    if (!path) all.add('.git');
    const plain = (n: string) => n.replace(/^\./, '').toLowerCase();
    const names = [...all]
      .filter((n) => hidden || !n.startsWith('.'))
      .sort((a, b) => (plain(a) < plain(b) ? -1 : 1));
    return hidden ? ['.', '..', ...names] : names;
  }

  private ls(paths: string[], flags: string): Printed {
    const rows: string[] = [];
    let failed = false;
    const asked = paths.length ? paths : ['.'];
    for (const p of asked) {
      const at = this.find(p);
      if (at.kind === 'none') {
        rows.push(`ls: cannot access '${p}': No such file or directory`);
        failed = true;
        continue;
      }
      const file = at.kind === 'file';
      const names = file ? [p] : this.names(at, flags.includes('a'));
      if (asked.length > 1 && !file) rows.push(`${p}:`);
      if (!flags.includes('l')) rows.push(names.join('  '));
      else
        for (const n of names) {
          const text = this.files()[file ? at.path : at.path ? `${at.path}/${n}` : n];
          const size = text === undefined ? 4096 : new TextEncoder().encode(text).length;
          const mode = text === undefined ? 'drwxr-xr-x 2' : '-rw-r--r-- 1';
          rows.push(`${mode} user user ${String(size).padStart(4)} Dec 14 09:26 ${n}`);
        }
    }
    return { out: rows.join('\n'), failed };
  }

  private cat(paths: string[]): Printed {
    const rows: string[] = [];
    let failed = false;
    for (const p of paths) {
      const { kind, path } = this.find(p);
      if (kind === 'file') rows.push((this.files()[path] ?? '').replace(/\n$/, ''));
      else {
        rows.push(`cat: ${p}: ${kind === 'none' ? 'No such file or directory' : 'Is a directory'}`);
        failed = true;
      }
    }
    return { out: rows.join('\n'), failed };
  }

  private git([verb = '', ...args]: string[]): Printed {
    const fresh = Object.keys(this.added());
    const status = `On branch main\n${
      fresh.length
        ? `Untracked files:\n  (use "git add <file>..." to include in what will be committed)\n${fresh
            .map((f) => `        ${f}`)
            .join(
              '\n',
            )}\n\nnothing added to commit but untracked files present (use "git add" to track)`
        : 'nothing to commit, working tree clean'
    }`;
    switch (verb) {
      case 'status':
        return ok(
          args.includes('-s') || args.includes('--short')
            ? fresh.map((f) => `?? ${f}`).join('\n')
            : status,
        );
      case 'commit':
        return no(status);
      case 'branch':
        return ok('* main');
      case 'log':
        return ok(
          args.includes('--oneline')
            ? '3f9c2ab Initial commit'
            : 'commit 3f9c2ab71d04e85c6b0a9f27c15be8d3406a7f12\nAuthor: user <user@localhost>\nDate:   Mon Dec 14 09:26:53 2026 +0800\n\n    Initial commit',
        );
      case 'diff':
      case 'remote':
      case 'tag':
        return ok();
      case 'push':
        return no('fatal: No configured push destination.');
      case 'add':
      case 'checkout':
      case 'merge':
      case 'mv':
      case 'rebase':
      case 'reset':
      case 'restore':
      case 'rm':
      case 'stash':
      case 'switch':
        return no(`fatal: Unable to create '${ROOT}/.git/index.lock': Permission denied`);
      default:
        return no(`git: '${verb}' is not a git command. See 'git --help'.`);
    }
  }

  /** What a command that would change files says when it may not. */
  private refuse(cmd: string, paths: string[]): Printed {
    const pair = cmd === 'mv' || cmd === 'cp';
    const [first, last] = [paths[0], paths.at(-1)];
    if (!first) return no(`${cmd}: missing ${pair || cmd === 'touch' ? 'file ' : ''}operand`);
    if (pair && paths.length < 2)
      return no(`${cmd}: missing destination file operand after '${first}'`);
    const missing = (p: string) => this.find(p).kind === 'none';
    const gone = 'No such file or directory';
    const says = (p: string) => {
      const why = missing(p) ? gone : 'Permission denied';
      switch (cmd) {
        case 'touch':
          return `touch: cannot touch '${p}': Permission denied`;
        case 'mkdir':
          return `mkdir: cannot create directory '${p}': ${missing(p) ? 'Permission denied' : 'File exists'}`;
        case 'rmdir':
          return `rmdir: failed to remove '${p}': ${why}`;
        case 'rm':
          return `rm: cannot remove '${p}': ${why}`;
        case 'cp':
          return missing(p)
            ? `cp: cannot stat '${p}': ${gone}`
            : `cp: cannot create regular file '${last}': Permission denied`;
        default:
          return missing(p)
            ? `mv: cannot stat '${p}': ${gone}`
            : `mv: cannot move '${p}' to '${last}': Permission denied`;
      }
    };
    return no((pair ? paths.slice(0, -1) : paths).map(says).join('\n'));
  }
}

/** A line cut at `&&`, `||`, `;` and `|` outside quotes, each part with what comes after it. */
function split(line: string): { text: string; next: string }[] {
  const parts: { text: string; next: string }[] = [];
  let text = '';
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const c = line.charAt(i);
    const next = quote ? undefined : /^(?:&&|\|\||[;|\n])/.exec(line.slice(i, i + 2))?.[0];
    if (next) {
      parts.push({ text, next });
      text = '';
      i += next.length - 1;
      continue;
    }
    if (quote ? c === quote : c === '"' || c === "'") quote = quote ? '' : c;
    text += c;
  }
  return [...parts, { text, next: '' }];
}

/**
 * A command's words with the quotes taken off; the file its output goes to, empty where none is
 * named; and a quote left open.
 */
/** The shell's variables, as they are on a computer like the one this one stands for. */
const VARS: Readonly<Record<string, string>> = {
  HOME,
  PWD: ROOT,
  USER: 'user',
  SHELL: '/bin/bash',
  LANG: 'en_US.UTF-8',
  TERM: 'xterm-256color',
  PATH: '/usr/local/bin:/usr/bin:/bin',
  '?': '0',
};
const filled = (text: string) =>
  text.replace(/^\$(?:\{(\w+)\}|(\w+|\?))/, (_, a, b) => VARS[a ?? b] ?? '');

function words(text: string): { args: string[]; to: string | null; open: string } {
  const args: string[] = [];
  let word: string | null = null;
  let quote = '';
  let to: string | null = null;
  const end = () => {
    if (word === null) return;
    if (to === '') to = word;
    else args.push(word);
    word = null;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i] as string;
    const named =
      c === '$' && quote !== "'" ? /^\$(?:\{\w+\}|\w+|\?)/.exec(text.slice(i, i + 80)) : null;
    if (named) {
      const value = filled(named[0]);
      if (value || quote) word = (word ?? '') + value;
      i += named[0].length - 1;
    } else if (quote ? c === quote : c === '"' || c === "'") {
      quote = quote ? '' : c;
      word ??= '';
    } else if (!quote && /\s/.test(c)) end();
    else if (!quote && c === '>') {
      end();
      to ??= '';
    } else word = (word ?? '') + c;
  }
  end();
  return { args, to, open: quote };
}
