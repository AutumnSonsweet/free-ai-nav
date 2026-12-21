// What is kept for the project: /memory, with the editor it opens, and /permissions.
import { el } from '../../chat/kit.ts';
import { CWD } from './demo.ts';
import { type Dialog, dim, field, gap, menu, panel, type Tip, tabs } from './screen.ts';
import type { Term } from './term.ts';
import { T } from './text.ts';

/** The project's memory file and the user's, by where they are kept. */
const MEMORY = ['CLAUDE.md', '~/.claude/CLAUDE.md'] as const;

export function memoryDialog(t: Term): Dialog {
  const list = menu<(typeof MEMORY)[number]>({
    rows: () => MEMORY,
    numbered: true,
    show(path) {
      const [name = '', where = ''] = path === 'CLAUDE.md' ? T.memory.project : T.memory.user;
      return [name.padEnd(17), el('span', 'cc-dim', where)];
    },
    pick(path) {
      const shown = path === 'CLAUDE.md' ? `./${path}` : path;
      const done = () => {
        t.screen.clear();
        t.answer(T.memory.opened(shown));
      };
      t.screen.open(
        editor(t, shown, t.state.saved.memory[path] ?? '', done, (text) => {
          const { [path]: _, ...rest } = t.state.saved.memory;
          t.state.set({ memory: text ? { ...rest, [path]: text } : rest });
        }),
      );
    },
  });
  return {
    node: panel(T.memory.title, gap(), list.node),
    tips: () => [
      ['Enter', T.keys.confirm, 'enter'],
      ['Esc', T.keys.cancel, 'esc'],
    ],
    key(key) {
      if (key !== 'esc') return list.key(key);
      t.screen.close();
      t.answer(T.memory.cancelled);
      return true;
    },
  };
}

/** A text editor with nano's keys: ^O writes, ^X leaves, asking first about what is not written. */
function editor(
  t: Term,
  path: string,
  text: string,
  done: () => void,
  write: (text: string) => void,
): Dialog {
  const box = el('textarea', 'cc-editor');
  box.value = text;
  box.spellcheck = false;
  box.setAttribute('aria-label', path);
  const mark = el('span');
  const head = el('div', 'cc-nano');
  head.append(el('span', null, T.editor.title), el('span', null, path), mark);
  const line = el('div', 'cc-nano-line');
  let kept = text;
  let asking = false;
  const changed = () => {
    mark.textContent = box.value === kept ? '' : T.editor.modified;
  };
  const save = () => {
    // A file ends with a line break, as nano leaves it.
    kept = box.value && !box.value.endsWith('\n') ? `${box.value}\n` : box.value;
    box.value = kept;
    write(kept);
    changed();
    line.textContent = T.editor.wrote(kept.split('\n').length - 1);
  };
  box.addEventListener('input', () => {
    line.textContent = '';
    changed();
  });
  const node = el('div', 'cc-panel cc-editing');
  node.append(head, box, line);
  return {
    node,
    field: () => (asking ? null : box),
    tips: (): readonly Tip[] =>
      asking
        ? [
            ['Y', T.editor.yes, 'y'],
            ['N', T.editor.no, 'n'],
            ['^C', T.editor.cancel, 'esc'],
          ]
        : [
            ['^O', T.editor.write, 'ctrl+o'],
            ['^X', T.editor.exit, 'ctrl+x'],
          ],
    key(key) {
      if (asking) {
        const yes = key === 'y' || key === 'Y';
        if (yes) save();
        if (yes || key === 'n' || key === 'N') done();
        else if (key === 'esc') {
          asking = false;
          line.textContent = '';
        }
        return true;
      }
      if (key === 'ctrl+o') save();
      else if (key === 'ctrl+x') {
        if (box.value === kept) done();
        else {
          asking = true;
          line.textContent = T.editor.ask;
          t.screen.refresh();
        }
      } else return key === 'esc';
      return true;
    },
  };
}

type Tab = keyof typeof T.permissions.tabs;

