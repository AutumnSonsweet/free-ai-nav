// Claude Code: a terminal drawn in the DOM. Wording checked against v2.1.346's CHANGELOG and docs.
// The pieces: ./prompt.ts the box one types in, ./commands.ts the slash commands, ./screen.ts the
// dialogs they open, ./lines.ts how messages and steps look, ./demo.ts the project and its shell,
// ./state.ts what is kept, ./text.ts what it says. Without a keyboard (a phone), a row of keys at
// the foot gives those it lacks, and whatever a key does can be tapped.
import mascotIcon from '@lobehub/icons-static-svg/icons/claudecode-color.svg';
import { btn, el, paragraphs, pin, shortDur, turnMarks } from '../../chat/kit.ts';
import type { Skin } from '../../chat/skin.ts';
import { startModel } from '../../data/models.ts';
import type { ClaudeCodeRender } from '../../personas/claudecode.ts';
import { commandOf, unknown } from './commands.ts';
import { CWD, Demo } from './demo.ts';
import { hook, isShell, messageLines, stepLines, under } from './lines.ts';
import { createPrompt } from './prompt.ts';
import { keyName, Screen } from './screen.ts';
import { DELETE, resumeDialog } from './sessions.ts';
import { stateOf } from './state.ts';
import { cuesOf, type Term } from './term.ts';
import { T, VERSION } from './text.ts';
import { transcript } from './viewer.ts';
import './style.css';
import './themes.css';

/** The eight-spoked star is an emoji too; U+FE0E keeps it a character, in Safari as well. */
const STAR = '✳\uFE0E';
const FRAMES = ['·', '✢', STAR, '✶', '✻', '✽', '✻', '✶', STAR, '✢'];
/** How long a summary takes to make: from … to …, ms. */
const SUM = [4000, 9000] as const;

