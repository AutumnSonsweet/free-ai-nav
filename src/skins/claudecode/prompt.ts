// The prompt: a text box with shell mode, suggestions for “/” and “@”, the history and a search of
// it, and the line under it. It takes the keys of the terminal while no dialog is open.
import { btn, el, isBlank, placeholders } from '../../chat/kit.ts';
import { COMMANDS, commandOf, leave } from './commands.ts';
import { matchCommands, matchFiles, pathAt, type Token, tokenAt } from './complete.ts';
import { isShell } from './lines.ts';
import { modelPicker } from './pickers.ts';
import { rewindDialog } from './sessions.ts';
import { type Term, unsummed } from './term.ts';
import { T } from './text.ts';
import { transcript } from './viewer.ts';

/** How soon a second Esc, Ctrl+C or Ctrl+D must follow the first, ms. */
const TWICE = 800;

interface Row {
  text: string;
  about?: string;
  insert: string;
}

export interface Prompt {
  /** Takes a key; false leaves it to the text box. */
  key(key: string): boolean;
  focus(): void;
  /** Puts text in the box. */
  type(text: string): void;
  /** What is written and not sent, a shell command with its “!”. */
  text(): string;
  /** Shows the mode, and whether anything is queued. */
  refresh(): void;
  /** The box, what shows under it, and the box's own line for status. */
  nodes: HTMLElement[];
  /** Shown at the right of the line under the box. */
  status: HTMLElement;
  /** The chat's name, on the box's upper edge. */
  name: HTMLElement;
}

/**
 * `send` takes what was entered, a shell command with its “!”; `interrupt` stops what is going on,
 * and says whether anything was.
 */