/** A rule as it is kept, or why it is not one. */
function ruleOf(text: string): { rule: string } | { wrong: string } {
  const rule = text.trim();
  return /^(?:[A-Z]\w*|mcp__\w+)(?:\(.+\))?$/s.test(rule)
    ? { rule }
    : { wrong: T.permissions.badRule(rule) };
}

export function permissionsDialog(t: Term): Dialog {
  const P = T.permissions;
  const body = el('div', 'cc-body');
  const entry = field('');
  const wrong = el('div', 'cc-err');
  let tab: Tab = 'allow';
  let mode: 'list' | 'add' | 'remove' = 'list';
  /** The rule asked about before it goes. */
  let going = '';
  const kept = () => t.state.saved[tab];
  const add = () => P.add[tab];

  const rules = menu<string>({
    rows: () => [add(), ...(tab === 'dirs' ? [CWD] : []), ...kept()],
    show: (r) => [r, el('span', 'cc-dim', r === CWD ? ` ${P.original}` : '')],
    pick(r) {
      if (r === CWD) return;
      mode = r === add() ? 'add' : 'remove';
      going = r;
      entry.value = '';
      wrong.textContent = '';
      draw();
    },
  });
  const sure = menu<'yes' | 'no'>({
    rows: () => ['yes', 'no'],
    numbered: true,
    show: (x) => [P[x]],
    pick(x) {
      if (x === 'yes') t.state.set({ [tab]: kept().filter((r) => r !== going) });
      mode = 'list';
      draw();
    },
  });
  const bar = tabs<Tab>(P.title, P.tabs, tab, (to) => {
    tab = to;
    mode = 'list';
    rules.draw();
    draw();
  });
  function draw() {
    if (mode === 'list') {
      rules.draw();
      body.replaceChildren(dim(P.about[tab]), gap(), rules.node);
    } else if (mode === 'add')
      body.replaceChildren(el('b', null, P.ask[tab]), dim(P.hint[tab]), gap(), entry, wrong);
    else
      body.replaceChildren(
        el('b', null, P.remove[tab]),
        gap(),
        el('div', 'cc-quote', going),
        gap(),
        sure.node,
      );
    t.screen.refresh();
  }
  /** What is wrong with the entry, or nothing once it is kept. */
  const keep = (): string => {
    const text = entry.value.trim();
    if (!text) return '';
    if (tab === 'dirs') {
      const { kind } = t.demo.find(text);
      if (kind === 'none') return P.badDir(text);
      if (kind === 'file') return P.notDir(text);
      if (kind === 'dir' || kept().includes(text)) return P.hasDir(text);
      t.state.set({ dirs: [...kept(), text] });
      return '';
    }
    const read = ruleOf(text);
    if ('wrong' in read) return read.wrong;
    if (kept().includes(read.rule)) return P.hasRule(read.rule);
    t.state.set({ [tab]: [...kept(), read.rule] });
    return '';
  };
  const node = el('div', 'cc-panel');
  node.append(bar.node, gap(), body);
  bar.pick(tab);
  return {
    node,
    field: () => (mode === 'add' ? entry : null),
    tips: (): readonly Tip[] =>
      mode === 'list'
        ? [
            ['Enter', T.keys.select, 'enter'],
            ['←/→', T.keys.tabs, 'right'],
            ['Esc', T.keys.close, 'esc'],
          ]
        : [
            ['Enter', T.keys.confirm, 'enter'],
            ['Esc', T.keys.cancel, 'esc'],
          ],
    key(key) {
      if (mode === 'list') {
        if (key !== 'esc') return bar.key(key) || rules.key(key);
        t.screen.close();
        t.answer(P.dismissed);
        return true;
      }
      if (key === 'esc') mode = 'list';
      else if (mode === 'remove') return sure.key(key);
      else if (key !== 'enter') return false;
      else {
        const why = keep();
        wrong.textContent = why;
        if (why) return true;
        mode = 'list';
      }
      draw();
      return true;
    },
  };
}