export const claudecodeSkin: Skin<ClaudeCodeRender> = (root, persona, ctl, options) => {
  root.className = 'app cc';
  root.innerHTML = '';
  const ac = new AbortController();
  const { signal } = ac;
  const state = stateOf(root);
  let model = options.model;

  const main = el('div', 'cc-main');
  const scr = el('div', 'cc-scroll');
  const out = el('div', 'cc-out');
  const welcome = el('div', 'cc-welcome');
  const mascot = el('img', 'cc-mark');
  mascot.src = mascotIcon;
  mascot.alt = '';
  const intro = el('div');
  const where = el('span', 'cc-dim');
  intro.append(el('b', null, 'Claude Code'), el('span', 'cc-dim', ` v${VERSION}\n`), where);
  welcome.append(mascot, intro);
  out.append(welcome);
  const spin = el('div', 'cc-spin');
  const tip = el('div', 'cc-tipline cc-dim');
  const waiting = el('div', 'cc-queue');
  const keys = el('div', 'cc-keys');

  const { stick, jump } = pin(scr);
  const line = (cls: string, text?: string) => {
    const d = el('div', cls, text);
    out.append(d);
    return d;
  };

  // ---- What commands and dialogs may use ----
  /** How long the turn on the page has thought. */
  let thought = 0;
  const demo = new Demo(() => {
    const { 'CLAUDE.md': text } = state.saved.memory;
    const added: Record<string, string> = {};
    if (text !== undefined) added['CLAUDE.md'] = text;
    return added;
  });
  const screen = new Screen(main, scr, () => prompt.focus());
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const t: Term = {
    ctl,
    persona,
    state,
    demo,
    screen,
    models: options.models,
    usual: startModel('claudecode'),
    model: () => model,
    thought: () => thought,
    answer(...rows) {
      rows.forEach((r, i) => {
        if (i) line('cc-res', '     ').append(r);
        else out.append(under(r));
      });
      stick();
    },
    fail(text) {
      out.append(under(text, 'cc-err'));
      stick();
    },
    type: (text) => prompt.type(text),
    look() {
      const { theme, verbose, still } = state.saved;
      root.dataset.theme = theme === 'auto' ? (dark.matches ? 'dark' : 'light') : theme;
      root.classList.toggle('cc-verbose', verbose);
      root.classList.toggle('cc-still', still);
      where.textContent = `${model.label} · ${CWD}`;
      prompt.status.textContent = `${model.label} · ${state.effort}`;
      waiting.replaceChildren(
        ...state.queue.map((q) => el('div', 'cc-user cc-queued', isShell(q) ? q : `> ${q}`)),
      );
      prompt.refresh();
      stick();
    },
    sum(from, to, { whole = false, about, type = '' } = {}) {
      const lasts = SUM[0] + Math.random() * (SUM[1] - SUM[0]);
      const started = performance.now();
      const timer = window.setInterval(() => {
        const ms = performance.now() - started;
        if (ms < lasts) return spinner(T.compact.busy, `(${shortDur(ms)} · esc to interrupt)`);
        end();
        // What was written meanwhile stays.
        state.draft = prompt.text() || type;
        ctl.sum(from, to, whole, about);
      }, 120);
      const end = () => {
        clearInterval(timer);
        spin.replaceChildren();
        summing = null;
      };
      summing = () => {
        end();
        t.fail(T.compact.cancelled);
        drain();
      };
      spinner(T.compact.busy, '(0s · esc to interrupt)');
      jump();
    },
  };

  // ---- What is entered ----
  /** Gives up the summary being made, if one is. */
  let summing: (() => void) | null = null;
  let gone = false;
  const busy = () => ctl.running() || summing !== null;
  const run = (v: string) => {
    if (isShell(v) || !v.startsWith('/')) return ctl.submit(v);
    const { name, arg, command } = commandOf(v);
    if (!command?.quiet) line('cc-user', `> ${v}`);
    if (command) command.run(t, arg, name);
    else t.answer(...unknown(name));
    jump();
  };
  /** Messages go to the turn going on; commands wait for its end, but for those that run at once. */
  const enter = (v: string) => {
    const waits = summing
      ? !commandOf(v).command?.now
      : isShell(v) || (v.startsWith('/') && commandOf(v).command?.now !== true);
    if (!busy() || !waits) return run(v);
    state.queue.push(v);
    t.look();
  };
  /**
   * Runs what waited, one by one, until one of them starts a turn. Not out of view: a page being
   * closed stops the turn, and that is not to start the next one.
   */
  const drain = () => {
    if (!state.queue.length) return;
    queueMicrotask(() => {
      while (!gone && !busy() && !document.hidden && state.queue.length) {
        const next = state.queue.shift() as string;
        t.look();
        run(next);
      }
    });
  };
  document.addEventListener('visibilitychange', drain, { signal });
  const interrupt = () => {
    if (summing) summing();
    else if (ctl.running()) ctl.stop();
    else return false;
    return true;
  };
  const prompt = createPrompt(t, enter, interrupt, signal);
  scr.append(out, spin, tip, waiting, ...prompt.nodes);
  main.append(scr);
  root.append(main, keys);
  t.look();
  dark.addEventListener('change', () => t.look(), { signal });

  // ---- Keys and clicks ----
  document.addEventListener(
    'keydown',
    (e) => {
      if (!root.isConnected || e.isComposing || e.metaKey) return;
      const key = keyName(e);
      if (screen.top) {
        // Held down, it would confirm itself.
        if (e.repeat && key === DELETE) return e.preventDefault();
        // In a dialog Ctrl+C does what Esc does, unless it copies.
        const cancel = key === 'ctrl+c' && !String(getSelection());
        const took = screen.press(cancel ? 'esc' : key);
        if (took || key === 'tab') e.preventDefault();
        return;
      }
      if (prompt.key(key)) e.preventDefault();
      // Typing goes to the prompt wherever the focus was left.
      else if (key.length === 1 && !(e.target as Element).closest?.('input, textarea'))
        prompt.focus();
    },
    { signal },
  );
  scr.addEventListener('click', (e) => {
    const at = e.target as Element;
    if (at.closest('.cc-expand, .cc-rule')) screen.open(transcript(t, ctl.chat()));
    else if (!String(getSelection()) && !at.closest('button, input, textarea')) prompt.focus();
  });
  const press = (key: string) => {
    if (!screen.press(key)) prompt.key(key);
  };
  for (const [label, name, key] of [
    ['esc', 'Esc', 'esc'],
    ['tab', 'Tab', 'tab'],
    ['↑', T.keyNames.up, 'up'],
    ['↓', T.keyNames.down, 'down'],
    ['/', T.keyNames.slash, '/'],
  ] as const) {
    const k = btn('cc-key', label, null, name);
    k.removeAttribute('title');
    // Keeps the keyboard up: the box does not lose the focus to the key.
    k.addEventListener('pointerdown', (e) => e.preventDefault());
    k.addEventListener('click', () => {
      if (key === '/' && !screen.top) prompt.type('/');
      else press(key);
    });
    keys.append(k);
  }

  // ---- The spinner ----
  const star = el('span', 'cc-star');
  const verbLine = el('span', 'cc-verb');
  const meta = el('span', 'cc-dim');
  let verb = 'Pondering';
  let tokens = 0;
  let shown = '';
  function spinner(words: string, about: string) {
    if (!spin.firstChild) spin.append(star, verbLine, meta);
    const turn = state.saved.still ? 4 : Math.floor(performance.now() / 120) % FRAMES.length;
    const glyph = FRAMES[turn] ?? '·';
    if (star.textContent !== glyph) star.textContent = glyph;
    if (shown === words + about) return;
    shown = words + about;
    verbLine.textContent = ` ${words}… `;
    meta.textContent = about;
  }

  /** The last line before this turn's output: a fold removes what comes after it. */
  let turnStart: ChildNode | null = null;
  const marks = turnMarks(out);
  setTimeout(() => {
    if (!screen.top) prompt.focus();
  }, 0);
  if (state.draft) {
    prompt.type(state.draft);
    state.draft = '';
  }
  if (state.resuming) {
    state.resuming = false;
    screen.open(resumeDialog(t));
  }
  drain();
  return {
    inlineUsers: true,
    refreshSend() {},
    setup: (text) => ({
      effort: state.effort,
      ...(state.saved.deny.length && { deny: [...state.saved.deny] }),
      ...(isShell(text) && { out: demo.run(text.slice(1)).out }),
    }),
    user(text, setup) {
      const lines = messageLines(text, setup);
      out.append(...lines);
      if (lines[0]) marks.message(lines[0]);
      jump();
    },
    reply(texts) {
      for (const p of paragraphs(texts)) {
        const row = el('div', 'cc-say');
        row.append(el('span', 'cc-b', '● '), ...p.childNodes);
        out.append(row);
      }
      jump();
      drain();
    },
    cut: marks.cut,
    begin(turn) {
      marks.begin(turn);
      const record = ctl.chat()?.turns[turn];
      turnStart = out.lastChild;
      tokens = 0;
      tip.replaceChildren();
      if (state.saved.tips && !record?.stop)
        tip.append(hook(), `Tip: ${T.tips[(record?.seed ?? 0) % T.tips.length]}`);
    },
    // The spinner turns from the start; there is no heading to wait for.
    think() {},
    head(ms, _s, running) {
      thought = ms;
      if (!running) {
        spin.replaceChildren();
        tip.textContent = '';
        return;
      }
      const deep = ms > 45e3 ? ' · deep in thought' : '';
      spinner(
        verb,
        `(${shortDur(ms, true)} · ↓ ${(tokens / 1000).toFixed(1)}k tokens${deep} · esc to interrupt)`,
      );
    },
    step(r) {
      verb = r.verb || verb;
      tokens = r.tokens || tokens;
      return cuesOf(out, stepLines(r));
    },
    fold(n, ms) {
      while (turnStart?.nextSibling) turnStart.nextSibling.remove();
      line('cc-rule', T.hidden(n, shortDur(ms)));
    },
    stopped() {
      out.append(under(T.interrupted, 'cc-err'));
      stick();
      drain();
    },
    stick,
    summed(whole, about) {
      if (about) line('cc-user', `> /compact ${about}`);
      line('cc-rule', `✻ ${whole ? T.compacted : T.summarized}`);
    },
    sessions(list) {
      const on = list.find((s) => s.current);
      prompt.name.textContent = on?.named ? on.title : '';
    },
    model(next) {
      model = next;
      t.look();
    },
    unsaved() {
      if (!out.querySelector('.cc-warn')) line('cc-warn', T.unsaved);
    },
    dispose() {
      gone = true;
      summing?.();
      ac.abort();
    },
  };
};
