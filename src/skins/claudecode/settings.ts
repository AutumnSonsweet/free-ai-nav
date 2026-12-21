// The Settings dialog: /status, /config, /usage and /stats are its tabs. The numbers are counted
// from the chats in this browser.
import { ACCOUNT, el, shortDur } from '../../chat/kit.ts';
import type { Session } from '../../chat/store.ts';
import { clip } from '../../engine/text.ts';
import { ROOT } from './demo.ts';
import { modelNamed, modelPicker, setModel, themePicker } from './pickers.ts';
import { type Dialog, dim, field, gap, menu, type Tip, tabs } from './screen.ts';
import { MODES, THEMES } from './state.ts';
import { apiName, count, spent, type Term, tell, tokensIn, unsummed } from './term.ts';
import { T, VERSION } from './text.ts';

/** A setting of /config: its key for `/config key=value`, and what it may be. */
interface Item {
  key: string;
  label: string;
  options: (t: Term) => readonly string[];
  get: (t: Term) => string;
  set: (t: Term, value: string) => void;
  /** Opens a picker of its own rather than going to the next option. */
  open?: (t: Term) => Dialog;
  /** How a value reads in the dialog. */
  read?: (value: string) => string;
}

const L = T.settings.labels;
const toggle = (key: string, name: 'tips' | 'still' | 'verbose' | 'gitignore'): Item => ({
  key,
  label: L[name],
  options: () => ['true', 'false'],
  get: (t) => String(t.state.saved[name]),
  set: (t, v) => t.state.set({ [name]: v === 'true' }),
});

/** Every setting; each takes effect at once. */
export const ITEMS: readonly Item[] = [
  toggle('spinnerTipsEnabled', 'tips'),
  toggle('prefersReducedMotion', 'still'),
  toggle('verbose', 'verbose'),
  {
    key: 'permissions.defaultMode',
    label: L.mode,
    options: () => MODES,
    get: (t) => t.state.saved.mode,
    set: (t, v) => t.state.set({ mode: MODES.find((m) => m === v) ?? 'default' }),
    read: (v) => T.settings.modes[v as (typeof MODES)[number]],
  },
  toggle('respectGitignore', 'gitignore'),
  {
    key: 'theme',
    label: L.theme,
    options: () => THEMES,
    get: (t) => t.state.saved.theme,
    set: (t, v) => t.state.set({ theme: THEMES.find((x) => x === v) ?? 'dark' }),
    open: themePicker,
    read: (v) => T.theme.names[v as (typeof THEMES)[number]],
  },
  {
    key: 'model',
    label: L.model,
    options: (t) => t.models.map((m) => apiName(m).replace(/^claude-/, '')),
    get: (t) => t.model().label,
    set(t, v) {
      const m = modelNamed(t.models, v, t.model());
      if (m) setModel(t, m, true);
    },
    open: modelPicker,
  },
];

/** `/config key=value …`, and `/config --help`. */
export function configure(t: Term, args: string) {
  if (args === '--help')
    return t.answer(
      T.settings.usage,
      ...ITEMS.map((i) => `${i.key.padEnd(24)} ${i.options(t).join(', ')}`),
    );
  for (const pair of args.split(/\s+/)) {
    const eq = pair.indexOf('=');
    if (eq < 1) return t.fail(T.settings.usage);
    const [key, value] = [pair.slice(0, eq), pair.slice(eq + 1)];
    const item = ITEMS.find((i) => i.key === key);
    if (!item) return t.fail(T.settings.unknown(key));
    const options = item.options(t);
    const known =
      key === 'model' ? modelNamed(t.models, value, t.model()) !== null : options.includes(value);
    if (!known) return t.fail(T.settings.invalid(key, value, options.join(', ')));
    item.set(t, value);
    t.look();
    t.answer(T.settings.set(key, value));
  }
}

const rows = (pairs: readonly (readonly [string, string])[]) =>
  pairs.map(([name, value]) => {
    const row = el('div', 'cc-pair');
    row.append(el('b', null, `${name}:`), el('span', null, value));
    return row;
  });