export function createPrompt(
  t: Term,
  send: (text: string) => void,
  interrupt: () => boolean,
  signal: AbortSignal,
): Prompt {
  const form = el('form', 'cc-input');
  const mark = el('span', 'cc-prompt', '>');
  const box = el('textarea');
  box.rows = 1;
  placeholders(box, T.placeholder, T.placeholderShort, signal);
  box.autocomplete = 'off';
  box.spellcheck = false;
  box.enterKeyHint = 'send';
  // A hidden copy of the text lies over the box: grey words go after it, and it tells which row
  // the caret is on.
  const over = el('div', 'cc-over');
  const copy = el('span', 'cc-measure');
  const ghost = el('span', 'cc-ghost');
  over.append(copy, ghost);
  const field = el('span', 'cc-field');
  field.append(box, over);
  const name = el('span', 'cc-name');
  form.append(mark, field, name);

  const menu = el('div', 'cc-menu');
  const hint = el('div', 'cc-hint');
  const left = el('span');
  const status = el('span');
  hint.append(left, status);
  // Where there is no Shift+Tab, a tap on the mode does it.
  left.addEventListener('click', () => key('shift+tab'));

  // The search of the history: what is looked for is typed here, and what is found shows in the box.
  const search = el('div', 'cc-search');
  const query = el('input');
  query.autocomplete = 'off';
  query.spellcheck = false;
  const label = el('span', 'cc-dim', T.searching);
  search.append(label, query);
  search.hidden = true;

  let shell = false;
  let shortcuts = false;
  const full = () => (shell ? `! ${box.value}` : box.value);

  // ---- The text ----
  const grow = () => {
    box.style.height = '';
    if (box.value) box.style.height = `${box.scrollHeight}px`;
  };
  const caretTo = (at: number) => box.setSelectionRange(at, at);
  /** Puts text in the box, in shell mode where it starts with “!”. */
  const put = (text: string) => {
    shell = isShell(text);
    box.value = shell ? text.slice(1).trimStart() : text;
    caretTo(box.value.length);
    grow();
    refresh();
  };
  const insert = (text: string, over = 0) => {
    const from = box.selectionStart - over;
    box.value = box.value.slice(0, from) + text + box.value.slice(box.selectionEnd);
    caretTo(from + text.length);
    grow();
    refresh();
  };
  /** Whether the caret is on the first or the last row, counting the rows a long line takes. */
  const onEdge = (edge: 'first' | 'last') => {
    // Where the last row ends. The height would not do: Firefox leaves an empty last row out of it.
    const foot = (text: string) => {
      copy.textContent = `${text}​`;
      return [...copy.getClientRects()].at(-1)?.bottom;
    };
    const here = foot(box.value.slice(0, box.selectionStart));
    const there = foot(edge === 'first' ? '' : box.value);
    copy.textContent = box.value;
    return here === there;
  };

  // ---- What was cut ----
  const cuts: string[] = [];
  /** What Ctrl+Y last put in, for Alt+Y to change: where it ends, and which cut it was. */
  let pasted: { end: number; nth: number } | null = null;
  /** Cuts the text from `from` to `to`, kept for Ctrl+Y. */
  const cut = (from: number, to: number) => {
    if (from >= to) return;
    cuts.push(box.value.slice(from, to));
    box.setSelectionRange(from, to);
    insert('');
  };
  const paste = (nth: number, over = 0) => {
    const text = cuts[nth];
    if (text === undefined) return;
    insert(text, over);
    pasted = { end: box.selectionStart, nth };
  };
  /** Where the line the caret is on starts and ends, and the word before and after it. */
  const bounds = () => {
    const at = box.selectionStart;
    const before = box.value.slice(0, at);
    const after = box.value.slice(box.selectionEnd);
    const end = box.selectionEnd;
    return {
      at,
      end,
      lineStart: before.lastIndexOf('\n') + 1,
      lineEnd: after.includes('\n') ? end + after.indexOf('\n') : box.value.length,
      space: at - (/\S*\s*$/.exec(before)?.[0].length ?? 0),
      wordStart: at - (/[\p{L}\p{N}_]*[^\p{L}\p{N}_]*$/u.exec(before)?.[0].length ?? 0),
      wordEnd: end + (/^[^\p{L}\p{N}_]*[\p{L}\p{N}_]*/u.exec(after)?.[0].length ?? 0),
    };
  };

  // ---- The history ----
  let back = 0;
  /** What was being written before ↑. */
  let draft = '';
  const recall = (step: 1 | -1) => {
    const { history } = t.state.saved;
    const to = Math.max(0, Math.min(history.length, back + step));
    if (to === back) return;
    if (!back) draft = full();
    back = to;
    dismissed = true;
    put(back ? (history[history.length - back] ?? '') : draft);
  };

  let before = '';
  let from = 0;
  const seek = (older: boolean) => {
    const { history } = t.state.saved;
    const q = query.value.toLowerCase();
    let i = older ? from - 1 : history.length - 1;
    while (i >= 0 && !(history[i] ?? '').toLowerCase().includes(q)) i--;
    const found = q && i >= 0 ? history[i] : undefined;
    label.textContent = q && found === undefined ? T.noPrompt : T.searching;
    if (found === undefined) return;
    from = i;
    put(found);
  };
  const searchOff = (text?: string) => {
    search.hidden = true;
    if (text !== undefined) put(text);
    refresh();
    focus();
  };
  query.addEventListener('input', () => seek(false));
  const searchKey = (key: string): boolean => {
    if (key === 'ctrl+r') seek(true);
    else if (key === 'enter') {
      searchOff();
      enter();
    } else if (key === 'tab' || key === 'esc') searchOff();
    else if (key === 'ctrl+c' || (key === 'backspace' && !query.value)) searchOff(before);
    else return false;
    return true;
  };

  // ---- The line under the box ----
  let note = '';
  let noteTimer = 0;
  let lastKey = '';
  let lastAt = 0;
  const say = (text: string, ms: number) => {
    clearTimeout(noteTimer);
    note = text;
    noteTimer = window.setTimeout(() => {
      note = '';
      showLeft();
    }, ms);
    showLeft();
  };
  /** Whether this press of `key` is the second within TWICE; if not, `text` shows meanwhile. */
  const twice = (key: string, text: string) => {
    const now = performance.now();
    const again = lastKey === key && now - lastAt < TWICE;
    lastKey = again ? '' : key;
    lastAt = now;
    say(again ? '' : text, TWICE);
    return again;
  };
  const showLeft = () => {
    const { mode, cycled, queue } = t.state;
    const plain = note || (shell ? T.bashHint : queue.length ? T.queued : '');
    left.className = plain ? (shell && !note ? 'cc-bang' : '') : cycled ? `cc-mode cc-${mode}` : '';
    left.replaceChildren(plain || (cycled ? T.modes[mode] : T.shortcutsHint));
    if (!plain && cycled) left.append(el('span', 'cc-dim', T.cycleHint));
  };

  // ---- Suggestions ----
  // For the “/” or “@” word at the caret. A command at the start lists at once, its top row
  // highlighted when the letters begin its name; one named mid-prompt shows its rest grey at the
  // caret, and a list only when Tab asks for one. Esc puts them away until the next key.
  let rows: Row[] = [];
  let sel = -1;
  let tok: Token | null = null;
  let none = '';
  let listMid = false;
  let dismissed = false;
  const files = (text: string, lead: string) =>
    matchFiles(text, t.demo.list(t.state.saved.gitignore)).map((f) => ({
      text: `${lead}${f}`,
      insert: `${lead}${f}${f.endsWith('/') ? '' : ' '}`,
    }));
  const suggest = () => {
    rows = [];
    sel = -1;
    none = '';
    ghost.textContent = '';
    copy.textContent = box.value;
    const caret = box.selectionStart;
    tok = null;
    if (shortcuts || dismissed || !search.hidden) return;
    const atEnd = caret === box.value.length && box.selectionEnd === caret;
    if (shell) {
      // None is highlighted: Enter runs the line as written, and Tab takes the top one.
      tok = pathAt(box.value, caret);
      if (tok) rows = files(tok.text, './');
      return;
    }
    // A command written out, and nothing after it yet: what it takes shows grey.
    const bare = atEnd ? /^(\/\S+) $/.exec(box.value)?.[1] : undefined;
    if (bare) ghost.textContent = commandOf(bare).command?.args ?? '';
    tok = tokenAt(box.value, caret);
    if (!tok) return;
    if (tok.mark === '@') {
      rows = files(tok.text, '@');
      sel = rows.length ? 0 : -1;
      return;
    }
    const m = matchCommands(tok.text, COMMANDS);
    const listed = m.list.map((c) => ({ text: c.name, about: c.about, insert: `${c.name} ` }));
    if (tok.lead) {
      rows = listed;
      if (m.sure && rows.length) sel = 0;
      if (!rows.length) none = T.noCommand(tok.text);
    } else if (m.sure && tok.text) {
      if (listMid) rows = listed;
      else if (atEnd) {
        const top = m.list[0]?.name ?? '';
        const rest = top.startsWith(`/${tok.text}`) ? top.slice(tok.text.length + 1) : '';
        const more = m.list.length - 1;
        ghost.textContent = `${rest}${more ? ` +${more}` : ''}`;
      }
    }
  };
  const draw = () => {
    form.classList.toggle('cc-shelling', shell);
    mark.textContent = shell ? '!' : '>';
    if (shortcuts) {
      const panel = el('div', 'cc-shortcuts');
      panel.append(...T.shortcuts.map((s) => el('div', 'cc-dim', s)));
      menu.replaceChildren(panel);
    } else if (none) menu.replaceChildren(el('div', 'cc-dim', none));
    else
      menu.replaceChildren(
        ...rows.map((r, i) => {
          const b = btn(i === sel ? 'cc-cmd on' : 'cc-cmd');
          b.append(el('span', null, r.about ? r.text.padEnd(13) : r.text));
          if (r.about) b.append(el('span', 'cc-dim', ` ${r.about}`));
          // Keeps the box focused: a phone's keyboard stays up.
          b.addEventListener('pointerdown', (e) => e.preventDefault());
          b.onclick = () => accept(r);
          return b;
        }),
      );
    menu.children[sel]?.scrollIntoView?.({ block: 'nearest' });
    hint.hidden = menu.childElementCount > 0 || !search.hidden;
    showLeft();
  };
  const refresh = () => {
    suggest();
    draw();
  };
  /** Puts a suggestion in place of the word at the caret. */
  const accept = (r: Row) => {
    if (!tok) return;
    const v = box.value;
    const after = v.slice(box.selectionStart);
    const text = after.startsWith(' ') ? r.insert.trimEnd() : r.insert;
    box.value = v.slice(0, tok.from) + text + after;
    caretTo(tok.from + text.length + (text === r.insert ? 0 : 1));
    focus();
    listMid = false;
    grow();
    refresh();
  };
  /** Tab: takes the highlighted suggestion or the top one; mid-prompt, the only match, or lists them. */
  const tab = (): boolean => {
    const r = rows[Math.max(sel, 0)];
    if (r) {
      accept(r);
      return true;
    }
    if (shell && box.value) {
      // From the shell commands sent before, the newest that goes on from this one.
      const now = full();
      const was = [...t.state.saved.history].reverse().find((h) => h.startsWith(now) && h !== now);
      if (was) put(was);
      return true;
    }
    if (tok?.mark !== '/' || !ghost.textContent) return false;
    const list = matchCommands(tok.text, COMMANDS).list;
    const only = list.length === 1 ? list[0] : undefined;
    if (only) accept({ text: only.name, insert: `${only.name} ` });
    else {
      listMid = true;
      refresh();
    }
    return true;
  };
  /** The arrow keys over a list: the next row, round from the last to the first. */
  const moveSel = (step: 1 | -1) => {
    const n = rows.length;
    sel = step > 0 ? (sel + 1) % n : sel <= 0 ? n - 1 : sel - 1;
    draw();
  };

  // ---- The keys ----
  const enter = () => {
    const text = full().trim();
    back = 0;
    shortcuts = false;
    dismissed = false;
    listMid = false;
    put('');
    if (isBlank(shell ? text.slice(1) : text) || text === '!') return;
    t.state.remember(text);
    send(text);
  };
  const esc = () => {
    if (interrupt()) return;
    if (shortcuts) shortcuts = false;
    else if (rows.length || none || (tok && ghost.textContent)) dismissed = true;
    else if (shell && !box.value) shell = false;
    else if (box.value) {
      if (twice('esc', T.again.clear)) {
        // Cleared, and kept: ↑ brings it back.
        t.state.remember(full());
        back = 0;
        put('');
      }
    } else if (unsummed(t.ctl.chat()).length && twice('esc', T.again.rewind))
      t.screen.open(rewindDialog(t));
    refresh();
  };
  const up = (): boolean => {
    if (rows.length) moveSel(-1);
    else if (!onEdge('first')) return false;
    else if (t.state.queue.length) {
      // Takes back what waits: one to a line, ahead of what was being written.
      const taken = t.state.queue.splice(0);
      put([...taken, full()].filter(Boolean).join('\n'));
      t.look();
    } else recall(1);
    return true;
  };
  const down = (): boolean => {
    if (rows.length) moveSel(1);
    else if (!onEdge('last')) return false;
    else recall(-1);
    return true;
  };
  /** Ctrl+P and Ctrl+N: what ↑ and ↓ do, and within a text of several lines, a line up or down. */
  const emacs = (arrow: () => boolean, step: 1 | -1): boolean => {
    if (arrow()) return true;
    const { at, lineStart } = bounds();
    const lines = box.value.split('\n');
    const row = box.value.slice(0, at).split('\n').length - 1;
    const to = Math.max(0, Math.min(lines.length - 1, row + step));
    const start = lines.slice(0, to).reduce((n, l) => n + l.length + 1, 0);
    caretTo(start + Math.min(at - lineStart, lines[to]?.length ?? 0));
    refresh();
    return true;
  };
  const key = (key: string): boolean => {
    if (!search.hidden) return searchKey(key);
    const caret = box.selectionStart;
    const bare = caret === box.selectionEnd;
    const b = bounds();
    switch (key) {
      case 'ctrl+o':
        t.screen.open(transcript(t, t.ctl.chat()));
        return true;
      case 'alt+p':
        t.screen.open(modelPicker(t));
        return true;
      case 'shift+tab':
        t.state.cycle();
        showLeft();
        return true;
      case 'ctrl+r':
        before = full();
        from = t.state.saved.history.length;
        query.value = '';
        label.textContent = T.searching;
        search.hidden = false;
        refresh();
        query.focus({ preventScroll: true });
        return true;
      case 'ctrl+s':
        if (box.value) {
          t.state.stash = full();
          put('');
          say(T.stashed, 3000);
        } else if (t.state.stash) {
          put(t.state.stash);
          t.state.stash = '';
        }
        return true;
      case 'ctrl+c':
        // With words selected, a copy.
        if (!bare || String(getSelection())) return false;
        if (interrupt()) return true;
        if (twice('ctrl+c', T.again.ctrlC)) leave();
        else if (full()) {
          t.state.remember(full());
          back = 0;
          put('');
        }
        return true;
      case 'ctrl+d':
        if (box.value) {
          if (bare && caret < box.value.length) {
            box.setSelectionRange(caret, caret + 1);
            insert('');
          }
        } else if (twice('ctrl+d', T.again.ctrlD)) leave();
        return true;
      case 'shift+enter':
      case 'ctrl+j':
        insert('\n');
        return true;
      case 'ctrl+a':
      case 'ctrl+e':
        caretTo(key === 'ctrl+a' ? b.lineStart : b.lineEnd);
        refresh();
        return true;
      case 'alt+b':
      case 'alt+f':
        caretTo(key === 'alt+b' ? b.wordStart : b.wordEnd);
        refresh();
        return true;
      case 'ctrl+k':
        // At the end of a line, the line break itself goes.
        cut(
          b.at,
          b.lineEnd > b.end ? b.lineEnd : Math.max(b.end, Math.min(b.end + 1, box.value.length)),
        );
        return true;
      case 'ctrl+w':
        cut(b.space, b.end);
        return true;
      case 'alt+d':
        cut(b.at, b.wordEnd);
        return true;
      case 'ctrl+y':
        paste(cuts.length - 1);
        return true;
      case 'alt+y': {
        if (!pasted || pasted.end !== caret || !bare) return true;
        const was = cuts[pasted.nth]?.length ?? 0;
        paste((pasted.nth + cuts.length - 1) % cuts.length, was);
        return true;
      }
      case 'ctrl+l':
        t.look();
        return true;
      case 'ctrl+u':
      case 'backspace':
        if (!box.value && shell) {
          shell = false;
          refresh();
          return true;
        }
        if (key === 'backspace') return false;
        // At the start of a line, the line break before it goes.
        cut(b.lineStart < b.at ? b.lineStart : Math.max(0, b.at - 1), b.end);
        return true;
      case '?':
        if (full()) return false;
        shortcuts = !shortcuts;
        refresh();
        return true;
      case 'tab':
        return tab();
      case 'esc':
        esc();
        return true;
      case 'up':
        return up();
      case 'down':
        return down();
      case 'ctrl+p':
      case 'ctrl+n':
        return emacs(key === 'ctrl+p' ? up : down, key === 'ctrl+p' ? -1 : 1);
      case 'enter': {
        const r = rows[sel];
        if (bare && box.value[caret - 1] === '\\') insert('\n', 1);
        else if (!r || !tok) enter();
        // A highlighted command at the start runs, unless another is written out, as by an alias;
        // anything else goes in, unless it is written out already.
        else if (tok.lead && !commandOf(box.value).command) {
          box.value = box.value.slice(0, tok.from) + r.text + box.value.slice(caret);
          enter();
        } else if (!tok.lead && box.value.slice(tok.from, caret) !== r.text) accept(r);
        else enter();
        return true;
      }
    }
    return false;
  };

  box.addEventListener('input', () => {
    back = 0;
    shortcuts = false;
    dismissed = false;
    if (!shell && isShell(box.value)) put(box.value);
    else {
      grow();
      refresh();
    }
  });
  // The caret moved without typing: what it is at may differ.
  box.addEventListener('click', refresh);
  box.addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) refresh();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    enter();
  });
  const focus = () => (search.hidden ? box : query).focus({ preventScroll: true });
  refresh();
  return {
    key,
    focus,
    type: put,
    text: full,
    refresh,
    nodes: [form, menu, search, hint],
    status,
    name,
  };
}