function status(t: Term): HTMLElement[] {
  const chat = t.ctl.chat();
  const S = T.status;
  const named = chat && chat.title !== chat.turns[0]?.text;
  const memory = Object.keys(t.state.saved.memory);
  return rows([
    [S.version, VERSION],
    [S.name, named ? chat.title : S.noName],
    [S.id, chat?.id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') ?? S.noId],
    [S.kind, S.interactive],
    [S.cwd, ROOT],
    [S.login, S.account(ACCOUNT.plan.claude)],
    [S.model, `${t.model().label} (${apiName(t.model())}) · ${t.state.effort}`],
    [S.memory, memory.join(', ') || S.noMemory],
  ]);
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** 7:59 PM, or Dec 20, 7:59 PM where that is not today. */
function clock(at: number): string {
  const day = new Date(at).toDateString() === new Date().toDateString();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const when = new Date(at).toLocaleString('en-US', {
    ...(!day && { month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${when} (${zone})`;
}

/** How much of the last `span` was spent thinking, as the meter of a plan limit. */
function meter(t: Term, title: string, span: number): HTMLElement[] {
  const now = Date.now();
  const turns = t.ctl
    .chats()
    .flatMap((c) => c.turns)
    .filter((x) => x.startedAt > now - span);
  const used = turns.reduce((sum, x) => sum + spent(x, t.thought()), 0) / span;
  const percent = Math.min(100, Math.round(used * 100));
  const bar = el('div', 'cc-bar');
  const full = el('span', 'cc-full');
  full.style.width = `${percent}%`;
  bar.append(full);
  const line = el('div', 'cc-meter');
  line.append(bar, el('span', null, T.usage.used(percent)));
  const first = Math.min(...turns.map((x) => x.startedAt));
  return [
    el('b', null, title),
    line,
    ...(turns.length ? [dim(T.usage.resets(clock(first + span)))] : []),
    gap(),
  ];
}

function usage(t: Term): HTMLElement[] {
  const chat = t.ctl.chat();
  const turns = chat?.turns ?? [];
  const api = turns.reduce((sum, x) => sum + spent(x, t.thought()), 0);
  const tokens = chat ? turns.reduce((sum, _, k) => sum + tell(t, chat, k, 0).tokens, 0) : 0;
  const U = T.usage;
  return [
    el('b', null, U.session),
    ...rows([
      [U.cost, '$0.00'],
      [U.api, shortDur(api, true)],
      [U.wall, shortDur(Date.now() - t.state.openedAt, true)],
      [U.code, U.noCode],
      [U.tokens, count(tokens)],
    ]),
    gap(),
    ...meter(t, U.limit, 5 * HOUR),
    ...meter(t, U.week, 7 * DAY),
  ];
}

/** The day a time falls on, counted so that the next day is one more. */
const dayOf = (at: number) => {
  const d = new Date(at);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
};

/** The longest run of days in a row, and the one that reaches today or yesterday. */
export function streaks(days: readonly number[], today: number): { best: number; now: number } {
  let best = 0;
  let run = 0;
  let last = Number.NaN;
  for (const d of [...new Set(days)].sort((a, b) => a - b)) {
    run = d === last + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    last = d;
  }
  return { best, now: last >= today - 1 ? run : 0 };
}

/** The most common of some names. */
function most(names: readonly string[]): string {
  const n = new Map<string, number>();
  for (const x of names) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

const WEEKS = 26;
const SHADES = ['·', '░', '▒', '▓', '█'];

/** A square for each day of the last half year, darker for more messages. */
function heat(days: readonly number[], today: number): HTMLElement {
  const n = new Map<number, number>();
  for (const d of days) n.set(d, (n.get(d) ?? 0) + 1);
  const top = Math.max(1, ...n.values());
  // Day 0 was a Thursday; columns are weeks from Sunday.
  const start = today - ((today + 4) % 7) - (WEEKS - 1) * 7;
  const lines = ['   ', 'Mon', '   ', 'Wed', '   ', 'Fri', '   '].map((name, row) => {
    let line = `${name} `;
    for (let w = 0; w < WEEKS; w++) {
      const day = start + w * 7 + row;
      const had = n.get(day) ?? 0;
      line += day > today ? ' ' : SHADES[had && Math.ceil((had / top) * 4)];
    }
    return line;
  });
  return el(
    'div',
    'cc-heat',
    `${lines.join('\n')}\n\n    ${T.stats.less} ${SHADES.join(' ')} ${T.stats.more}`,
  );
}

function stats(t: Term): HTMLElement[] {
  const chats = t.ctl.chats();
  const turns = chats.flatMap((c) => c.turns);
  if (!turns.length) return [dim(T.stats.none)];
  const days = turns.map((x) => dayOf(x.startedAt));
  const today = dayOf(Date.now());
  const { best, now } = streaks(days, today);
  const length = (c: Session) => c.turns.reduce((sum, x) => sum + spent(x, t.thought()), 0);
  const S = T.stats;
  return [
    heat(days, today),
    gap(),
    ...rows([
      [S.favorite, most(turns.map((x) => x.model))],
      [S.sessions, String(chats.length)],
      [S.longest, shortDur(Math.max(...chats.map(length)), true)],
      [S.days, String(new Set(days).size)],
      [S.streak, S.day(now)],
      [S.best, S.day(best)],
    ]),
  ];
}

type Tab = keyof typeof T.settings.tabs;

export function settingsDialog(t: Term, start: Tab): Dialog {
  const body = el('div', 'cc-body');
  const search = field(T.settings.search, () => list.draw());
  search.hidden = true;
  const list = menu<Item>({
    rows: () =>
      ITEMS.filter((i) => i.label.toLowerCase().includes(search.value.trim().toLowerCase())),
    show: (i) => {
      const value = i.get(t);
      return [i.label.padEnd(36), el('span', 'cc-value', i.read?.(value) ?? value)];
    },
    pick: change,
    none: () => T.settings.none(search.value),
  });
  function change(item: Item) {
    if (item.open) return t.screen.open(item.open(t));
    const options = item.options(t);
    item.set(t, options[(options.indexOf(item.get(t)) + 1) % options.length] ?? '');
    t.look();
    list.draw();
  }
  const bar = tabs<Tab>(T.settings.title, T.settings.tabs, start, (tab) => {
    if (tab === 'config') {
      list.draw();
      body.replaceChildren(dim(T.settings.about), search, gap(), list.node);
    } else
      body.replaceChildren(
        ...(tab === 'status' ? status(t) : tab === 'usage' ? usage(t) : stats(t)),
      );
  });
  bar.pick(start);
  const node = el('div', 'cc-panel');
  node.append(bar.node, gap(), body);
  const find = (on: boolean) => {
    search.hidden = !on;
    if (!on) search.value = '';
    list.draw();
  };
  return {
    node,
    field: () => (bar.on === 'config' && !search.hidden ? search : null),
    again: () => list.draw(),
    tips(): readonly Tip[] {
      const rest: Tip[] = [
        ['←/→', T.keys.tabs, 'right'],
        ['Esc', T.keys.close, 'esc'],
      ];
      if (bar.on !== 'config') return rest;
      return [['Enter/Space', T.settings.change, 'enter'], ['/', T.keys.find, '/'], ...rest];
    },
    key(key) {
      const finding = bar.on === 'config' && !search.hidden;
      if (key === 'esc') {
        if (finding) find(false);
        else {
          t.screen.close();
          t.answer(T.settings.dismissed(T.settings.tabs[bar.on]));
        }
        return true;
      }
      if (bar.on === 'config') {
        if (key === '/' && !finding) {
          find(true);
          return true;
        }
        if (key === 'space' && !finding && list.at) {
          change(list.at);
          return true;
        }
        if (list.key(key)) return true;
        // In the search box these move the caret.
        if (finding && (key === 'left' || key === 'right')) return false;
      }
      return bar.key(key);
    },
  };
}

/** The squares of /context, one for each hundredth of the window. */
const CELLS = 100;

/** What fills the context window, as a grid of squares with a legend. */
/** The tools' share of what all of them take, for /context all. */
const TOOLS = {
  Bash: 5,
  Agent: 3,
  TaskCreate: 2,
  Edit: 1.5,
  Read: 1.5,
  Grep: 1.2,
  WebFetch: 1,
  WebSearch: 1,
  Write: 0.8,
  Glob: 0.5,
};

/** `all` adds what each tool and each message takes. */
export function contextGrid(t: Term, all = false): HTMLElement {
  const size = t.persona.engine?.context ?? 200_000;
  const buffer = size * 0.165;
  const chat = t.ctl.chat();
  const files = Object.entries(t.state.saved.memory);
  const memory = files.reduce((sum, [, text]) => sum + tokensIn(text), 0);
  const turns = chat
    ? unsummed(chat).map((k) => [chat.turns[k]?.text ?? '', tell(t, chat, k, 0).tokens] as const)
    : [];
  const said = chat
    ? turns.reduce((sum, [, n]) => sum + n, 0) + (chat.summed?.length ?? 0) * 1200
    : 0;
  const [system, tools] = [2600, 16_800];
  const messages = Math.min(said, size - buffer - system - tools - memory);
  const parts = { system, tools, memory, messages };
  const used = system + tools + memory + messages;
  const free = Math.max(0, size - buffer - used);

  const cells: HTMLElement[] = [];
  const cell = (cls: string, glyph: string) => cells.push(el('span', `cc-cell ${cls}`, glyph));
  for (const [name, n] of Object.entries(parts)) {
    const whole = (n / size) * CELLS;
    for (let i = 0; i < whole; i++) cell(`cc-of-${name}`, whole - i < 0.5 ? '⛀' : '⛁');
  }
  const spare = Math.round((buffer / size) * CELLS);
  cells.length = Math.min(cells.length, CELLS - spare);
  while (cells.length < CELLS - spare) cell('cc-of-free', '⛶');
  while (cells.length < CELLS) cell('cc-of-buffer', '⛝');
  const grid = el('div', 'cc-grid');
  grid.append(...cells);

  const C = T.context;
  const share = (n: number) => `${((n / size) * 100).toFixed(1)}%`;
  const legend = el('div', 'cc-legend');
  legend.append(
    el('b', null, C.title),
    dim(
      `${apiName(t.model())} · ${count(used)}/${C.tokens(count(size))} (${Math.round((used / size) * 100)}%)`,
    ),
    gap(),
  );
  const line = (name: keyof typeof C.parts, n: number, glyph: string) => {
    const row = el('div');
    row.append(el('span', `cc-of-${name}`, `${glyph} `), `${C.parts[name]}: `);
    row.append(el('span', 'cc-dim', `${C.tokens(count(n))} (${share(n)})`));
    legend.append(row);
  };
  for (const name of ['system', 'tools', 'memory', 'messages'] as const)
    if (parts[name] || name === 'messages') line(name, parts[name], '⛁');
  line('free', free, '⛶');
  line('buffer', buffer, '⛝');
  const node = el('div', 'cc-context');
  node.append(grid, legend);
  const section = (title: string, rows: (readonly [string, number])[]) => {
    if (!rows.length) return;
    const list = el('div', 'cc-files');
    list.append(
      el('b', null, title),
      ...rows.map(([name, n]) => dim(`└ ${name}: ${C.tokens(count(n))}`)),
    );
    node.append(list);
  };
  if (all) {
    const whole = Object.values(TOOLS).reduce((a, b) => a + b, 0);
    section(
      C.parts.tools,
      Object.entries(TOOLS).map(([name, n]) => [name, (n / whole) * tools] as const),
    );
  }
  section(
    C.files,
    files.map(([path, text]) => [path, tokensIn(text)] as const),
  );
  if (all)
    section(
      C.parts.messages,
      turns.map(([text, n]) => [clip(text.replace(/\s+/g, ' '), 40), n] as const),
    );
  return node;
}
